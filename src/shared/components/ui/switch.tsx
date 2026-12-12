"use client";

import { motion } from "motion/react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Interruptor limpio para opciones de si o no. Accesible como `switch`; el recorrido de la perilla es
 * una transicion corta de resorte que se respeta tambien con "reducir movimiento" (solo cambia de lugar).
 */
export default function Switch({
  checked,
  onChange,
  label,
  description,
  id,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  id?: string;
}) {
  const { t } = useI18n();
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`group flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-[background-color,border-color,box-shadow] duration-200 ${
        checked
          ? "border-[#67B91F]/50 bg-[#67B91F]/[0.08]"
          : "border-line hover:border-brand-blue/30 bg-white"
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
          checked ? "justify-end bg-[#67B91F]" : "bg-line justify-start"
        }`}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 34 }}
          className="size-5 rounded-full bg-white shadow-[0_1px_3px_oklch(0.27_0.08_248.5/0.3)]"
        />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="text-ink text-sm font-medium">{label}</span>
        {description ? <span className="text-muted text-xs">{description}</span> : null}
      </span>
      {/* El estado ya lo anuncia aria-checked: el texto Sí/No es solo visual. */}
      <span aria-hidden="true" className="text-ink ml-auto text-xs font-semibold">
        {checked ? t("Sí") : t("No")}
      </span>
    </button>
  );
}
