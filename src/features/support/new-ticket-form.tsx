"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import { inputClass } from "@/shared/components/ui/input-class";
import { useActionState } from "react";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import type { FormState } from "@/shared/types/form-state";
import { createTicketAction } from "./actions";

const initial: FormState = { ok: false };

export default function NewTicketForm() {
  const [state, action] = useActionState(createTicketAction, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <Field
        name="subject"
        label="Asunto"
        required
        maxLength={140}
        errors={state.fieldErrors?.subject}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="body" className="text-sm font-medium">
          Describe tu consulta
        </label>
        <textarea
          id="body"
          name="body"
          required
          rows={6}
          maxLength={5000}
          aria-invalid={state.fieldErrors?.body ? true : undefined}
          aria-describedby={state.fieldErrors?.body ? "body-error" : undefined}
          className={`${inputClass} py-2.5`}
        />
        {state.fieldErrors?.body ? (
          <p id="body-error" className="text-danger text-sm">
            {state.fieldErrors.body[0]}
          </p>
        ) : null}
      </div>
      <StickyActions>
        <SubmitButton pendingLabel="Enviando...">Enviar solicitud</SubmitButton>
      </StickyActions>
    </form>
  );
}
