"use client";

import { useEffect } from "react";
import { LuPrinter } from "react-icons/lu";

/** Abre el dialogo de impresion (ahi se elige "Guardar como PDF"). Con `auto` lo abre al cargar la ficha. */
export default function PrintButton({ auto }: { auto?: boolean }) {
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, [auto]);
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-medium text-white shadow-md transition-[filter] hover:brightness-125 print:hidden"
    >
      <LuPrinter aria-hidden="true" className="size-4" />
      Descargar PDF
    </button>
  );
}
