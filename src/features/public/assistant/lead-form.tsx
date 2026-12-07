"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { FaWhatsapp } from "react-icons/fa6";
import { LuLoader, LuSend, LuUser } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import Turnstile from "@/features/auth/components/turnstile";
import { submitChatbotLeadAction } from "@/features/contact/chatbot-actions";
import { CHATBOT_MESSAGE_MAX } from "@/features/contact/chatbot-limits";
import PhoneField from "@/shared/components/ui/phone-field";
import type { FormState } from "@/shared/types/form-state";
import type { LeadTopic } from "./engine";

export type LeadRequest = {
  channel: "mensaje" | "whatsapp";
  topic: LeadTopic;
  propertyId?: string;
  propertyTitle?: string;
  broker?: string | null;
  message: string;
};

const initial: FormState = { ok: false };

function Submit({ whatsapp }: { whatsapp: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-md transition-[filter] hover:brightness-110 disabled:opacity-70 ${
        whatsapp ? "bg-[oklch(0.52_0.14_150)]" : "bg-brand-blue-text"
      }`}
    >
      {pending ? (
        <LuLoader aria-hidden="true" className="size-4 animate-spin" />
      ) : whatsapp ? (
        <FaWhatsapp aria-hidden="true" className="size-4" />
      ) : (
        <LuSend aria-hidden="true" className="size-4" />
      )}
      {pending ? "Enviando..." : whatsapp ? "Ir al WhatsApp del ejecutivo" : "Enviar solicitud"}
    </button>
  );
}

/**
 * Formulario del asistente: mismos campos y validaciones que los demas formularios de la web (nombre, apellido,
 * telefono con codigo de pais y consentimiento). Al enviarse queda en la pestaña Chatbot del CRM.
 */
export default function ChatLeadForm({
  request,
  onCancel,
  onDone,
}: {
  request: LeadRequest;
  onCancel: () => void;
  onDone: (result: { message: string; url?: string }) => void;
}) {
  const [state, action] = useActionState(submitChatbotLeadAction, initial);
  const uid = useId();
  const [message, setMessage] = useState(request.message.slice(0, CHATBOT_MESSAGE_MAX));
  const done = useRef(false);
  const v = (k: string) => state.values?.[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k];
  const whatsapp = request.channel === "whatsapp";

  useEffect(() => {
    if (!state.ok || done.current) return;
    done.current = true;
    onDone({ message: state.message ?? "¡Listo!", url: state.url });
  }, [state, onDone]);

  return (
    <form
      action={action}
      noValidate
      aria-label={whatsapp ? "Datos para contactar al ejecutivo" : "Datos para que te contactemos"}
      className="border-line flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-sm"
    >
      <p className="text-ink text-sm leading-relaxed">
        {whatsapp
          ? `Para escribirle a ${request.broker ?? "el ejecutivo"}${request.propertyTitle ? ` por «${request.propertyTitle}»` : ""}, déjame tus datos. Así la corredora registra tu consulta.`
          : `Déjame tus datos y ${request.broker ?? "un ejecutivo"} te contacta a la brevedad.`}
      </p>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <input type="hidden" name="channel" value={request.channel} />
      <input type="hidden" name="topic" value={request.topic} />
      <input type="hidden" name="propertyId" value={request.propertyId ?? ""} />
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          No completar
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Field
        id={`${uid}-first`}
        name="firstName"
        label="Nombre"
        required
        autoComplete="given-name"
        maxLength={80}
        placeholder="Tu nombre"
        icon={<LuUser className="size-4" />}
        defaultValue={v("firstName")}
        errors={err("firstName")}
      />
      <Field
        id={`${uid}-last`}
        name="lastName"
        label="Apellido"
        required
        autoComplete="family-name"
        maxLength={80}
        placeholder="Tu apellido"
        icon={<LuUser className="size-4" />}
        defaultValue={v("lastName")}
        errors={err("lastName")}
      />
      <PhoneField
        idPrefix={`${uid}-phone`}
        label="Teléfono"
        required
        defaultValue={v("phone")}
        errors={err("phone")}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${uid}-msg`} className="text-sm font-medium">
          Tu consulta <span className="text-muted font-normal">(opcional)</span>
        </label>
        <textarea
          id={`${uid}-msg`}
          name="message"
          rows={3}
          maxLength={CHATBOT_MESSAGE_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-describedby={`${uid}-count`}
          className="border-line focus:border-accent rounded-2xl border bg-white px-4 py-2.5 text-sm outline-none"
        />
        <p id={`${uid}-count`} className="text-muted text-right text-xs">
          {message.length}/{CHATBOT_MESSAGE_MAX}
        </p>
        {err("message") ? <p className="text-danger text-sm">{err("message")?.[0]}</p> : null}
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-ink/80 flex items-start gap-3 text-xs leading-relaxed">
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>
            Acepto que registren mis datos para atender mi consulta, según los{" "}
            <Link
              href="/terminos"
              title="Términos y condiciones"
              className="text-brand-blue-text underline underline-offset-2"
            >
              términos
            </Link>{" "}
            y la{" "}
            <Link
              href="/privacidad"
              title="Política de privacidad"
              className="text-brand-blue-text underline underline-offset-2"
            >
              política de privacidad
            </Link>
            .
          </span>
        </label>
        {err("consent") ? <p className="text-danger text-sm">{err("consent")?.[0]}</p> : null}
      </div>
      <Turnstile resetSignal={state} />
      <div className="flex flex-col gap-2">
        <Submit whatsapp={whatsapp} />
        <button
          type="button"
          onClick={onCancel}
          className="text-muted hover:text-ink min-h-10 rounded-full text-sm font-medium"
        >
          Volver al chat
        </button>
      </div>
    </form>
  );
}
