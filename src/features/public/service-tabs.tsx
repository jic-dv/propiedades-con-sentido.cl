"use client";

import { motion } from "motion/react";
import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { LuClipboardCheck, LuTrendingUp } from "react-icons/lu";
import { Reveal } from "./motion/reveal";
import {
  getServerServiceTab,
  getServiceTab,
  setServiceTab,
  subscribeServiceTab,
  type ServiceTab,
} from "./service-tab-store";

const ICON = { administracion: LuClipboardCheck, inversiones: LuTrendingUp } as const;

export type ServiceTabItem = { id: ServiceTab; label: string; panel: ReactNode };

/**
 * Pestanas de Administracion de arriendos / Asesoria para inversionistas. Ambos paneles quedan en el
 * HTML (el inactivo oculto) para que se lean en buscadores; el activo aparece con una animacion.
 */
export default function ServiceTabs({ tabs }: { tabs: ServiceTabItem[] }) {
  const stored = useSyncExternalStore(subscribeServiceTab, getServiceTab, getServerServiceTab);
  const active = tabs.some((t) => t.id === stored) ? stored : tabs[0]!.id;
  // La primera pintura no se anima (la aparicion al hacer scroll ya lo hace); los cambios si.
  const [changed, setChanged] = useState(false);
  const base = useId();

  const select = (id: ServiceTab) => {
    setChanged(true);
    setServiceTab(id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight"
        ? (index + 1) % tabs.length
        : e.key === "ArrowLeft"
          ? (index - 1 + tabs.length) % tabs.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    select(tabs[next]!.id);
    document.getElementById(`${base}-tab-${tabs[next]!.id}`)?.focus();
  };

  return (
    <div className="flex flex-col gap-8">
      <Reveal className="flex justify-center">
        <div
          role="tablist"
          aria-label="Servicios especializados"
          className="border-line shadow-card flex w-full max-w-xl gap-1 rounded-full border bg-white p-1.5 sm:w-auto"
        >
          {tabs.map((t, i) => {
            const selected = t.id === active;
            const Icon = ICON[t.id];
            return (
              <button
                key={t.id}
                id={`${base}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${base}-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(t.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`relative flex min-h-12 flex-1 items-center justify-center rounded-full px-3 text-xs leading-tight font-medium transition-colors sm:flex-none sm:px-7 sm:text-sm ${
                  selected ? "text-white" : "text-ink hover:text-brand-blue-text"
                }`}
              >
                {selected ? (
                  <motion.span
                    layoutId={`${base}-pill`}
                    aria-hidden="true"
                    className="bg-brand-blue-text absolute inset-0 rounded-full shadow-md"
                    transition={{ type: "spring", bounce: 0.18, duration: 0.55 }}
                  />
                ) : null}
                <span className="relative z-10 flex items-center gap-1.5 text-left sm:gap-2.5">
                  <Icon aria-hidden="true" className="size-4 shrink-0 sm:size-4.5" />
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {tabs.map((t) =>
        t.id === active ? (
          <motion.div
            key={t.id}
            id={`${base}-panel-${t.id}`}
            role="tabpanel"
            aria-labelledby={`${base}-tab-${t.id}`}
            initial={changed ? { opacity: 0, y: 22, scale: 0.985 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {t.panel}
          </motion.div>
        ) : (
          <div
            key={t.id}
            id={`${base}-panel-${t.id}`}
            role="tabpanel"
            aria-labelledby={`${base}-tab-${t.id}`}
            hidden
          >
            {t.panel}
          </div>
        ),
      )}
    </div>
  );
}
