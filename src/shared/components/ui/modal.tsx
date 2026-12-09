"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Dialogo modal: cierra con Escape o al tocar el fondo, devuelve el foco y bloquea el scroll de la pagina. */
export default function Modal({
  open,
  onClose,
  title,
  icon,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: ReactNode;
  /** Ancho maximo del dialogo: "md" (28rem) o "lg" (36rem). */
  size?: "md" | "lg";
  children: ReactNode;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[1000] grid items-end justify-items-center sm:place-items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            aria-label={t("Cerrar")}
            tabIndex={-1}
            onClick={onClose}
            className="bg-accent/55 absolute inset-0 cursor-default backdrop-blur-sm"
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE }}
            className={`shadow-soft relative flex max-h-[92dvh] w-full ${size === "lg" ? "sm:max-w-xl" : "sm:max-w-md"} flex-col overflow-hidden rounded-t-3xl bg-white outline-none sm:max-h-[90dvh] sm:rounded-3xl`}
          >
            <header className="from-accent to-brand-blue flex items-center gap-3 bg-gradient-to-r px-4 py-3 text-white sm:px-5 sm:py-4">
              {icon ? (
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15">
                  {icon}
                </span>
              ) : null}
              <h2
                id={titleId}
                className="font-display min-w-0 flex-1 text-base leading-tight sm:text-lg"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("Cerrar")}
                className="grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/15"
              >
                <LuX aria-hidden="true" className="size-4" />
              </button>
            </header>
            {/* Sin relleno inferior en el area con scroll: asi la barra de acciones (data-sticky) queda pegada al borde
                del dialogo y el contenido no se asoma por debajo. El relleno va en el contenedor interior. */}
            <div className="overflow-y-auto overscroll-contain px-4 pt-4 sm:px-5 sm:pt-5">
              <div className="flex flex-col gap-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5 [&_[data-sticky]]:-mx-4 [&_[data-sticky]]:-mb-[max(1rem,env(safe-area-inset-bottom))] [&_[data-sticky]]:px-4 [&_[data-sticky]]:pb-[max(1rem,env(safe-area-inset-bottom))] sm:[&_[data-sticky]]:-mx-5 sm:[&_[data-sticky]]:-mb-5 sm:[&_[data-sticky]]:px-5 sm:[&_[data-sticky]]:pb-4">
                {children}
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
