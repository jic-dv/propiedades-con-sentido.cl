"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { IconType } from "react-icons";
import { LuEllipsisVertical } from "react-icons/lu";

export type ActionMenuItem = {
  label: string;
  icon: IconType;
  /** Con `href` es un enlace; con `onSelect` un boton. */
  href?: string;
  target?: "_blank";
  onSelect?: () => void;
  tone?: "default" | "danger";
};

const MENU_W = 248;

/**
 * Menu de acciones de una fila o tarjeta: un solo boton de tres puntos (con el aviso "Acciones" al pasar el
 * mouse) que abre la lista de opciones. La lista se dibuja en un portal con posicion fija para no quedar
 * recortada por las tarjetas, que ocultan lo que se sale de ellas.
 */
export default function ActionMenu({
  items,
  label = "Acciones",
}: {
  items: ActionMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();

  function toggle() {
    if (open) return setOpen(false);
    const r = button.current?.getBoundingClientRect();
    if (!r) return;
    const height = items.length * 44 + 16;
    const below = r.bottom + 6 + height <= window.innerHeight;
    setPos({
      top: below ? r.bottom + 6 : Math.max(8, r.top - 6 - height),
      left: Math.min(Math.max(8, r.right - MENU_W), window.innerWidth - MENU_W - 8),
    });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const els = [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
      const i = els.indexOf(document.activeElement as HTMLElement);
      const next = e.key === "ArrowDown" ? (i + 1) % els.length : (i - 1 + els.length) % els.length;
      els[next]?.focus();
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const itemClass = (tone: ActionMenuItem["tone"]) =>
    `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
      tone === "danger"
        ? "text-danger hover:bg-danger/10 focus-visible:bg-danger/10"
        : "text-ink hover:bg-accent-soft focus-visible:bg-accent-soft"
    }`;

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
        className="group/act text-accent hover:bg-accent focus-visible:outline-accent relative grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <LuEllipsisVertical aria-hidden="true" className="size-5" />
        {open ? null : (
          <span
            aria-hidden="true"
            className="bg-accent pointer-events-none absolute -top-9 right-0 z-20 hidden rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white shadow-md group-hover/act:block"
          >
            {label}
          </span>
        )}
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={menu}
              id={id}
              role="menu"
              aria-label={label}
              style={{ top: pos.top, left: pos.left, width: MENU_W }}
              className="border-line shadow-soft fixed z-[80] flex flex-col rounded-2xl border bg-white p-2"
            >
              {items.map((item) => {
                const Icon = item.icon;
                const body = (
                  <>
                    <Icon aria-hidden="true" className="size-[1.05rem] shrink-0" />
                    {item.label}
                  </>
                );
                return item.href ? (
                  <Link
                    key={item.label}
                    role="menuitem"
                    href={item.href}
                    target={item.target}
                    onClick={() => setOpen(false)}
                    className={itemClass(item.tone)}
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      item.onSelect?.();
                    }}
                    className={itemClass(item.tone)}
                  >
                    {body}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
