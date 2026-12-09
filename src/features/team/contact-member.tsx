"use client";

import { useCallback, useState } from "react";
import { LuSend } from "react-icons/lu";
import ContactForm from "@/features/contact/contact-form";
import { useI18n } from "@/lib/i18n/client";
import Modal from "@/shared/components/ui/modal";

/** Abre el formulario de la plataforma para escribirle a una persona del equipo; no se muestra su telefono. */
export default function ContactMember({ id, name }: { id: string; name: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="bg-brand-blue hover:bg-accent inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white transition-colors"
      >
        <LuSend aria-hidden="true" className="size-4" />
        {t("Escribirle")}
        <span className="sr-only"> {t("a {name}", { name })}</span>
      </button>
      <Modal open={open} onClose={close} title={t("Escríbele a {name}", { name })} size="lg">
        <ContactForm executiveId={id} />
      </Modal>
    </>
  );
}
