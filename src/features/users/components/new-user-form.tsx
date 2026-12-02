"use client";

import { useActionState } from "react";
import { LuMail, LuUser } from "react-icons/lu";
import FormMessage from "@/features/auth/components/form-message";
import Field from "@/features/auth/components/field";
import SubmitButton from "@/features/auth/components/submit-button";
import { inputClass } from "@/shared/components/ui/input-class";
import type { FormState } from "@/shared/types/form-state";
import { createUserAction } from "../actions";

const initial: FormState = { ok: false };

export default function NewUserForm({ roles }: { roles: { id: string; name: string }[] }) {
  const [state, action] = useActionState(createUserAction, initial);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex max-w-xl flex-col gap-5">
      <FormMessage ok={state.ok} message={state.message} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="firstName"
          label="Nombre"
          autoComplete="off"
          required
          maxLength={80}
          defaultValue={v.firstName}
          errors={err.firstName}
          icon={<LuUser className="size-4" />}
        />
        <Field
          name="lastName"
          label="Apellido"
          autoComplete="off"
          required
          maxLength={80}
          defaultValue={v.lastName}
          errors={err.lastName}
        />
      </div>
      <Field
        name="email"
        type="email"
        label="Correo"
        autoComplete="off"
        required
        maxLength={254}
        defaultValue={v.email}
        errors={err.email}
        hint="Le enviaremos una invitación a este correo para que elija su contraseña."
        icon={<LuMail className="size-4" />}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="roleId" className="text-sm font-medium">
          Rol
        </label>
        <select
          id="roleId"
          name="roleId"
          required
          defaultValue={v.roleId ?? ""}
          aria-invalid={err.roleId?.length ? true : undefined}
          className={`${inputClass} max-w-xs`}
        >
          <option value="" disabled>
            Elige un rol
          </option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        {err.roleId?.length ? <p className="text-danger text-sm">{err.roleId[0]}</p> : null}
      </div>
      <div>
        <SubmitButton pendingLabel="Creando...">Crear usuario e invitar</SubmitButton>
      </div>
    </form>
  );
}
