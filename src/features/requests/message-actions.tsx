"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { LuCheckCheck, LuMail, LuMailOpen, LuUserRound } from "react-icons/lu";
import { setMessageReadAction, updateClientStatusAction } from "@/features/clients/actions";
import {
  CLIENT_STATUS_LABEL,
  clientStatuses,
  type ClientStatus,
} from "@/features/clients/constants";
import CopyButton from "@/shared/components/ui/copy-button";
import Listbox from "@/shared/components/ui/listbox";
import { useToast } from "@/shared/components/ui/toaster";
import { formatPhoneDisplay, phoneDigits } from "@/shared/lib/phone";

const BTN =
  "inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[filter,background-color]";

/** Contacto y acciones de un mensaje: copiar correo y telefono, responder por WhatsApp o correo y cambiar el estado. */
export default function MessageActions({
  id,
  firstName,
  email,
  phone,
  status,
  read,
  propertyTitle,
}: {
  id: string;
  firstName: string;
  email: string | null;
  phone: string | null;
  status: ClientStatus;
  /** Si el mensaje ya se leyo. */
  read: boolean;
  propertyTitle: string | null;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const digits = phoneDigits(phone);
  const about = propertyTitle ? ` por "${propertyTitle}"` : "";
  const greeting = `Hola ${firstName}, te escribo de Propiedades con Sentido por tu consulta${about}.`;

  function change(next: string) {
    if (next === status) return;
    start(async () => {
      const res = await updateClientStatusAction({ id, status: next });
      notify({
        tone: res.ok ? "success" : "error",
        message: res.message,
        key: `msg-status-${id}-${next}`,
      });
      router.refresh();
    });
  }

  function toggleRead() {
    start(async () => {
      const res = await setMessageReadAction({ id, read: !read });
      notify({
        tone: res.ok ? "success" : "error",
        message: res.message,
        key: `msg-read-${id}-${read}`,
      });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <li className="flex items-center gap-1">
          <span className="sr-only">Correo:</span>
          {email ? (
            <>
              <LuMail aria-hidden="true" className="text-muted size-4" />
              <span className="break-all">{email}</span>
              <CopyButton value={email} label="Correo" />
            </>
          ) : (
            <span className="text-muted">Sin correo</span>
          )}
        </li>
        <li className="flex items-center gap-1">
          <span className="sr-only">Teléfono:</span>
          {phone ? (
            <>
              <FaWhatsapp aria-hidden="true" className="text-muted size-4" />
              <span className="whitespace-nowrap">{formatPhoneDisplay(phone)}</span>
              <CopyButton value={formatPhoneDisplay(phone)} label="Teléfono" />
            </>
          ) : (
            <span className="text-muted">Sin teléfono</span>
          )}
        </li>
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        {digits ? (
          <a
            href={`https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BTN} text-white hover:brightness-110`}
            style={{ backgroundColor: "oklch(0.52 0.14 150)" }}
          >
            <FaWhatsapp aria-hidden="true" className="size-4" />
            Responder por WhatsApp
          </a>
        ) : null}
        {email ? (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(`Tu consulta${about}`)}&body=${encodeURIComponent(`${greeting}\n\n`)}`}
            className={`${BTN} bg-accent text-white hover:brightness-110`}
          >
            <LuMail aria-hidden="true" className="size-4" />
            Responder por correo
          </a>
        ) : null}
        <button
          type="button"
          onClick={toggleRead}
          disabled={pending}
          className={`${BTN} border-line hover:bg-surface-2 border disabled:opacity-60`}
        >
          {read ? (
            <LuMailOpen aria-hidden="true" className="size-4" />
          ) : (
            <LuCheckCheck aria-hidden="true" className="size-4" />
          )}
          {read ? "Marcar como no leído" : "Marcar como leído"}
        </button>
        <Link
          href={`/panel/clientes/${id}`}
          className={`${BTN} border-line hover:bg-surface-2 border`}
        >
          <LuUserRound aria-hidden="true" className="size-4" />
          Ver cliente
        </Link>
        <div className="ml-auto" aria-busy={pending}>
          <Listbox
            label="Estado"
            value={status}
            onChange={change}
            align="right"
            variant="compact"
            direction="up"
            options={clientStatuses.map((s) => ({ value: s, label: CLIENT_STATUS_LABEL[s] }))}
            className="w-auto"
          />
        </div>
      </div>
    </div>
  );
}
