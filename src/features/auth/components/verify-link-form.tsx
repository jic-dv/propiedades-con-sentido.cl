"use client";

import { useActionState } from "react";
import { verifyLinkAction, type FormState } from "@/features/auth/actions";
import FormMessage from "./form-message";
import SubmitButton from "./submit-button";

const initial: FormState = { ok: false };

// El enlace del correo no se consume al abrirlo (los antivirus de correo lo
// abren automaticamente): hace falta pulsar el boton.
export default function VerifyLinkForm({
  tokenHash,
  type,
}: {
  tokenHash: string;
  type: "email" | "recovery" | "invite";
}) {
  const [state, action] = useActionState(verifyLinkAction, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage ok={state.ok} message={state.message} signal={state} />
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <SubmitButton pendingLabel="Verificando...">
        {type === "recovery"
          ? "Continuar a restablecer contraseña"
          : type === "invite"
            ? "Aceptar invitación y elegir mi contraseña"
            : "Confirmar mi correo"}
      </SubmitButton>
    </form>
  );
}
