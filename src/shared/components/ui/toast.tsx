"use client";

import { AnimatePresence, motion } from "motion/react";
import { LuTriangleAlert, LuX } from "react-icons/lu";

export type ToastData = { key: string; title: string; items: string[] };

/**
 * Aviso flotante unico (no se apilan). Quien lo usa decide cuando mostrarlo; este componente solo lo dibuja,
 * lo anuncia a lectores de pantalla y muestra una barra con el tiempo que le queda.
 */
export default function Toast({
  toast,
  onClose,
  duration,
}: {
  toast: ToastData | null;
  onClose: () => void;
  duration: number;
}) {
  return (
    <div className="pointer-events-none fixed right-4 bottom-24 left-4 z-[1100] flex justify-center sm:left-auto sm:justify-end">
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.key}
            role="alert"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="shadow-soft border-danger/30 pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border bg-white"
          >
            <div className="flex items-start gap-3 p-4">
              <span className="bg-danger-soft text-danger grid size-9 shrink-0 place-items-center rounded-full">
                <LuTriangleAlert aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-ink text-sm font-semibold">{toast.title}</p>
                <ul className="text-muted mt-1 flex flex-col gap-0.5 text-xs">
                  {toast.items.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar aviso"
                className="text-muted hover:bg-surface-2 grid size-8 shrink-0 place-items-center rounded-full transition-colors"
              >
                <LuX aria-hidden="true" className="size-4" />
              </button>
            </div>
            <span
              aria-hidden="true"
              className="bg-danger absolute bottom-0 left-0 h-1 w-full origin-left motion-safe:animate-[toast-drain_var(--toast-ms)_linear_forwards]"
              style={{ ["--toast-ms" as string]: `${duration}ms` }}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
