"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import Turnstile from "@/features/auth/components/turnstile";
import PhoneField from "@/shared/components/ui/phone-field";
import { inputClass } from "@/shared/components/ui/input-class";
import type { FormState } from "@/shared/types/form-state";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  LuCircleCheck,
  LuClipboardCheck,
  LuKeyRound,
  LuLoader,
  LuMail,
  LuSearch,
  LuSend,
  LuTag,
  LuTrendingUp,
  LuUser,
} from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";
import { submitContactAction } from "./actions";

const initial: FormState = { ok: false };

// Atajos que dejan escrito el inicio del mensaje: menos friccion para empezar a escribir.
const TOPICS = [
  { key: "vender", label: "Vender", icon: LuTag, text: "Hola, quiero vender mi propiedad. " },
  {
    key: "arrendar",
    label: "Arrendar",
    icon: LuKeyRound,
    text: "Hola, quiero arrendar mi propiedad. ",
  },
  { key: "buscar", label: "Busco propiedad", icon: LuSearch, text: "Hola, busco una propiedad. " },
  {
    key: "administrar",
    label: "Administración",
    icon: LuClipboardCheck,
    text: "Hola, me interesa que administren mi arriendo. ",
  },
  {
    key: "invertir",
    label: "Inversión",
    icon: LuTrendingUp,
    text: "Hola, quiero asesoría para invertir. ",
  },
] as const;

function Submit() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="bg-brand-blue-text group shadow-soft hover:bg-accent inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-full px-7 text-base font-medium text-white transition-all disabled:opacity-70 sm:w-auto"
    >
      {pending ? t("Enviando...") : t("Enviar mensaje")}
      <span className="text-accent flex size-8 items-center justify-center rounded-full bg-white transition-transform group-hover:translate-x-0.5 group-hover:-rotate-12">
        {pending ? (
          <LuLoader aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <LuSend aria-hidden="true" className="size-4" />
        )}
      </span>
    </button>
  );
}

export default function ContactForm({
  propertyId,
  executiveId,
}: {
  propertyId?: string;
  /** Escribe directo a un integrante del equipo (seccion Nuestro equipo). */
  executiveId?: string;
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(submitContactAction, initial);
  const uid = useId();
  const v = (k: string) => state.values?.[k] ?? "";
  // Los avisos del servidor llegan en español: se muestran en el idioma de la pagina.
  const err = (k: string) => state.fieldErrors?.[k]?.map((e) => t(e));
  const message_ = state.message ? t(state.message) : state.message;
  const [message, setMessage] = useState(() => v("message"));
  const [topic, setTopic] = useState<string | null>(null);

  if (state.ok) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="bg-ok-soft text-ok flex size-14 items-center justify-center rounded-full">
          <LuCircleCheck aria-hidden="true" className="size-7" />
        </span>
        <p className="font-display text-ink text-2xl">{t("¡Mensaje enviado!")}</p>
        <p className="text-muted max-w-xs">{message_}</p>
      </div>
    );
  }

  const pickTopic = (item: (typeof TOPICS)[number]) => {
    const previous = TOPICS.find((x) => x.key === topic)?.text;
    // Solo se reemplaza el texto si la persona aun no escribio nada propio.
    if (!message.trim() || message === t(previous ?? "") || message === previous) {
      setMessage(t(item.text));
    }
    setTopic(item.key);
  };

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={message_} signal={state} />
      {propertyId ? (
        <p className="text-muted -mt-1 text-sm">
          {t(
            "Tu consulta llega directo al ejecutivo de esta propiedad, que te contactará con los datos que dejes aquí.",
          )}
        </p>
      ) : null}
      {executiveId ? (
        <p className="text-muted -mt-1 text-sm">
          {t(
            "Tu mensaje llega directo a este ejecutivo, que te responderá con los datos que dejes aquí.",
          )}
        </p>
      ) : null}
      {propertyId ? <input type="hidden" name="propertyId" value={propertyId} /> : null}
      {executiveId ? <input type="hidden" name="executiveId" value={executiveId} /> : null}
      {/* Campo trampa para bots: oculto a personas y a lectores de pantalla. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("No completar")}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {!propertyId && !executiveId ? (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="text-ink mb-2.5 text-sm font-medium">
            {t("¿En qué te ayudamos?")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((item) => {
              const active = topic === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickTopic(item)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-all ${
                    active
                      ? "bg-brand-blue-text border-brand-blue text-white shadow-md"
                      : "border-line text-ink hover:border-brand-blue/40 bg-white hover:-translate-y-0.5"
                  }`}
                >
                  <item.icon
                    aria-hidden="true"
                    className={`size-4 ${active ? "text-white" : "text-brand-blue-text"}`}
                  />
                  {t(item.label)}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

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
      <div className="grid gap-5">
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
          label={propertyId ? t("Teléfono") : t("Teléfono (opcional)")}
          required={Boolean(propertyId)}
          defaultValue={v("phone")}
          errors={err("phone")}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-message`} className="text-sm font-medium">
          {t("Mensaje")}
        </label>
        <textarea
          id={`${uid}-message`}
          name="message"
          rows={5}
          required
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("Cuéntanos sobre la propiedad o lo que buscas.")}
          aria-invalid={err("message") ? true : undefined}
          aria-describedby={err("message") ? `${uid}-message-error` : undefined}
          className={`${inputClass} resize-y py-3`}
        />
        {err("message") ? (
          <p id={`${uid}-message-error`} className="text-danger text-sm">
            {err("message")?.[0]}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-ink/80 flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>
            {t("Acepto que usen mis datos para responder mi consulta, según los")}{" "}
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
      <StickyActions className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <Submit />
      </StickyActions>
    </form>
  );
}
