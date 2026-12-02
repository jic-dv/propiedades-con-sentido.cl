"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LuRefreshCw } from "react-icons/lu";

/** Vuelve a pedir las solicitudes al servidor sin recargar la pagina. */
export default function RefreshRequests() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() => start(() => router.refresh())}
        className="border-line hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full border bg-white px-5 text-sm font-medium transition-colors disabled:opacity-70"
      >
        <LuRefreshCw aria-hidden="true" className={`size-4 ${pending ? "animate-spin" : ""}`} />
        {pending ? "Actualizando..." : "Actualizar"}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {pending ? "Actualizando solicitudes" : ""}
      </span>
    </>
  );
}
