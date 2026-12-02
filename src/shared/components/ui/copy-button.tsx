"use client";

import { useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";
import { useToast } from "./toaster";

/** Copia un texto al portapapeles y lo confirma con un toast. */
export default function CopyButton({ value, label }: { value: string; label: string }) {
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
      className="text-accent hover:bg-accent grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:text-white"
    >
      {done ? (
        <LuCheck aria-hidden="true" className="size-4" />
      ) : (
        <LuCopy aria-hidden="true" className="size-4" />
      )}
    </button>
  );
}
