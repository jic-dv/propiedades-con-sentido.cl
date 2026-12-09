"use client";

import { useState } from "react";
import {
  LuCamera,
  LuClipboardCheck,
  LuFileDown,
  LuHistory,
  LuMail,
  LuPencil,
  LuPhone,
  LuTrash2,
  LuTriangleAlert,
  LuUserRound,
} from "react-icons/lu";
import SubmitButton from "@/features/auth/components/submit-button";
import ActionForm from "@/shared/components/ui/action-form";
import ActionMenu from "@/shared/components/ui/action-menu";
import Modal from "@/shared/components/ui/modal";
import { deletePropertyAction } from "./actions";

export type OwnerInfo = { name: string; email: string | null; phone: string | null };

/** Acciones de una propiedad en un solo menú: actualizar, fotos, ficha, órdenes de visita, ejecutivo dueño y eliminar. */
export default function PropertyRowActions({
  id,
  title,
  owner,
}: {
  id: string;
  title: string;
  owner: OwnerInfo | null;
}) {
  const [dialog, setDialog] = useState<"owner" | "delete" | null>(null);
  const close = () => setDialog(null);
  return (
    <div className="flex items-center">
      <ActionMenu
        items={[
          { label: "Actualizar", icon: LuPencil, href: `/panel/propiedades/${id}` },
          { label: "Subir fotos", icon: LuCamera, href: `/panel/propiedades/${id}?tab=fotos` },
          {
            label: "Descargar ficha",
            icon: LuFileDown,
            href: `/panel/propiedades/${id}/ficha?imprimir=1`,
            target: "_blank",
          },
          {
            label: "Generar orden de visita",
            icon: LuClipboardCheck,
            href: `/panel/propiedades/${id}/orden-visita`,
          },
          {
            label: "Historial de órdenes de visita",
            icon: LuHistory,
            href: `/panel/propiedades/${id}/ordenes-visita`,
          },
          {
            label: "Detalles del ejecutivo",
            icon: LuUserRound,
            onSelect: () => setDialog("owner"),
          },
          {
            label: "Eliminar",
            icon: LuTrash2,
            tone: "danger",
            onSelect: () => setDialog("delete"),
          },
        ]}
      />

      <Modal
        open={dialog === "owner"}
        onClose={close}
        title="Ejecutivo dueño"
        icon={<LuUserRound aria-hidden="true" className="size-4" />}
      >
        {owner ? (
          <>
            <p className="font-display text-ink text-xl">{owner.name}</p>
            <ul className="flex flex-col gap-2 text-sm">
              {owner.email ? (
                <li>
                  <a
                    href={`mailto:${owner.email}`}
                    className="hover:bg-surface-2 flex min-h-11 items-center gap-3 rounded-xl px-2 transition-colors"
                  >
                    <LuMail aria-hidden="true" className="text-brand-blue-text size-4" />
                    {owner.email}
                  </a>
                </li>
              ) : null}
              {owner.phone ? (
                <li>
                  <a
                    href={`tel:${owner.phone.replace(/[^\d+]/g, "")}`}
                    className="hover:bg-surface-2 flex min-h-11 items-center gap-3 rounded-xl px-2 transition-colors"
                  >
                    <LuPhone aria-hidden="true" className="text-brand-blue-text size-4" />
                    {owner.phone}
                  </a>
                </li>
              ) : null}
              {!owner.email && !owner.phone ? (
                <li className="text-muted">Sin datos de contacto registrados.</li>
              ) : null}
            </ul>
          </>
        ) : (
          <p className="text-muted text-sm">No hay datos del ejecutivo disponibles.</p>
        )}
      </Modal>

      <Modal
        open={dialog === "delete"}
        onClose={close}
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
    </div>
  );
}
