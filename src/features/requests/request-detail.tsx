"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { LuEye, LuMail, LuMessageCircle, LuPhone } from "react-icons/lu";
import Modal from "@/shared/components/ui/modal";
import { formatPhoneDisplay, phoneDigits } from "@/shared/lib/phone";

export type RequestDetailData = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  /** Fecha y hora ya formateadas. */
  when: string;
  status: string;
  property: { id: string; title: string } | null;
  broker: string | null;
};

const link =
  "border-line hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors";

/** Boton que abre el detalle completo de una solicitud: quien escribio, a que propiedad, con que corredor y cuando. */
export default function RequestDetail({ detail: d }: { detail: RequestDetailData }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const digits = phoneDigits(d.phone);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ver detalle de ${d.name}`}
        className="text-accent hover:bg-accent grid size-9 place-items-center rounded-full transition-colors hover:text-white"
      >
        <LuEye aria-hidden="true" className="size-[1.05rem]" />
      </button>
      <Modal open={open} onClose={close} title="Detalle de la solicitud">
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-muted">Solicitante</dt>
            <dd className="font-medium">{d.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Fecha y hora</dt>
            <dd className="font-medium capitalize">{d.when}</dd>
          </div>
          <div>
            <dt className="text-muted">Estado</dt>
            <dd className="font-medium">{d.status}</dd>
          </div>
          {d.property ? (
            <div>
              <dt className="text-muted">Propiedad</dt>
              <dd>
                <Link
                  href={`/panel/propiedades/${d.property.id}`}
                  className="font-medium underline"
                >
                  {d.property.title}
                </Link>
              </dd>
            </div>
          ) : null}
          {d.broker ? (
            <div>
              <dt className="text-muted">Corredor</dt>
              <dd className="font-medium">{d.broker}</dd>
            </div>
          ) : null}
          {d.phone ? (
            <div>
              <dt className="text-muted">Teléfono</dt>
              <dd className="font-medium">{formatPhoneDisplay(d.phone)}</dd>
            </div>
          ) : null}
          {d.email ? (
            <div>
              <dt className="text-muted">Correo</dt>
              <dd className="font-medium break-all">{d.email}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted">Mensaje</dt>
            <dd className="whitespace-pre-line">{d.message || "Sin mensaje."}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {digits ? (
            <>
              <a href={`tel:+${digits}`} className={link}>
                <LuPhone aria-hidden="true" className="size-4" />
                Llamar
              </a>
              <a
                href={`https://wa.me/${digits}`}
                target="_blank"
                rel="noopener noreferrer"
                className={link}
              >
                <LuMessageCircle aria-hidden="true" className="size-4" />
                WhatsApp
              </a>
            </>
          ) : null}
          {d.email ? (
            <a href={`mailto:${d.email}`} className={link}>
              <LuMail aria-hidden="true" className="size-4" />
              Escribir
            </a>
          ) : null}
          <Link href={`/panel/clientes/${d.id}`} className={link}>
            Ver cliente
          </Link>
        </div>
      </Modal>
    </>
  );
}
