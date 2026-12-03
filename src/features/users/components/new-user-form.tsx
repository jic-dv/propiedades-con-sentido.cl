"use client";

import StickyActions from "@/shared/components/ui/sticky-actions";
import { useActionState, useState } from "react";
import {
  LuCheck,
  LuCopy,
  LuEye,
  LuEyeOff,
  LuKeyRound,
  LuMail,
  LuShuffle,
  LuUser,
} from "react-icons/lu";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import AvatarEditor from "@/features/profile/avatar-editor";
import PhoneField from "@/shared/components/ui/phone-field";
import SelectInput from "@/shared/components/ui/select-input";
import { useToast } from "@/shared/components/ui/toaster";
import type { FormState } from "@/shared/types/form-state";
import { createUserAction } from "../actions";

const initial: FormState = { ok: false };

/** Contrasena generada: se muestra una sola vez para copiarla y compartirla por un canal seguro. */
function GeneratedPassword({ secret }: { secret: string }) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  return (
    <div className="bg-accent-soft border-accent/20 flex flex-col gap-2 rounded-2xl border p-4">
      <p className="text-ink text-sm font-semibold">Contraseña generada</p>
      <p className="text-muted text-xs">
        Cópiala ahora: no se vuelve a mostrar. Compártela con la persona por un canal seguro.
      </p>
      <div className="flex items-center gap-2">
        <code className="border-line text-ink min-w-0 flex-1 truncate rounded-xl border bg-white px-3 py-2.5 font-mono text-sm select-all">
          {secret}
        </code>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(secret);
              setCopied(true);
              notify({ tone: "success", message: "Contraseña copiada." });
            } catch {
              notify({
                tone: "warning",
                message: "No se pudo copiar. Selecciónala y cópiala a mano.",
              });
            }
          }}
          className="bg-brand-blue hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-white transition-[filter]"
        >
          {copied ? (
            <LuCheck aria-hidden="true" className="size-4" />
          ) : (
            <LuCopy aria-hidden="true" className="size-4" />
          )}
          {copied ? "Copiada" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export default function NewUserForm({ roles }: { roles: { id: string; name: string }[] }) {
  const [state, action] = useActionState(createUserAction, initial);
  const [mode, setMode] = useState<"generate" | "manual">("generate");
  const [show, setShow] = useState(false);
  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  // Tras crear con exito el formulario se vuelve a montar vacio.
  const formKey = state.ok ? `ok-${state.message}` : "form";
  return (
    <form key={formKey} action={action} className="flex max-w-xl flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      {state.ok && state.secret ? <GeneratedPassword secret={state.secret} /> : null}
      <AvatarEditor mode="form" firstName="" />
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
        hint="Es el correo con el que ingresará. No se envía ninguna confirmación."
        icon={<LuMail className="size-4" />}
      />
      <PhoneField
        label="Teléfono de contacto"
        defaultValue={v.phone}
        errors={err.phone}
        required
        hint="Será público: los clientes lo usan para contactar al ejecutivo."
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="roleId" className="text-sm font-medium">
          Rol
        </label>
        <SelectInput
          id="roleId"
          name="roleId"
          defaultValue={v.roleId ?? ""}
          placeholder="Elige un rol"
          invalid={Boolean(err.roleId?.length)}
          className="max-w-xs"
          options={roles.map((r) => ({ value: r.id, label: r.name }))}
        />
        {err.roleId?.length ? <p className="text-danger text-sm">{err.roleId[0]}</p> : null}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Contraseña</legend>
        <input type="hidden" name="passwordMode" value={mode} />
        <div
          role="group"
          aria-label="Cómo crear la contraseña"
          className="bg-surface-2 flex w-fit gap-1 rounded-full p-1"
        >
          {(
            [
              ["generate", "Generar", LuShuffle],
              ["manual", "Escribirla", LuKeyRound],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-all duration-200 ${
                mode === value ? "bg-brand-blue text-white shadow-md" : "text-muted hover:text-ink"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          ))}
        </div>
        {mode === "manual" ? (
          <Field
            name="password"
            label="Contraseña del usuario"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            errors={err.password}
            hint="Entre 12 y 72 caracteres."
            trailing={
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={show}
                className="text-muted hover:bg-surface-2 grid size-9 place-items-center rounded-full transition-colors"
              >
                {show ? (
                  <LuEyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <LuEye aria-hidden="true" className="size-4" />
                )}
              </button>
            }
          />
        ) : (
          <p className="text-muted text-sm">
            Generaremos una contraseña segura y te la mostraremos una sola vez al crear la cuenta.
          </p>
        )}
      </fieldset>

      <StickyActions>
        <SubmitButton pendingLabel="Creando...">Crear usuario</SubmitButton>
      </StickyActions>
    </form>
  );
}
