"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LuTrash2 } from "react-icons/lu";
import ConfirmDialog from "@/shared/components/ui/confirm-dialog";
import { useToast } from "@/shared/components/ui/toaster";
import { deleteMessageAction } from "./actions";

export type MessageKind = "mensaje" | "formulario" | "whatsapp" | "chatbot" | "alianza";

/** Dialogo de confirmacion para eliminar un mensaje o solicitud; el aviso de resultado sale como toast. */
export function DeleteMessageDialog({
  id,
  kind,
  name,
  open,
  onClose,
}: {
  id: string;
  kind: MessageKind;
  name: string;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const noun = kind === "mensaje" ? "mensaje" : "solicitud";
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`Eliminar ${noun}`}
      pending={pending}
      confirmLabel={`Sí, eliminar ${noun}`}
      onConfirm={() =>
        start(async () => {
          const res = await deleteMessageAction({ id, kind });
          notify({ tone: res.ok ? "success" : "error", message: res.message, key: `del-${id}` });
          if (res.ok) onClose();
          router.refresh();
        })
      }
    >
      <p>
        Vas a eliminar {kind === "mensaje" ? "el mensaje" : "la solicitud"} de{" "}
        <strong>{name}</strong>.
        {kind === "mensaje"
          ? " Dejará de verse aquí y en Clientes."
          : " Se borra de forma definitiva."}{" "}
        No se puede deshacer.
      </p>
    </ConfirmDialog>
  );
}

/** Boton "Eliminar" de las tarjetas de solicitud. */
export default function DeleteMessageButton({
  id,
  kind,
  name,
}: {
  id: string;
  kind: MessageKind;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-line text-danger hover:bg-danger-soft inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors"
      >
        <LuTrash2 aria-hidden="true" className="size-4" />
        Eliminar
      </button>
      <DeleteMessageDialog
        id={id}
        kind={kind}
        name={name}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
