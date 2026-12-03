"use client";

import { useCallback, useState } from "react";
import { LuSend } from "react-icons/lu";
import Modal from "@/shared/components/ui/modal";
import ContactForm from "./contact-form";

/** Boton que abre el formulario de consulta de una propiedad en un dialogo; la solicitud llega al ejecutivo en su bandeja. */
export default function ContactDialog({
  propertyId,
  broker,
}: {
  propertyId: string;
  broker: string | null;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="border-line text-ink hover:border-brand-blue/40 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border bg-white px-5 text-sm font-semibold transition-colors"
      >
        <LuSend aria-hidden="true" className="icon-hover size-4" />
        Contactar ejecutivo/a
      </button>
      <Modal open={open} onClose={close} title="Consulta por esta propiedad" size="lg">
        {broker ? (
          <p className="text-muted mb-4 text-sm">
            Tu solicitud le llegará a {broker}, quien se pondrá en contacto contigo.
          </p>
        ) : null}
        <ContactForm propertyId={propertyId} />
      </Modal>
    </>
  );
}
