"use client";

import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCamera,
  LuCheck,
  LuClipboardList,
  LuListChecks,
  LuMapPin,
  LuSave,
} from "react-icons/lu";
import FormMessage from "@/features/auth/components/form-message";
import { buttonClasses } from "@/shared/components/ui/button";
import Toast, { type ToastData } from "@/shared/components/ui/toast";
import type { FormState } from "@/shared/types/form-state";
import { savePropertyAction } from "./actions";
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
const TOAST_MS = 5000;
const BANNERS = [
  { title: "Cuéntanos qué vas a publicar", text: "Cliente, operación, tipo de inmueble y precio." },
  {
    title: "Dale carácter a la propiedad",
    text: "Superficies, distribución, detalles y amenidades.",
  },
  { title: "¿Dónde está?", text: "Elige región y comuna; el mapa sigue lo que escribes." },
  { title: "Todo listo para guardar", text: "Revisa el resumen y elige cómo continuar." },
] as const;
const EASE = [0.22, 1, 0.36, 1] as const;
const initial: FormState = { ok: false };

/**
 * Asistente de creacion y edicion de propiedades en pasos. Todo el estado vive aqui como un solo payload
 * agrupado por paso; al guardar se envia como JSON y el servidor lo vuelve a validar. Las imagenes se
 * suben despues, con la propiedad ya creada.
 */
export default function PropertyWizard({
  initialPayload,
  propertyId,
  catalogs,
  canPublish,
}: {
  initialPayload: PropertyPayload;
  propertyId?: string;
  catalogs: Catalogs;
  canPublish: boolean;
}) {
  const [state, formAction, pending] = useActionState(savePropertyAction, initial);
  const [payload, setPayload] = useState(initialPayload);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  // En edicion todos los pasos ya estan completos: se puede saltar a cualquiera.
  const [reached, setReached] = useState(propertyId ? LAST : 0);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [seen, setSeen] = useState(state);
  const top = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  // Un solo aviso a la vez: si ya se muestra el mismo error, otro clic en "Siguiente" no lo repite.
  function notify(found: Record<string, string[]>) {
    const items = summarizeErrors(found);
    if (items.length === 0) return;
    const key = items.join("|");
    setToast((prev) => (prev?.key === key ? prev : { key, title: "Revisa estos datos", items }));
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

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
      {propertyId ? <input type="hidden" name="id" value={propertyId} /> : null}

      <div ref={top} className="scroll-mt-24" />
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

      <FormMessage ok={state.ok} message={state.message} />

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
              />
            ) : step === 1 ? (
              <StepCharacteristics
                value={payload.characteristics}
                errors={errors}
                patch={(x) => patch("characteristics", x)}
              />
            ) : step === 2 ? (
              <StepLocation
                value={payload.location}
                errors={errors}
                patch={(x) => patch("location", x)}
                regions={catalogs.regions}
                communes={catalogs.communes}
              />
            ) : (
              <StepSummary
                payload={payload}
                catalogs={catalogs}
                canPublish={canPublish}
                onStatus={(status) => setPayload((p) => ({ ...p, status }))}
                goTo={go}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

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
              disabled={pending}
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
              disabled={pending}
              aria-busy={pending}
              className={buttonClasses("primary", "rounded-full px-6")}
            >
              <LuCamera aria-hidden="true" className="size-4" />
              {pending ? "Guardando..." : "Guardar y subir fotos"}
            </button>
          </div>
        )}
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} duration={TOAST_MS} />
    </form>
  );
}
