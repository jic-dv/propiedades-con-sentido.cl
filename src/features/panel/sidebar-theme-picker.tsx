"use client";

import { useEffect, useRef, useState } from "react";
import { LuCheck, LuPalette } from "react-icons/lu";
import { SIDEBAR_THEMES, type SidebarThemeKey } from "./sidebar-theme";
import { useSidebarTheme } from "./use-sidebar-theme";

/** Paleta flotante para cambiar el color del menu lateral. Disponible para todo usuario del panel. */
export default function SidebarThemePicker({ initial }: { initial: SidebarThemeKey }) {
  const [theme, setTheme] = useSidebarTheme(initial);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2 print:hidden"
    >
      {open ? (
        <div
          role="radiogroup"
          aria-label="Color del menú lateral"
          className="border-line shadow-soft flex flex-col gap-3 rounded-2xl border bg-white p-4"
        >
          <p className="text-ink text-sm font-semibold">Color del menú</p>
          <div className="flex gap-2.5">
            {SIDEBAR_THEMES.map((t) => {
              const on = t.key === theme;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={t.key === "azul" ? `${t.label} (por defecto)` : t.label}
                  title={t.label}
                  onClick={() => setTheme(t.key)}
                  style={{ backgroundColor: t.bg, color: t.fg }}
                  className={`grid size-10 place-items-center rounded-full transition-transform hover:scale-110 ${
                    on ? "ring-ink ring-2 ring-offset-2" : ""
                  }`}
                >
                  {on ? <LuCheck aria-hidden="true" className="size-5" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <button
        type="button"
        aria-label="Cambiar color del menú"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="group border-line text-ink shadow-soft hover:bg-surface-2 relative grid size-12 place-items-center rounded-full border bg-white transition-colors"
      >
        <LuPalette aria-hidden="true" className="size-5" />
        {open ? null : (
          <span
            aria-hidden="true"
            className="bg-ink pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            Cambiar tema
          </span>
        )}
      </button>
    </div>
  );
}
