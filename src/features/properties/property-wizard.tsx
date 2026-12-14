"use client";

import { AnimatePresence, motion } from "motion/react";
import { unstable_rethrow } from "next/navigation";
import {
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCamera,
  LuCheck,
  LuClipboardList,
  LuCloudOff,
  LuHistory,
  LuListChecks,
  LuMapPin,
  LuSave,
} from "react-icons/lu";
import FormMessage from "@/features/auth/components/form-message";
import { buttonClasses } from "@/shared/components/ui/button";
import { useToast } from "@/shared/components/ui/toaster";
import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { FormState } from "@/shared/types/form-state";
import { savePropertyAction } from "./actions";
import {
  browserStorage,
  draftKey,
  hasContent,
  readDraft,
  removeDraft,
  writeDraft,
  type PropertyDraft,
} from "./draft";
import { STEP_KEYS, validateStep, type PropertyPayload } from "./payload";
import StepCharacteristics from "./wizard/step-characteristics";
import StepLocation from "./wizard/step-location";
import StepMain from "./wizard/step-main";
import StepSummary from "./wizard/step-summary";
import { summarizeErrors } from "./wizard/labels";
import type { Catalogs } from "./wizard/types";

const STEPS = [
  { label: "Información principal", short: "Principal", icon: LuClipboardList },
  { label: "Características y amenidades", short: "Características", icon: LuListChecks },
  { label: "Ubicación", short: "Ubicación", icon: LuMapPin },
  { label: "Resumen", short: "Resumen", icon: LuCheck },
] as const;
const LAST = STEPS.length - 1;
const BANNERS = [
  {
    title: "Cuéntanos qué vas a publicar",
    text: "Estado, cliente, operación, tipo de inmueble y precio.",
  },
  {
    title: "Dale carácter a la propiedad",
    text: "Superficies, distribución, detalles y amenidades.",
  },
  { title: "¿Dónde está?", text: "Elige región y comuna; el mapa sigue lo que escribes." },
  { title: "Todo listo para guardar", text: "Revisa el resumen y elige cómo continuar." },
] as const;
const EASE = [0.22, 1, 0.36, 1] as const;
const initial: FormState = { ok: false };

const subscribeNothing = () => () => {};
const subscribeOnline = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

type WizardProps = {
  initialPayload: PropertyPayload;
  propertyId?: string;
  userId: string;
  catalogs: Catalogs;
  canPublish: boolean;
};

/**
 * Asistente de creacion y edicion de propiedades en pasos. Todo lo escrito se guarda solo en este dispositivo
 * (ver draft.ts): tras una recarga, un cierre o un corte de internet se recupera. El borrador vive en el navegador,
 * por eso el formulario se monta ya en el cliente.
 */
export default function PropertyWizard(props: WizardProps) {
  const mounted = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!mounted) return <FormSkeleton label="Cargando asistente" />;
  return <Wizard key={props.propertyId ?? "nueva"} {...props} />;
}

function restore({ initialPayload, propertyId, userId }: WizardProps) {
  const key = draftKey(userId, propertyId);
  const found = readDraft(browserStorage(), key);
  const usable = found && hasContent(found.payload, initialPayload) ? found : null;
  // Una propiedad nueva que quedo a medias vuelve como borrador: no se publica sin revisarla.
  const draft =
    usable && !propertyId
      ? { ...usable, payload: { ...usable.payload, status: "borrador" as const } }
      : usable;
  return {
    key,
    draft,
    /** El servidor cambio despues de que se escribio el borrador (otra persona u otro equipo). */
    stale: Boolean(draft?.base && draft.base !== JSON.stringify(initialPayload)),
    draftId: found?.draftId || crypto.randomUUID(),
  };
}

function Wizard(props: WizardProps) {
  const { initialPayload, propertyId, catalogs, canPublish } = props;
  const [start] = useState(() => restore(props));
  const { key } = start;
  const [draftId, setDraftId] = useState(start.draftId);
  // Propiedad nueva ya guardada: Next conserva la pagina oculta y el formulario debe vaciarse al salir de ella.
  const created = useRef(false);
  const [payload, setPayload] = useState(start.draft?.payload ?? initialPayload);
  const [step, setStep] = useState(start.draft?.step ?? 0);
  const [direction, setDirection] = useState(1);
  // En edicion todos los pasos ya estan completos: se puede saltar a cualquiera.
  const [reached, setReached] = useState(propertyId ? LAST : (start.draft?.reached ?? 0));
  const [recovered, setRecovered] = useState<PropertyDraft | null>(start.draft);
  const [savedAt, setSavedAt] = useState<number | null>(start.draft?.savedAt ?? null);
  const [storageFailed, setStorageFailed] = useState(false);
  // Lo ultimo que quedo guardado en el servidor: si lo escrito coincide, no hay borrador que conservar.
  const [synced, setSynced] = useState(initialPayload);
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData): Promise<FormState> => {
      const sent = JSON.parse(String(formData.get("payload"))) as PropertyPayload;
      const saved = () => {
        removeDraft(browserStorage(), key);
        setSynced(sent);
        setSavedAt(null);
        setRecovered(null);
      };
      try {
        const res = await savePropertyAction(prev, formData);
        if (res.ok) saved();
        return res;
      } catch (error) {
        // Guardado correcto que redirige a la propiedad: el borrador ya no hace falta.
        if (error instanceof Error && "digest" in error) {
          if (String(error.digest).startsWith("NEXT_REDIRECT")) {
            created.current = !propertyId;
            saved();
          }
        }
        unstable_rethrow(error);
        return {
          ok: false,
          message:
            "No pudimos conectar con el servidor. Tus datos siguen guardados en este equipo: revisa tu conexión y vuelve a pulsar Guardar.",
        };
      }
    },
    initial,
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [seen, setSeen] = useState(state);
  const top = useRef<HTMLDivElement>(null);
  const { notify: toast } = useToast();
  const dirty = hasContent(payload, synced);

  // Autoguardado: poco despues de escribir y, sin esperar, al ocultar o cerrar la pagina.
  const latest = useRef({ payload: initialPayload, step: 0, reached: 0, dirty: false });
  useEffect(() => {
    latest.current = { payload, step, reached, dirty };
  });
  const base = propertyId ? JSON.stringify(synced) : null;
  const persist = useRef(() => {});
  useEffect(() => {
    persist.current = () => {
      const { payload: p, step: s, reached: r, dirty: d } = latest.current;
      if (!d) {
        removeDraft(browserStorage(), key);
        return;
      }
      const now = Date.now();
      const ok = writeDraft(browserStorage(), key, {
        payload: p,
        step: s,
        reached: r,
        savedAt: now,
        draftId,
        base,
      });
      setStorageFailed(!ok);
      if (ok) setSavedAt(now);
    };
  });
  useEffect(() => {
    const t = setTimeout(() => persist.current(), 400);
    return () => clearTimeout(t);
  }, [payload, step, reached]);
  useEffect(() => {
    const flush = () => persist.current();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);
  // Solo si el navegador no puede guardar el borrador se avisa antes de salir.
  useEffect(() => {
    if (!dirty || !storageFailed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, storageFailed]);

  useLayoutEffect(
    () => () => {
      if (!created.current) return;
      created.current = false;
      setPayload(initialPayload);
      setSynced(initialPayload);
      setStep(0);
      setReached(0);
      setErrors({});
      setDraftId(crypto.randomUUID());
    },
    [initialPayload],
  );

  function discard() {
    removeDraft(browserStorage(), key);
    setPayload(initialPayload);
    setStep(0);
    setReached(propertyId ? LAST : 0);
    setErrors({});
    setRecovered(null);
    setSavedAt(null);
  }

  // Un solo aviso por error: si ya se muestra el mismo, otro clic en "Siguiente" no lo repite.
  function notify(found: Record<string, string[]>) {
    const items = summarizeErrors(found);
    if (items.length === 0) return;
    toast({ tone: "error", title: "Revisa estos datos", items, key: `wizard-${items.join("|")}` });
  }

  function go(next: number) {
    setDirection(next > step ? 1 : -1);
    setStep(next);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Errores que devuelve el servidor: se muestran y se lleva a la persona al primer paso con problemas.
  if (state !== seen) {
    setSeen(state);
    if (state.fieldErrors) {
      setErrors(state.fieldErrors);
      notify(state.fieldErrors);
      const first = STEP_KEYS.findIndex((k) =>
        Object.keys(state.fieldErrors ?? {}).some((p) => p.startsWith(`${k}.`)),
      );
      if (first >= 0) {
        setDirection(first > step ? 1 : -1);
        setStep(first);
      }
    }
  }

  function patch<K extends (typeof STEP_KEYS)[number]>(
    key: K,
    partial: Partial<PropertyPayload[K]>,
  ) {
    setPayload((prev) => ({ ...prev, [key]: { ...prev[key], ...partial } }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(partial)) delete next[`${key}.${k}`];
      return next;
    });
  }

  function next() {
    const key = STEP_KEYS[step];
    if (key) {
      const found = validateStep(key, payload);
      if (found) {
        setErrors((prev) => ({ ...prev, ...found }));
        notify(found);
        return;
      }
    }
    setReached((r) => Math.max(r, step + 1));
    go(step + 1);
  }

  function jump(to: number) {
    if (to <= reached && to !== step) go(to);
  }

  const done = (i: number) => i < reached || (propertyId !== undefined && i < LAST);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />
      {propertyId ? null : <input type="hidden" name="draftId" value={draftId} />}
      {propertyId ? <input type="hidden" name="id" value={propertyId} /> : null}

      <div ref={top} className="scroll-mt-24" />

      {recovered ? (
        <div
          role="region"
          aria-label="Borrador recuperado"
          className="border-brand-blue/30 bg-accent-soft flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
        >
          <LuHistory aria-hidden="true" className="text-brand-blue-text size-6 shrink-0" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="text-ink font-semibold">
              {propertyId ? "Recuperamos tus cambios sin guardar" : "Recuperamos tu borrador"}
            </p>
            <p className="text-ink/80">
              Escrito el{" "}
              {new Date(recovered.savedAt)
                .toLocaleString("es-CL", {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                })
                .replace(/\.$/, "")}
              .{" "}
              {propertyId
                ? start.stale
                  ? "Ojo: la propiedad se modificó después; revisa antes de guardar."
                  : "Aún no están guardados en la propiedad."
                : "Quedó en estado Borrador; cámbialo cuando quieras publicarla."}
            </p>
          </div>
          <button
            type="button"
            onClick={discard}
            className={buttonClasses("secondary", "shrink-0")}
          >
            {propertyId ? "Descartar cambios" : "Empezar de cero"}
          </button>
        </div>
      ) : null}

      {!online ? (
        <p
          role="alert"
          className="bg-warn-soft text-warn flex items-center gap-2 rounded-2xl p-4 text-sm font-medium"
        >
          <LuCloudOff aria-hidden="true" className="size-5 shrink-0" />
          Sin conexión a internet. Puedes seguir escribiendo; guarda cuando vuelva.
        </p>
      ) : null}
      <ol
        aria-label="Pasos para crear la propiedad"
        className="border-line shadow-card relative grid grid-cols-4 gap-1 rounded-3xl border bg-white p-3 sm:p-4"
      >
        {STEPS.map((s, i) => {
          const active = i === step;
          const Icon = s.icon;
          const enabled = i <= reached;
          return (
            <li key={s.label} className="relative flex min-w-0 justify-center">
              <button
                type="button"
                disabled={!enabled}
                aria-current={active ? "step" : undefined}
                onClick={() => jump(i)}
                className="group flex min-h-11 w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-1 disabled:cursor-default"
              >
                <span
                  className={`grid size-10 place-items-center rounded-full border text-sm font-semibold transition-all duration-300 ${
                    active
                      ? "from-accent to-brand-blue scale-110 border-transparent bg-gradient-to-br text-white shadow-lg"
                      : done(i) || i < step
                        ? "border-ok bg-ok-soft text-ok"
                        : "border-line text-muted bg-white"
                  }`}
                >
                  {(done(i) || i < step) && !active ? (
                    <LuCheck aria-hidden="true" className="size-4" />
                  ) : (
                    <Icon aria-hidden="true" className="size-4" />
                  )}
                </span>
                <span
                  className={`text-center text-[0.7rem] leading-tight font-medium sm:text-xs ${
                    active ? "text-ink" : "text-muted"
                  }`}
                >
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
              </button>
            </li>
          );
        })}
        <div
          aria-hidden="true"
          className="bg-line absolute right-[12.5%] bottom-0 left-[12.5%] h-[3px] overflow-hidden rounded-full"
        >
          <motion.div
            className="from-brand-blue to-brand-green h-full bg-gradient-to-r"
            initial={false}
            animate={{ width: `${(step / LAST) * 100}%` }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </div>
      </ol>

      <FormMessage
        ok={state.ok}
        message={state.fieldErrors ? undefined : state.message}
        signal={state}
        link={state.link}
      />

      <motion.div
        key={`banner-${step}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="from-accent to-brand-blue relative overflow-hidden rounded-3xl bg-gradient-to-r p-5 text-white shadow-lg sm:p-6"
      >
        <span
          aria-hidden="true"
          className="bg-brand-pink/40 absolute -top-10 -right-6 size-32 rounded-full blur-2xl"
        />
        <span
          aria-hidden="true"
          className="bg-brand-green/30 absolute -right-20 -bottom-12 size-40 rounded-full blur-2xl"
        />
        <p className="relative text-xs font-semibold tracking-[0.25em] text-white/75 uppercase">
          Paso {step + 1} de {STEPS.length}
        </p>
        <p className="font-display relative mt-1 text-2xl sm:text-3xl">{BANNERS[step]?.title}</p>
        <p className="relative mt-1 text-sm text-white/85">{BANNERS[step]?.text}</p>
      </motion.div>

      <div className="relative">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -28 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {step === 0 ? (
              <StepMain
                value={payload.main}
                errors={errors}
                patch={(x) => patch("main", x)}
                customers={catalogs.customers}
                status={payload.status}
                canPublish={canPublish}
                onStatus={(status) => setPayload((p) => ({ ...p, status }))}
              />
            ) : step === 1 ? (
              <StepCharacteristics
                value={payload.characteristics}
                errors={errors}
                patch={(x) => patch("characteristics", x)}
                type={payload.main.type}
                cowork={payload.main.cowork}
                onCowork={(cowork) => patch("main", { cowork })}
              />
            ) : step === 2 ? (
              <StepLocation
                value={payload.location}
                errors={errors}
                type={payload.main.type}
                patch={(x) => patch("location", x)}
                regions={catalogs.regions}
                communes={catalogs.communes}
              />
            ) : (
              <StepSummary payload={payload} catalogs={catalogs} goTo={go} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p role="status" className="text-muted -mb-3 min-h-4 text-right text-xs">
        {storageFailed
          ? "Este navegador no permite guardar borradores: no cierres la página sin guardar."
          : dirty && savedAt
            ? `Borrador guardado en este equipo a las ${new Date(savedAt).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`
            : ""}
      </p>

      <div className="border-line sticky bottom-0 z-10 -mx-1 flex flex-col-reverse items-stretch gap-3 border-t bg-white/90 px-1 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => go(step - 1)}
          disabled={step === 0 || pending}
          className={buttonClasses("secondary", "rounded-full px-6 disabled:invisible")}
        >
          <LuArrowLeft aria-hidden="true" className="size-4" />
          Atrás
        </button>
        {step < LAST ? (
          <button
            type="button"
            onClick={next}
            className={buttonClasses("primary", "rounded-full px-7")}
          >
            Siguiente
            <LuArrowRight aria-hidden="true" className="size-4" />
          </button>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={pending || !online}
              aria-busy={pending}
              className={buttonClasses("secondary", "rounded-full px-6")}
            >
              <LuSave aria-hidden="true" className="size-4" />
              {pending ? "Guardando..." : "Guardar"}
            </button>
            <button
              type="submit"
              name="intent"
              value="photos"
              disabled={pending || !online}
              aria-busy={pending}
              className={buttonClasses("primary", "rounded-full px-6")}
            >
              <LuCamera aria-hidden="true" className="size-4" />
              {pending ? "Guardando..." : "Guardar y subir fotos"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
