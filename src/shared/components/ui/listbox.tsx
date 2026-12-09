"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { IconType } from "react-icons";
import { LuCheck, LuChevronDown } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";

export type ListboxOption = {
  value: string;
  label: string;
  /** Texto corto para el boton cuando la opcion esta elegida (por defecto, `label`). */
  short?: string;
  count?: number;
  /** Encabezado bajo el que se agrupa; las opciones del mismo grupo deben ir juntas. */
  group?: string;
};

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ListboxOption[];
  icon?: IconType;
  /** Ancho y demas clases del contenedor. */
  className?: string;
  /** Hacia donde se abre la lista respecto del boton. */
  align?: "left" | "right";
  /** "field": estilo de campo de formulario (la etiqueta va fuera). */
  variant?: "pill" | "field" | "compact";
  /** Hacia donde se abre la lista: abajo (por defecto) o arriba, util al pie de una pagina o tabla. */
  direction?: "down" | "up";
  /** Con `name` se envia el valor en un campo oculto, como un select nativo. */
  name?: string;
  id?: string;
  invalid?: boolean;
  /** Texto cuando el valor no coincide con ninguna opcion (variant "field"). */
  placeholder?: string;
};

/**
 * Selector unico de la web: boton con etiqueta y valor, lista suave con bordes limpios y sombra tenue.
 * Teclado: flechas, Inicio, Fin, Enter/Espacio para elegir, Escape para cerrar.
 */
export default function Listbox({
  label,
  value,
  onChange,
  options,
  icon: Icon,
  className = "",
  align = "left",
  variant = "pill",
  direction = "down",
  name,
  id,
  invalid,
  placeholder,
}: Props) {
  const { t } = useI18n();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const found = options.findIndex((o) => o.value === value);
  const selectedIndex = Math.max(0, found);
  const selected = found >= 0 ? options[found] : undefined;
  const field = variant === "field";
  const compact = variant === "compact";
  const up = direction === "up";

  // Al abrir, el foco pasa a la lista para poder navegarla con el teclado.
  useEffect(() => {
    if (open) listRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Clic fuera cierra.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // La opcion activa siempre queda a la vista dentro de la lista.
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    const list = listRef.current;
    if (!el || !list) return;
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop - 6;
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight + 6;
  }, [open, active]);

  function openList() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(i: number) {
    const option = options[i];
    if (option) onChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onListKey(e: KeyboardEvent<HTMLUListElement>) {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${uid}-list` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openList();
          }
        }}
        className={`group/sel flex w-full items-center gap-2.5 border bg-white text-left transition-[border-color,box-shadow] duration-200 ${
          field
            ? "min-h-11 rounded-xl px-3.5 shadow-[0_1px_2px_oklch(0.27_0.08_248.5/0.05)]"
            : compact
              ? "min-h-10 rounded-full px-4"
              : "min-h-12 rounded-full py-1 pr-3.5 pl-1.5"
        } ${
          invalid
            ? "border-danger"
            : open
              ? field
                ? "border-brand-blue/60 shadow-[0_0_0_4px_oklch(0.6_0.15_250/0.14)]"
                : "border-accent"
              : "border-line hover:border-brand-blue/40"
        }`}
      >
        {Icon ? (
          <span className="bg-accent-soft text-accent flex size-9 shrink-0 items-center justify-center rounded-full">
            <Icon aria-hidden="true" className="icon-hover size-4" />
          </span>
        ) : null}
        {field ? (
          <span
            className={`min-w-0 flex-1 truncate text-base ${selected ? "text-ink" : "text-muted"}`}
          >
            {selected ? (selected.short ?? selected.label) : (placeholder ?? t("Selecciona"))}
          </span>
        ) : compact ? (
          <span className="flex min-w-0 flex-1 items-baseline gap-2 text-sm whitespace-nowrap">
            <span className="text-muted">{label}</span>
            <span className="text-ink font-semibold">{selected?.short ?? selected?.label}</span>
          </span>
        ) : (
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="text-muted text-[0.7rem]">{label}</span>
            <span className="text-ink truncate text-sm font-semibold">
              {selected?.short ?? selected?.label}
            </span>
          </span>
        )}
        <LuChevronDown
          aria-hidden="true"
          className={`text-muted size-4 shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="popover"
            style={{
              transformOrigin: `${up ? "bottom" : "top"} ${align === "right" ? "right" : "left"}`,
            }}
            className={`border-line shadow-soft absolute z-40 ${up ? "bottom-full mb-2" : "mt-2"} w-max max-w-[min(22rem,calc(100vw-2rem))] min-w-full overflow-hidden rounded-[1.25rem] border bg-white p-1.5 ${
              align === "right" ? "right-0" : "left-0"
            }`}
            initial={{ opacity: 0, y: up ? 6 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: up ? 4 : -4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul
              ref={listRef}
              id={`${uid}-list`}
              role="listbox"
              aria-label={label}
              tabIndex={-1}
              aria-activedescendant={`${uid}-opt-${active}`}
              onKeyDown={onListKey}
              className="soft-scroll max-h-72 overflow-y-auto overscroll-contain outline-none"
            >
              {options.map((o, i) => {
                const heading = o.group && o.group !== options[i - 1]?.group ? o.group : null;
                const isSelected = i === selectedIndex;
                return (
                  <li key={`${o.group ?? ""}-${o.value}`} role="presentation">
                    {heading ? (
                      <p className="text-muted px-3 pt-3 pb-1 text-[0.7rem] font-semibold tracking-wider uppercase">
                        {heading}
                      </p>
                    ) : null}
                    <div
                      id={`${uid}-opt-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={isSelected}
                      onPointerEnter={() => setActive(i)}
                      onClick={() => choose(i)}
                      className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                        isSelected ? "bg-accent-soft text-ink font-semibold" : "text-ink"
                      } ${i === active && !isSelected ? "bg-surface" : ""}`}
                    >
                      <span className="flex-1">{o.label}</span>
                      {o.count !== undefined ? (
                        <span className="text-muted text-xs font-normal tabular-nums">
                          {o.count}
                        </span>
                      ) : null}
                      {isSelected ? (
                        <LuCheck aria-hidden="true" className="text-accent size-4 shrink-0" />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
