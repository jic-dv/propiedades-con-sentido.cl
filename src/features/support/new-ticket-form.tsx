"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import { inputClass } from "@/shared/components/ui/input-class";
import { useActionState, useState } from "react";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import SelectInput from "@/shared/components/ui/select-input";
import type { FormState } from "@/shared/types/form-state";
import { createTicketAction } from "./actions";
import { SUPPORT_MAX_CHARS, SUPPORT_SUBJECTS } from "./subjects";

const initial: FormState = { ok: false };

export default function NewTicketForm() {
  const [state, action] = useActionState(createTicketAction, initial);
  const [body, setBody] = useState("");
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="subject" className="text-sm font-medium">
          Asunto
        </label>
        <SelectInput
          id="subject"
          name="subject"
          placeholder="Elige el asunto"
          defaultValue={state.values?.subject ?? ""}
          invalid={Boolean(state.fieldErrors?.subject?.length)}
          className="max-w-md"
          options={SUPPORT_SUBJECTS.map((x) => ({ value: x, label: x }))}
        />
        {state.fieldErrors?.subject ? (
          <p className="text-danger text-sm">{state.fieldErrors.subject[0]}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="body" className="text-sm font-medium">
          Describe tu consulta
        </label>
        <textarea
          id="body"
          name="body"
          required
          rows={6}
          maxLength={SUPPORT_MAX_CHARS}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={state.fieldErrors?.body ? true : undefined}
          aria-describedby={state.fieldErrors?.body ? "body-error" : undefined}
          className={`${inputClass} py-2.5`}
        />
        <p className="text-muted text-right text-xs tabular-nums">
          {body.length}/{SUPPORT_MAX_CHARS}
        </p>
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
