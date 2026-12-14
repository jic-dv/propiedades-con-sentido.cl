"use client";

import { useState } from "react";
import { LuTrash2, LuTriangleAlert } from "react-icons/lu";
import SubmitButton from "@/features/auth/components/submit-button";
import ActionForm from "@/shared/components/ui/action-form";
import Button from "@/shared/components/ui/button";
import Modal from "@/shared/components/ui/modal";
import { deletePropertyAction } from "./actions";

/** Eliminar desde la ficha: siempre pide confirmacion. */
export default function DeleteProperty({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          <LuTrash2 aria-hidden="true" className="size-4" />
          Eliminar propiedad
        </Button>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Eliminar propiedad"
        icon={<LuTriangleAlert aria-hidden="true" className="size-4" />}
      >
        <p className="text-sm">
          Vas a eliminar <strong>{title}</strong>. Deja de mostrarse en la web y se archiva; puede
          recuperarse desde la base de datos.
        </p>
        <ActionForm action={deletePropertyAction}>
          <input type="hidden" name="id" value={id} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <SubmitButton variant="danger" pendingLabel="Eliminando...">
              Sí, eliminar
            </SubmitButton>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
