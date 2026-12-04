"use client";

import Avatar from "@/shared/components/ui/avatar";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuLogOut, LuUserRound } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";

/** Barra superior del panel: a la derecha, el perfil de quien tiene la sesion con acceso a su perfil y a salir. */
export default function TopBar({
  name,
  role,
  firstName,
  lastName,
  avatarKey,
  indicators,
}: {
  name: string;
  role: string;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
  /** UF y dolar del dia, a la izquierda del perfil. */
  indicators?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors hover:bg-surface-2";

  return (
    <header className="border-line sticky top-0 z-20 hidden items-center justify-end border-b bg-white/90 px-8 py-2.5 backdrop-blur lg:flex print:hidden">
      {indicators}
      <div ref={root} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="hover:bg-surface-2 flex items-center gap-3 rounded-full py-1 pr-3 pl-1 transition-colors"
        >
          <Avatar
            avatarKey={avatarKey}
            firstName={firstName}
            lastName={lastName}
            tone="brand"
            className="size-10 text-sm"
          />
          <span className="flex flex-col items-start text-left leading-tight">
            <span className="text-ink max-w-48 truncate text-sm font-medium">{name}</span>
            <span className="text-muted text-xs">{role}</span>
          </span>
          <LuChevronDown aria-hidden="true" className="text-muted size-4" />
          <span className="sr-only">Menú de perfil</span>
        </button>
        {open ? (
          <div
            role="menu"
            className="border-line shadow-soft absolute top-full right-0 z-30 mt-2 w-56 rounded-2xl border bg-white p-1.5"
          >
            <Link
              role="menuitem"
              href="/panel/perfil"
              onClick={() => setOpen(false)}
              className={item}
            >
              <LuUserRound aria-hidden="true" className="text-muted size-4" />
              Mi perfil
            </Link>
            <form action={signOutAction}>
              <button type="submit" role="menuitem" className={item}>
                <LuLogOut aria-hidden="true" className="text-muted size-4" />
                Cerrar sesión
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </header>
  );
}
