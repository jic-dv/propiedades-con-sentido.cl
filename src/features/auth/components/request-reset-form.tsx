"use client";

import { useActionState } from "react";
import { requestPasswordResetAction, type FormState } from "@/features/auth/actions";
import Field from "./field";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";
import Turnstile from "./turnstile";

const initial: FormState = { ok: false };

export default function RequestResetForm() {
  const [state, action] = useActionState(requestPasswordResetAction, initial);

  if (state.ok) return <FormMessage ok message={state.message} />;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      <Field
        name="email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Turnstile resetSignal={state} />
      <SubmitButton pendingLabel="Enviando...">Enviar instrucciones</SubmitButton>
    </form>
  );
}
