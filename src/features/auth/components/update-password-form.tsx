"use client";

import { useActionState } from "react";
import { updatePasswordAction, type FormState } from "@/features/auth/actions";
import Field from "./field";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";

const initial: FormState = { ok: false };

export default function UpdatePasswordForm() {
  const [state, action] = useActionState(updatePasswordAction, initial);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <Field
        name="password"
        label="Nueva contraseña"
        type="password"
        autoComplete="new-password"
        placeholder="Mínimo 12 caracteres"
        hint="Mínimo 12 caracteres."
        required
        minLength={12}
        errors={state.fieldErrors?.password}
      />
      <Field
        name="confirmPassword"
        label="Repite la nueva contraseña"
        type="password"
        autoComplete="new-password"
        placeholder="Escríbela de nuevo"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Guardando...">Guardar contraseña</SubmitButton>
    </form>
  );
}
