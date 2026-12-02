"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type FormState } from "@/features/auth/actions";
import Field from "./field";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";
import Turnstile from "./turnstile";

const initial: FormState = { ok: false };

export default function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signInAction, initial);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      {next ? <input type="hidden" name="siguiente" value={next} /> : null}
      <Field
        name="email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.password}
      />
      <Turnstile resetSignal={state} />
      <SubmitButton pendingLabel="Ingresando...">Ingresar</SubmitButton>
      <p className="text-sm">
        <Link href="/recuperar-contrasena" className="underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </p>
    </form>
  );
}
