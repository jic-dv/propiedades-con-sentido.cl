"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LuCircleCheck, LuCircleX, LuShare2 } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";

type Toast = { id: number; ok: boolean; text: string };

/** Copia el enlace de la propiedad al portapapeles y lo confirma con un aviso breve. */
export default function ShareButton() {
  const { t } = useI18n();
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function show(ok: boolean, text: string) {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), ok, text });
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }

  async function copy() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      show(true, t("Enlace de la propiedad copiado al portapapeles"));
    } catch {
      show(false, t("No se pudo copiar el enlace. Cópialo desde la barra de direcciones."));
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        title={t("Compartir")}
        className="border-line text-ink hover:border-brand-blue/40 shadow-card inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full border bg-white text-sm font-medium transition-colors sm:w-auto sm:px-5"
      >
        <LuShare2 aria-hidden="true" className="icon-hover size-4" />
        <span className="sr-only sm:not-sr-only">{t("Compartir")}</span>
      </button>

      {/* Región viva siempre presente: los lectores de pantalla anuncian el aviso cuando aparece. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4"
      >
        <AnimatePresence>
          {toast ? (
            <motion.p
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="bg-accent shadow-soft pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl py-3 pr-5 pl-3.5 text-sm font-medium text-white"
            >
              {toast.ok ? (
                <LuCircleCheck aria-hidden="true" className="size-5 shrink-0 text-emerald-300" />
              ) : (
                <LuCircleX aria-hidden="true" className="size-5 shrink-0 text-rose-300" />
              )}
              {toast.text}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
