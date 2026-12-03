"use client";

import { useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";
import { useToast } from "./toaster";

/** Copia un texto al portapapeles y lo confirma con un toast. */
export default function CopyButton({
  value,
  label,
  small = false,
}: {
  value: string;
  label: string;
  /** Version reducida para textos pequenos. */
  small?: boolean;
}) {
  const { notify } = useToast();
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      window.setTimeout(() => setDone(false), 1600);
      notify({ tone: "success", message: `${label} copiado: ${value}`, key: `copy-${value}` });
    } catch {
      notify({ tone: "error", message: "No se pudo copiar. Selecciónalo y cópialo a mano." });
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copiar ${label.toLowerCase()}`}
      title={`Copiar ${label.toLowerCase()}`}
      className={`text-accent hover:bg-accent grid shrink-0 ${small ? "size-6" : "size-8"} place-items-center rounded-full transition-colors hover:text-white`}
    >
      {done ? (
        <LuCheck aria-hidden="true" className={small ? "size-3.5" : "size-4"} />
      ) : (
        <LuCopy aria-hidden="true" className={small ? "size-3.5" : "size-4"} />
      )}
    </button>
  );
}
