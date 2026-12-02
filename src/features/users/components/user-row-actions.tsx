"use client";

import { useState } from "react";
import { LuEye, LuEyeOff, LuKeyRound } from "react-icons/lu";
import Field from "@/features/auth/components/field";
import SubmitButton from "@/features/auth/components/submit-button";
import ActionForm from "@/shared/components/ui/action-form";
import { ActionButton, ActionLink } from "@/shared/components/ui/action-icon";
import Modal from "@/shared/components/ui/modal";
import { LuUserRound } from "react-icons/lu";
import { setUserPasswordAction } from "../actions";

/** Formulario para que un administrador defina una contraseña nueva para otra cuenta. */
export function PasswordForm({ userId, onDone }: { userId: string; onDone?: () => void }) {
  const [show, setShow] = useState(false);
  return (
    <ActionForm action={setUserPasswordAction}>
      <input type="hidden" name="userId" value={userId} />
      <Field
        name="password"
        label="Contraseña nueva"
        type={show ? "text" : "password"}
        autoComplete="new-password"
        minLength={12}
        maxLength={72}
        required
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
      <div className="flex flex-wrap justify-end gap-2">
        {onDone ? (
          <button
            type="button"
            onClick={onDone}
            className="border-line text-ink hover:bg-surface-2 min-h-11 rounded-full border px-5 text-sm font-medium transition-colors"
          >
            Cerrar
          </button>
        ) : null}
        <SubmitButton pendingLabel="Guardando...">Guardar contraseña</SubmitButton>
      </div>
    </ActionForm>
  );
}

/** Acciones de un usuario en la tabla: ver perfil y, si se puede, cambiar su contraseña. */
export default function UserRowActions({
  id,
  name,
  canManage,
}: {
  id: string;
  name: string;
  canManage: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-0.5">
      <ActionLink href={`/panel/usuarios/${id}`} label="Ver perfil" icon={LuUserRound} />
      {canManage ? (
        <>
          <ActionButton
            label="Cambiar contraseña"
            icon={LuKeyRound}
            onClick={() => setOpen(true)}
          />
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Cambiar contraseña"
            icon={<LuKeyRound aria-hidden="true" className="size-4" />}
          >
            <p className="text-sm">
              Define una contraseña nueva para <strong>{name}</strong>. Úsalo si la olvidó.
            </p>
            <PasswordForm userId={id} onDone={() => setOpen(false)} />
          </Modal>
        </>
      ) : null}
    </div>
  );
}
