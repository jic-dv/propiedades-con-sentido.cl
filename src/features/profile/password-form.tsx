"use client";

import { useActionState } from "react";
import { LuKeyRound } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { changePasswordAction } from "./actions";

const initial: FormState = { ok: false };

export default function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initial);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <Field
        name="currentPassword"
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        required
        icon={<LuKeyRound className="size-4" />}
        errors={state.fieldErrors?.currentPassword}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="password"
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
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
          required
          errors={state.fieldErrors?.confirmPassword}
        />
      </div>
      <StickyActions>
        <SubmitButton pendingLabel="Guardando...">Cambiar contraseña</SubmitButton>
      </StickyActions>
    </form>
  );
}
