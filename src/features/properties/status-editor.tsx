"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { LuCheck, LuChevronDown } from "react-icons/lu";
import Badge from "@/shared/components/ui/badge";
import Modal from "@/shared/components/ui/modal";
import { useToast } from "@/shared/components/ui/toaster";
import { updatePropertyStatusAction } from "./actions";
import {
  STATUS_HELP,
  STATUS_LABEL,
  STATUS_TONE,
  propertyStatuses,
  type PropertyStatus,
} from "./constants";

/** Estado de la propiedad en la tabla: al tocarlo se abre una lista para cambiarlo sin entrar a editar. */
export default function StatusEditor({
  id,
  title,
  status,
  editable,
}: {
  id: string;
  title: string;
  status: PropertyStatus;
  editable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const { notify } = useToast();
  const close = useCallback(() => setOpen(false), []);

  if (!editable) return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;

  function choose(next: PropertyStatus) {
    if (next === status) return close();
    start(async () => {
      const res = await updatePropertyStatusAction({ id, status: next });
      notify({
        tone: res.ok ? "success" : "error",
        message: res.message,
        key: `status-${id}-${next}`,
      });
      if (res.ok) {
        close();
        router.refresh();
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Cambiar estado de ${title}. Actual: ${STATUS_LABEL[status]}`}
        className="hover:bg-surface-2 inline-flex items-center gap-1 rounded-full py-0.5 pr-1.5 transition-colors"
      >
        <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
        <LuChevronDown aria-hidden="true" className="text-muted size-3.5" />
      </button>
      <Modal open={open} onClose={close} title="Estado de la propiedad">
        <p className="text-muted mb-3 text-sm">{title}</p>
        <ul className="flex flex-col gap-2" aria-busy={pending}>
          {propertyStatuses.map((s) => (
            <li key={s}>
              <button
                type="button"
                disabled={pending}
                onClick={() => choose(s)}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left transition-colors disabled:opacity-60 ${
                  s === status
                    ? "border-accent bg-accent-soft"
                    : "border-line hover:bg-surface-2 bg-white"
                }`}
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{STATUS_LABEL[s]}</span>
                  <span className="text-muted text-xs">{STATUS_HELP[s]}</span>
                </span>
                {s === status ? (
                  <LuCheck aria-hidden="true" className="text-accent mt-0.5 size-4 shrink-0" />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
