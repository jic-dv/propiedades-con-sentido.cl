"use client";

import type { ReactNode } from "react";
import { LuTriangleAlert } from "react-icons/lu";
import Button from "./button";
import Modal from "./modal";

/**
 * Dialogo de confirmacion para acciones que no se pueden deshacer. Sustituye a window.confirm: se cierra con
 * Escape o al tocar el fondo, y el boton principal queda deshabilitado mientras la accion corre.
 */
export default function ConfirmDialog({
  open,
  onClose,
  title,
  children,
  confirmLabel = "Eliminar",
  pendingLabel = "Eliminando...",
  pending = false,
  tone = "danger",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  pending?: boolean;
  /** "danger" para eliminar; "primary" para acciones que se confirman pero no destruyen datos. */
  tone?: "danger" | "primary";
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      icon={
        tone === "danger" ? <LuTriangleAlert aria-hidden="true" className="size-4" /> : undefined
      }
    >
      <div className="text-ink text-sm leading-relaxed">{children}</div>
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant={tone} disabled={pending} onClick={onConfirm}>
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
