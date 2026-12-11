"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuCheckCheck,
  LuEllipsisVertical,
  LuMail,
  LuMailOpen,
  LuTrash2,
  LuUserRound,
} from "react-icons/lu";
import { setMessageReadAction, updateClientStatusAction } from "@/features/clients/actions";
import {
  CLIENT_STATUS_LABEL,
  clientStatuses,
  type ClientStatus,
} from "@/features/clients/constants";
import CopyButton from "@/shared/components/ui/copy-button";
import Listbox from "@/shared/components/ui/listbox";
import { useToast } from "@/shared/components/ui/toaster";
import { DeleteMessageDialog } from "./delete-message";
import { formatPhoneDisplay, phoneDigits } from "@/shared/lib/phone";

const BTN =
  "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[filter,background-color] sm:flex-none";

/** Menu de tres puntos de la tarjeta: ver al cliente y marcar el mensaje como leido o no leido. */
export function MessageMenu({ id, read, name }: { id: string; read: boolean; name: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggleRead() {
    setOpen(false);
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

  const item =
    "flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors hover:bg-surface-2";

  return (
    <div ref={root} className="relative" aria-busy={pending}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Más opciones del mensaje de ${name}`}
        className="text-muted hover:bg-surface-2 hover:text-ink grid size-9 place-items-center rounded-full transition-colors"
      >
        <LuEllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {open ? (
        <div
          role="menu"
          className="border-line shadow-soft absolute top-full right-0 z-30 mt-1 w-52 rounded-2xl border bg-white p-1.5"
        >
          <Link role="menuitem" href={`/panel/clientes/${id}`} className={item}>
            <LuUserRound aria-hidden="true" className="text-muted size-4" />
            Ver cliente
          </Link>
          <button type="button" role="menuitem" onClick={toggleRead} className={item}>
            {read ? (
              <LuMailOpen aria-hidden="true" className="text-muted size-4" />
            ) : (
              <LuCheckCheck aria-hidden="true" className="text-muted size-4" />
            )}
            {read ? "Marcar como no leído" : "Marcar como leído"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setConfirming(true);
            }}
            className={`${item} text-danger`}
          >
            <LuTrash2 aria-hidden="true" className="size-4" />
            Eliminar mensaje
          </button>
        </div>
      ) : null}
      <DeleteMessageDialog
        id={id}
        kind="mensaje"
        name={name}
        open={confirming}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}

/** Correo y telefono del cliente, pequenos y bajo su nombre, cada uno con su boton de copiar. */
export function MessageContact({ email, phone }: { email: string | null; phone: string | null }) {
  return (
    <ul className="text-muted flex flex-col gap-0.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
      <li className="flex items-center gap-0.5">
        <span className="sr-only">Correo:</span>
        {email ? (
          <>
            <LuMail aria-hidden="true" className="size-3.5" />
            <span className="ml-1 break-all">{email}</span>
            <CopyButton value={email} label="Correo" small />
          </>
        ) : (
          <span>Sin correo</span>
        )}
      </li>
      <li className="flex items-center gap-0.5">
        <span className="sr-only">Teléfono:</span>
        {phone ? (
          <>
            <FaWhatsapp aria-hidden="true" className="size-3.5" />
            <span className="ml-1 whitespace-nowrap">{formatPhoneDisplay(phone)}</span>
            <CopyButton value={formatPhoneDisplay(phone)} label="Teléfono" small />
          </>
        ) : (
          <span>Sin teléfono</span>
        )}
      </li>
    </ul>
  );
}

/** Acciones de respuesta: WhatsApp, correo y estado del mensaje. */
export default function MessageActions({
  id,
  firstName,
  email,
  phone,
  status,
  propertyTitle,
}: {
  id: string;
  firstName: string;
  email: string | null;
  phone: string | null;
  status: ClientStatus;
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

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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
          className={`${BTN} bg-brand-blue hover:bg-accent text-white`}
        >
          <LuMail aria-hidden="true" className="size-4" />
          Responder por correo
        </a>
      ) : null}
      <div className="sm:ml-auto" aria-busy={pending}>
        <Listbox
          label="Estado"
          value={status}
          onChange={change}
          align="right"
          variant="compact"
          direction="up"
          options={clientStatuses.map((s) => ({ value: s, label: CLIENT_STATUS_LABEL[s] }))}
          className="w-full sm:w-auto"
        />
      </div>
    </div>
  );
}
