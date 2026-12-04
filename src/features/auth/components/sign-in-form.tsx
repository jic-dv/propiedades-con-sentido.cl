"use client";

import { useActionState, useState } from "react";
import { LuEye, LuEyeOff, LuLock, LuMail } from "react-icons/lu";
import { signInAction, type FormState } from "@/features/auth/actions";
import Field from "./field";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";
import Turnstile from "./turnstile";

const initial: FormState = { ok: false };

export default function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInAction, initial);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      {next ? <input type="hidden" name="siguiente" value={next} /> : null}
      <Field
        name="email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        placeholder="nombre@correo.cl"
        required
        icon={<LuMail className="size-4" />}
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        name="password"
        label="Contraseña"
        type={show ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Ingresa tu contraseña"
        required
        icon={<LuLock className="size-4" />}
        errors={state.fieldErrors?.password}
        trailing={
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={show}
            className="text-muted hover:text-ink hover:bg-surface-2 grid size-9 place-items-center rounded-full transition-colors"
          >
            {show ? (
              <LuEyeOff aria-hidden="true" className="size-4" />
            ) : (
              <LuEye aria-hidden="true" className="size-4" />
            )}
          </button>
        }
      />
      <Turnstile resetSignal={state} />
      <SubmitButton pendingLabel="Ingresando..." fullWidth>
        Ingresar
      </SubmitButton>
    </form>
  );
}
