"use client";

import Link from "next/link";
import { useState } from "react";
import { LuLink2, LuPencil, LuTrash2, LuTriangleAlert } from "react-icons/lu";
import SubmitButton from "@/features/auth/components/submit-button";
import ActionForm from "@/shared/components/ui/action-form";
import { ActionButton, ActionLink } from "@/shared/components/ui/action-icon";
import Modal from "@/shared/components/ui/modal";
import { deleteClientAction } from "./actions";

export type LinkedProperty = { id: string; title: string };

/** Acciones de un cliente en la tabla. Si esta vinculado a propiedades, no se puede eliminar hasta desvincularlo. */
export default function ClientRowActions({
  id,
  name,
  linked,
}: {
  id: string;
  name: string;
  linked: LinkedProperty[];
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const blocked = linked.length > 0;
  return (
    <div className="flex items-center gap-0.5">
      <ActionLink href={`/panel/clientes/${id}`} label="Ver y editar" icon={LuPencil} />
      <ActionButton label="Eliminar" icon={LuTrash2} tone="danger" onClick={() => setOpen(true)} />
      <Modal
        open={open}
        onClose={close}
        title={blocked ? "No se puede eliminar" : "Eliminar cliente"}
        icon={
          blocked ? (
            <LuLink2 aria-hidden="true" className="size-4" />
          ) : (
            <LuTriangleAlert aria-hidden="true" className="size-4" />
          )
        }
      >
        {blocked ? (
          <>
            <p className="text-sm">
              <strong>{name}</strong> está vinculado a{" "}
              {linked.length === 1 ? "esta propiedad" : "estas propiedades"}. Para eliminarlo,
              primero desvincúlalo editando{" "}
              {linked.length === 1 ? "la propiedad" : "cada propiedad"} (paso 1, campo Cliente).
            </p>
            <ul className="flex flex-col gap-2">
              {linked.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/panel/propiedades/${p.id}`}
                    className="bg-accent-soft text-accent hover:bg-accent flex min-h-11 items-center justify-between gap-3 rounded-xl px-4 text-sm font-medium transition-colors hover:text-white"
                  >
                    <span className="truncate">{p.title}</span>
                    <LuPencil aria-hidden="true" className="size-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={close}
                className="border-line text-ink hover:bg-surface-2 min-h-11 rounded-full border px-5 text-sm font-medium transition-colors"
              >
                Entendido
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm">
              Vas a eliminar a <strong>{name}</strong>. Dejará de mostrarse en el CRM.
            </p>
            <ActionForm action={deleteClientAction}>
              <input type="hidden" name="id" value={id} />
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={close}
                  className="border-line text-ink hover:bg-surface-2 min-h-11 rounded-full border px-5 text-sm font-medium transition-colors"
                >
                  Cancelar
                </button>
                <SubmitButton variant="danger" pendingLabel="Eliminando...">
                  Sí, eliminar
                </SubmitButton>
              </div>
            </ActionForm>
          </>
        )}
      </Modal>
    </div>
  );
}
