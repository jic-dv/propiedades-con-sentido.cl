"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuCheck, LuCheckCheck, LuCircleX } from "react-icons/lu";
import { useToast } from "@/shared/components/ui/toaster";
import { markVisitsReadAction, setVisitStatusAction } from "./actions";

const BTN =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[filter,background-color] disabled:opacity-60";

/** Acciones de una visita segun su estado: confirmar, cancelar (libera el horario) o marcarla realizada. */
export function VisitActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  if (status === "realizada" || status === "cancelada") return null;
  const run = (next: "confirmada" | "realizada" | "cancelada") =>
    start(async () => {
      const res = await setVisitStatusAction(id, next);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: `visit-${id}` });
      router.refresh();
    });
  return (
    <div className="flex flex-wrap gap-2">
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
        onClick={() => {
          if (window.confirm("¿Cancelar esta visita? El horario volverá a quedar libre.")) {
            run("cancelada");
          }
        }}
        className={`${BTN} border-line text-ink hover:bg-surface-2 border`}
      >
        <LuCircleX aria-hidden="true" className="size-4" />
        Cancelar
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
