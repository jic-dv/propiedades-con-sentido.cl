"use client";

import { useState } from "react";
import { LuMessageSquareReply, LuTrash2, LuTriangleAlert } from "react-icons/lu";
import SubmitButton from "@/features/auth/components/submit-button";
import ActionForm from "@/shared/components/ui/action-form";
import { ActionButton, ActionLink } from "@/shared/components/ui/action-icon";
import Modal from "@/shared/components/ui/modal";
import { deleteTicketAction } from "./actions";

/** Acciones de una solicitud de soporte: responder (abre el ticket) y, para administracion, eliminar. */
export default function TicketRowActions({
  id,
  subject,
  canDelete,
}: {
  id: string;
  subject: string;
  canDelete: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="flex items-center gap-0.5">
      <ActionLink href={`/panel/soporte/${id}`} label="Responder" icon={LuMessageSquareReply} />
      {canDelete ? (
        <>
          <ActionButton
            label="Eliminar"
            icon={LuTrash2}
            tone="danger"
            onClick={() => setOpen(true)}
          />
          <Modal
            open={open}
            onClose={close}
            title="Eliminar solicitud"
            icon={<LuTriangleAlert aria-hidden="true" className="size-4" />}
          >
            <p className="text-sm">
              Vas a eliminar <strong>{subject}</strong> con todos sus mensajes. No se puede
              deshacer.
            </p>
            <ActionForm action={deleteTicketAction}>
              <input type="hidden" name="ticketId" value={id} />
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
          </Modal>
        </>
      ) : null}
    </div>
  );
}
