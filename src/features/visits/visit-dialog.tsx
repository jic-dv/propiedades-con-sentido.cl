"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { LuCalendarCheck, LuCircleCheck, LuLoader, LuMail, LuUser } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import Turnstile from "@/features/auth/components/turnstile";
import Modal from "@/shared/components/ui/modal";
import { inputClass } from "@/shared/components/ui/input-class";
import PhoneField from "@/shared/components/ui/phone-field";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { bookVisitAction, loadCalendarAction } from "./public-actions";
import type { PublicDay } from "./queries";
import { useI18n } from "@/lib/i18n/client";
import { dayLabel, dayParts, fullWhen } from "./time";

const initial: FormState = { ok: false };
type Calendar = { broker: string | null; days: PublicDay[] } | null;

function Submit() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="bg-brand-blue hover:bg-accent inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full px-7 text-base font-medium text-white transition-colors disabled:opacity-70 sm:w-auto"
    >
      {pending ? (
        <LuLoader aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <LuCalendarCheck aria-hidden="true" className="size-4" />
      )}
      {pending ? t("Agendando...") : t("Agendar visita")}
    </button>
  );
}

function Booking({
  propertyId,
  calendar,
  reload,
}: {
  propertyId: string;
  calendar: NonNullable<Calendar>;
  reload: () => void;
}) {
  const { t, numberLocale } = useI18n();
  const uid = useId();
  const [state, action] = useActionState(bookVisitAction, initial);
  const days = calendar.days;
  const firstFree = days.find((d) => d.free.length > 0)?.date ?? days[0]!.date;
  const [day, setDay] = useState(firstFree);
  const [slotId, setSlotId] = useState("");
  const v = (k: string) => state.values?.[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k]?.map((e) => t(e));
  const message = state.message ? t(state.message) : state.message;
  const current = days.find((d) => d.date === day) ?? days[0]!;
  const chosen = current.free.find((s) => s.id === slotId);

  // Si otra persona tomo el horario mientras se completaba el formulario, se limpia la eleccion
  // y se actualiza el calendario.
  const slotError = err("slotId");
  const [handled, setHandled] = useState<FormState | null>(null);
  if (slotError && handled !== state) {
    setHandled(state);
    setSlotId("");
  }
  useEffect(() => {
    if (slotError) reload();
  }, [slotError, state, reload]);

  if (state.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="bg-ok-soft text-ok flex size-14 items-center justify-center rounded-full">
          <LuCircleCheck aria-hidden="true" className="size-7" />
        </span>
        <p className="font-display text-ink text-2xl">{t("¡Solicitud enviada!")}</p>
        {state.values?.when ? (
          <p className="text-ink font-medium capitalize">
            {fullWhen(state.values.when, numberLocale)}
          </p>
        ) : null}
        <p className="text-muted max-w-sm">
          {t(
            "{broker} confirmará tu visita y se pondrá en contacto contigo con los datos que dejaste. El horario ya quedó reservado a tu nombre.",
            { broker: calendar.broker ?? t("El ejecutivo") },
          )}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={message} signal={state} />
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="hidden" name="slotId" value={slotId} />
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("No completar")}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-ink mb-2 text-sm font-medium">{t("1. Elige el día")}</legend>
        <div
          className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6"
          role="group"
          aria-label={t("Días")}
        >
          {days.map((d) => {
            const full = d.free.length === 0;
            const on = d.date === day;
            const { weekday: wd, day: num, month: mon } = dayParts(d.date, numberLocale);
            return (
              <button
                key={d.date}
                type="button"
                disabled={full}
                aria-pressed={on}
                aria-label={`${dayLabel(d.date, "long", numberLocale)}, ${full ? t("completo") : t("{n} horarios libres", { n: d.free.length })}`}
                onClick={() => {
                  setDay(d.date);
                  setSlotId("");
                }}
                className={`flex min-h-16 flex-col items-center justify-center rounded-xl border px-1 py-1.5 transition-colors ${
                  on
                    ? "border-brand-blue bg-brand-blue text-white"
                    : full
                      ? "border-line bg-surface-2 text-muted cursor-not-allowed"
                      : "border-line hover:border-brand-blue/50 bg-white"
                }`}
              >
                <span className="text-xs capitalize">{wd}</span>
                <span className="text-lg leading-tight font-semibold tabular-nums">{num}</span>
                <span
                  className={`text-[0.68rem] capitalize ${on ? "text-white/85" : "text-muted"}`}
                >
                  {full ? t("Completo") : mon}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-ink mb-2 text-sm font-medium">
          {t("2. Elige la hora")}{" "}
          <span className="text-muted font-normal capitalize">
            ({dayLabel(current.date, "long", numberLocale)})
          </span>
        </legend>
        <div className="flex flex-col gap-3" role="group" aria-label={t("Horas")}>
          {[
            { label: t("Mañana"), items: current.free.filter((s) => s.time < "13:00") },
            { label: t("Tarde"), items: current.free.filter((s) => s.time >= "13:00") },
          ]
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <div key={g.label} className="flex flex-col gap-1.5">
                <p className="text-muted text-xs font-medium tracking-wide uppercase">{g.label}</p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {g.items.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={s.id === slotId}
                      onClick={() => setSlotId(s.id)}
                      className={`min-h-10 rounded-lg border px-1 text-sm font-medium tabular-nums transition-colors ${
                        s.id === slotId
                          ? "border-brand-blue bg-brand-blue text-white"
                          : "border-line hover:border-brand-blue/50 bg-white"
                      }`}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
        {current.taken > 0 ? (
          <p className="text-muted text-xs">
            {current.taken === 1
              ? t("Otro horario de este día ya fue tomado.")
              : t("Otros {n} horarios de este día ya fueron tomados.", { n: current.taken })}
          </p>
        ) : null}
        {err("slotId") ? <p className="text-danger text-sm">{err("slotId")?.[0]}</p> : null}
        {chosen ? (
          <p className="bg-accent-soft text-ink rounded-xl px-3 py-2 text-sm">
            {t("Visita el {day} de {from} a {to} h.", {
              day: dayLabel(current.date, "long", numberLocale),
              from: chosen.time,
              to: chosen.endTime,
            })}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="text-ink mb-2 text-sm font-medium">{t("3. Tus datos")}</legend>
        <Field
          id={`${uid}-name`}
          name="name"
          label={t("Nombre")}
          required
          autoComplete="name"
          maxLength={80}
          placeholder={t("¿Cómo te llamas?")}
          icon={<LuUser className="size-4" />}
          defaultValue={v("name")}
          errors={err("name")}
        />
        <Field
          id={`${uid}-email`}
          name="email"
          label={t("Correo")}
          type="email"
          required
          autoComplete="email"
          maxLength={254}
          placeholder={t("tu@correo.cl")}
          icon={<LuMail className="size-4" />}
          defaultValue={v("email")}
          errors={err("email")}
        />
        <PhoneField
          idPrefix={`${uid}-phone`}
          label={t("Teléfono")}
          required
          defaultValue={v("phone")}
          errors={err("phone")}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-message`} className="text-sm font-medium">
            {t("Comentario (opcional)")}
          </label>
          <textarea
            id={`${uid}-message`}
            name="message"
            rows={3}
            maxLength={500}
            defaultValue={v("message")}
            placeholder={t("Por ejemplo: iré con mi pareja.")}
            className={`${inputClass} resize-y py-3`}
          />
        </div>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label className="text-ink/80 flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>
            {t("Acepto que usen mis datos para coordinar la visita, según los")}{" "}
            <Link
              href="/terminos"
              title={t("Términos y condiciones")}
              className="text-brand-blue-text underline underline-offset-2"
            >
              {t("términos")}
            </Link>{" "}
            {t("y la")}{" "}
            <Link
              href="/privacidad"
              title={t("Política de privacidad")}
              className="text-brand-blue-text underline underline-offset-2"
            >
              {t("política de privacidad")}
            </Link>
            .
          </span>
        </label>
        {err("consent") ? <p className="text-danger text-sm">{err("consent")?.[0]}</p> : null}
      </div>
      <Turnstile resetSignal={state} />
      <StickyActions className="flex justify-end">
        <Submit />
      </StickyActions>
    </form>
  );
}

/** Boton "Agendar visita" de la ficha: abre el calendario del ejecutivo con horarios libres reales. */
export default function VisitDialog({ propertyId }: { propertyId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [calendar, setCalendar] = useState<Calendar | undefined>(undefined);
  const close = useCallback(() => setOpen(false), []);
  const reload = useCallback(() => {
    loadCalendarAction(propertyId).then(setCalendar, () => setCalendar(null));
  }, [propertyId]);

  const openDialog = () => {
    setCalendar(undefined);
    setOpen(true);
    reload();
  };

  const hasDays = Boolean(calendar && calendar.days.length > 0);
  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-haspopup="dialog"
        className="border-pcs-orange bg-pcs-orange text-ink inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border px-5 text-sm font-semibold shadow-md transition-colors hover:border-[#f59a47] hover:bg-[#f59a47]"
      >
        <LuCalendarCheck aria-hidden="true" className="icon-hover size-4" />
        {t("Agendar visita")}
      </button>
      <Modal open={open} onClose={close} title={t("Agenda una visita")} size="lg">
        {calendar === undefined ? (
          <p role="status" className="text-muted flex items-center gap-2 py-8 text-sm">
            <LuLoader aria-hidden="true" className="size-4 animate-spin" />
            {t("Buscando horarios disponibles...")}
          </p>
        ) : hasDays ? (
          <>
            <p className="text-muted mb-4 text-sm">
              {t(
                "Estos son los horarios que {broker} tiene libres. Elige uno y te confirmará la visita.",
                { broker: calendar!.broker ?? t("el ejecutivo") },
              )}
            </p>
            <Booking propertyId={propertyId} calendar={calendar!} reload={reload} />
          </>
        ) : (
          <p className="text-muted py-6 text-sm">
            {t(
              "Por ahora este ejecutivo no tiene horarios disponibles. Puedes escribirle con el botón «Contactar ejecutivo/a» y coordinarán la visita.",
            )}
          </p>
        )}
      </Modal>
    </>
  );
}
