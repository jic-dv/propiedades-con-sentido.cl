"use client";

import { useActionState } from "react";
import { LuUser } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import PhoneField from "@/shared/components/ui/phone-field";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { FormState } from "@/shared/types/form-state";
import { updateProfileAction } from "./actions";

const initial: FormState = { ok: false };

export default function ProfileForm({
  firstName,
  lastName,
  phone,
  email,
  role,
}: {
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string;
  role: string;
}) {
  const [state, action] = useActionState(updateProfileAction, initial);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="firstName"
          label="Nombre"
          defaultValue={firstName}
          autoComplete="given-name"
          required
          icon={<LuUser className="size-4" />}
          errors={state.fieldErrors?.firstName}
        />
        <Field
          name="lastName"
          label="Apellido"
          defaultValue={lastName}
          autoComplete="family-name"
          required
          errors={state.fieldErrors?.lastName}
        />
      </div>
      <PhoneField defaultValue={phone ?? undefined} errors={state.fieldErrors?.phone} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="email"
          label="Correo"
          value={email}
          readOnly
          hint="Para cambiarlo, pídeselo a la administración."
        />
        <Field name="role" label="Rol" value={role} readOnly />
      </div>
      <StickyActions>
        <SubmitButton pendingLabel="Guardando...">Guardar cambios</SubmitButton>
      </StickyActions>
    </form>
  );
}
