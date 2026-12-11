"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LuTrash2, LuX } from "react-icons/lu";
import ConfirmDialog from "@/shared/components/ui/confirm-dialog";
import { useToast } from "@/shared/components/ui/toaster";
import { clearFreeSlotsAction, deleteSlotAction } from "./actions";
import type { SlotRow } from "./queries";
import { chileDateKey, chileTime, dayLabel } from "./time";

const STATUS: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  realizada: "Realizada",
};

/** Calendario publicado agrupado por dia: horarios libres (se pueden quitar) y horarios con visita. */
export default function SlotList({ slots, ownerId }: { slots: SlotRow[]; ownerId?: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const [confirmClear, setConfirmClear] = useState(false);

  const byDay = new Map<string, SlotRow[]>();
  for (const s of slots) {
    const key = chileDateKey(new Date(s.startsAt));
    byDay.set(key, [...(byDay.get(key) ?? []), s]);
  }
  const free = slots.filter((s) => !s.visit).length;

  const remove = (id: string) =>
    start(async () => {
      const res = await deleteSlotAction(id);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: `slot-${id}` });
      router.refresh();
    });

  if (slots.length === 0) {
    return (
      <p className="border-line text-muted rounded-2xl border border-dashed p-6 text-center text-sm">
        Aún no hay horarios publicados. Los clientes no verán calendario hasta que publiques alguno.
      </p>
    );
  }
  const clearFree = () =>
    start(async () => {
      const res = await clearFreeSlotsAction(ownerId);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: "slots-clear" });
      setConfirmClear(false);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Retirar horarios libres"
        pending={pending}
        confirmLabel="Sí, retirar"
        pendingLabel="Retirando..."
        onConfirm={clearFree}
      >
        <p>
          Se retirarán los {free} horarios libres desde hoy. Los que ya tienen una visita se
          mantienen. No se puede deshacer.
        </p>
      </ConfirmDialog>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-sm">
          {slots.length} horarios publicados · {free} libres · {slots.length - free} con visita
        </p>
        {free > 0 ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmClear(true)}
            className="border-line text-ink hover:bg-surface-2 inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium disabled:opacity-60"
          >
            <LuTrash2 aria-hidden="true" className="size-4" />
            Retirar horarios libres
          </button>
        ) : null}
      </div>
      <ul className="flex flex-col gap-3">
        {[...byDay.entries()].map(([key, list]) => (
          <li key={key} className="border-line shadow-card rounded-2xl border bg-white p-4">
            <p className="text-ink mb-2 text-sm font-semibold capitalize">
              {dayLabel(key, "long")}
            </p>
            <ul className="flex flex-wrap gap-2">
              {list.map((s) => {
                const label = `${chileTime(new Date(s.startsAt))} - ${chileTime(new Date(s.endsAt))}`;
                return s.visit ? (
                  <li
                    key={s.id}
                    className="bg-accent-soft text-ink inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-sm tabular-nums"
                    title={`${STATUS[s.visit.status] ?? s.visit.status}: ${s.visit.name}`}
                  >
                    {label}
                    <span className="text-muted text-xs">
                      {STATUS[s.visit.status] ?? s.visit.status}
                    </span>
                  </li>
                ) : (
                  <li
                    key={s.id}
                    className="border-line inline-flex min-h-9 items-center gap-1 rounded-full border bg-white pr-1 pl-3 text-sm tabular-nums"
                  >
                    {label}
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => remove(s.id)}
                      aria-label={`Quitar el horario de ${label} del ${dayLabel(key)}`}
                      className="text-muted hover:bg-surface-2 hover:text-ink grid size-7 place-items-center rounded-full transition-colors"
                    >
                      <LuX aria-hidden="true" className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
