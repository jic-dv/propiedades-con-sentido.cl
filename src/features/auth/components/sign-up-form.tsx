"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction, type FormState } from "@/features/auth/actions";
import Field from "./field";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";
import Turnstile from "./turnstile";

const initial: FormState = { ok: false };

export default function SignUpForm() {
  const [state, action] = useActionState(signUpAction, initial);

  if (state.ok) return <FormMessage ok message={state.message} />;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="firstName"
          label="Nombre"
          autoComplete="given-name"
          required
          defaultValue={state.values?.firstName}
          errors={state.fieldErrors?.firstName}
        />
        <Field
          name="lastName"
          label="Apellido"
          autoComplete="family-name"
          required
          defaultValue={state.values?.lastName}
          errors={state.fieldErrors?.lastName}
        />
      </div>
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
        autoComplete="new-password"
        hint="Mínimo 12 caracteres. Una frase larga funciona mejor que símbolos."
        required
        minLength={12}
        errors={state.fieldErrors?.password}
      />
      <Field
        name="confirmPassword"
        label="Repite la contraseña"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="acceptTerms"
            required
            aria-describedby={state.fieldErrors?.acceptTerms ? "acceptTerms-error" : undefined}
            className="mt-1 size-5"
          />
          <span>
            Acepto los{" "}
            <Link href="/terminos" target="_blank" rel="noopener" className="underline">
              términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link href="/privacidad" target="_blank" rel="noopener" className="underline">
              política de privacidad
            </Link>
            .
          </span>
        </label>
        {state.fieldErrors?.acceptTerms ? (
          <p id="acceptTerms-error" className="text-danger text-sm">
            {state.fieldErrors.acceptTerms[0]}
          </p>
        ) : null}
      </div>
      <Turnstile resetSignal={state} />
      <SubmitButton pendingLabel="Creando cuenta...">Crear cuenta</SubmitButton>
    </form>
  );
}
