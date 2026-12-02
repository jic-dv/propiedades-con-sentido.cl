"use client";

import Link from "next/link";
import { useActionState } from "react";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import Turnstile from "@/features/auth/components/turnstile";
import type { FormState } from "@/shared/types/form-state";
import { submitContactAction } from "./actions";

const initial: FormState = { ok: false };

export default function ContactForm({ propertyId }: { propertyId?: string }) {
  const [state, action] = useActionState(submitContactAction, initial);
  const v = (k: string) => state.values?.[k] ?? "";
  const err = (k: string) => state.fieldErrors?.[k];

  if (state.ok) {
    return (
      <p role="status" className="bg-ok-soft text-ok rounded-lg p-4">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      {propertyId ? <input type="hidden" name="propertyId" value={propertyId} /> : null}
      {/* Campo trampa para bots: oculto a personas y a lectores de pantalla. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          No completar
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Field
        name="name"
        label="Nombre"
        required
        autoComplete="name"
        maxLength={80}
        defaultValue={v("name")}
        errors={err("name")}
      />
      <Field
        name="email"
        label="Correo"
        type="email"
        required
        autoComplete="email"
        maxLength={254}
        defaultValue={v("email")}
        errors={err("email")}
      />
      <Field
        name="phone"
        label="Teléfono (opcional)"
        type="tel"
        autoComplete="tel"
        maxLength={20}
        defaultValue={v("phone")}
        errors={err("phone")}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm font-medium">
          Mensaje
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          maxLength={2000}
          defaultValue={v("message")}
          aria-invalid={err("message") ? true : undefined}
          className="border-muted rounded-lg border bg-white p-3 text-base"
        />
        {err("message") ? <p className="text-danger text-sm">{err("message")?.[0]}</p> : null}
      </div>
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0" />
          <span>
            Acepto que usen mis datos para responder mi consulta, según los{" "}
            <Link href="/terminos" className="underline">
              términos
            </Link>{" "}
            y la{" "}
            <Link href="/privacidad" className="underline">
              política de privacidad
            </Link>
            .
          </span>
        </label>
        {err("consent") ? <p className="text-danger text-sm">{err("consent")?.[0]}</p> : null}
      </div>
      <Turnstile resetSignal={state} />
      <div>
        <SubmitButton pendingLabel="Enviando...">Enviar mensaje</SubmitButton>
      </div>
    </form>
  );
}
