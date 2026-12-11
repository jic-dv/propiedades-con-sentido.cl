"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LuCheck, LuCheckCheck, LuCircleX, LuTrash2 } from "react-icons/lu";
import ConfirmDialog from "@/shared/components/ui/confirm-dialog";
import { useToast } from "@/shared/components/ui/toaster";
import { deleteVisitAction, markVisitsReadAction, setVisitStatusAction } from "./actions";

const BTN =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[filter,background-color] disabled:opacity-60";

/** Acciones de una visita segun su estado: confirmar, cancelar (libera el horario) o marcarla realizada; y eliminarla siempre. */
export function VisitActions({ id, status, name }: { id: string; status: string; name: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const open = status !== "realizada" && status !== "cancelada";
  const run = (next: "confirmada" | "realizada" | "cancelada") =>
    start(async () => {
      const res = await setVisitStatusAction(id, next);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: `visit-${id}` });
      setConfirmCancel(false);
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      const res = await deleteVisitAction(id);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: `visit-del-${id}` });
      setConfirmDelete(false);
      router.refresh();
    });
  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Eliminar solicitud de visita"
        pending={pending}
        confirmLabel="Sí, eliminar solicitud"
        onConfirm={remove}
      >
        <p>
          Vas a eliminar la solicitud de visita de <strong>{name}</strong>.
          {open ? " El horario volverá a quedar libre." : ""} No se puede deshacer.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancelar visita"
        pending={pending}
        confirmLabel="Sí, cancelar visita"
        pendingLabel="Cancelando..."
        onConfirm={() => run("cancelada")}
      >
        <p>La visita se cancelará y el horario volverá a quedar libre para otros clientes.</p>
      </ConfirmDialog>
      {open ? (
        <>
          {status === "pendiente" ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => run("confirmada")}
              className={`${BTN} bg-brand-blue hover:bg-accent text-white`}
            >
              <LuCheck aria-hidden="true" className="size-4" />
              Confirmar visita
            </button>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => run("realizada")}
              className={`${BTN} bg-brand-blue hover:bg-accent text-white`}
            >
              <LuCheckCheck aria-hidden="true" className="size-4" />
              Marcar como realizada
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmCancel(true)}
            className={`${BTN} border-line text-ink hover:bg-surface-2 border`}
          >
            <LuCircleX aria-hidden="true" className="size-4" />
            Cancelar
          </button>
        </>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirmDelete(true)}
        className={`${BTN} border-line text-danger hover:bg-danger-soft border`}
      >
        <LuTrash2 aria-hidden="true" className="size-4" />
        Eliminar
      </button>
    </div>
  );
}

export function MarkVisitsRead({ unread }: { unread: number }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  if (unread === 0) return null;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await markVisitsReadAction();
          notify({ tone: res.ok ? "success" : "error", message: res.message, key: "visits-read" });
          router.refresh();
        })
      }
      className="bg-brand-blue hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-md transition-[filter] disabled:opacity-70"
    >
      <LuCheckCheck aria-hidden="true" className="size-4" />
      Marcar todas como leídas ({unread})
    </button>
  );
}
