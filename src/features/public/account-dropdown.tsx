"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { LuChevronDown, LuCircleUser, LuLayoutDashboard, LuLogIn, LuLogOut } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import { useI18n } from "@/lib/i18n/client";

export type AccountUser = { name: string; role: string };

const EASE = [0.22, 1, 0.36, 1] as const;

const item =
  "text-ink hover:bg-surface-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors";

function Content({ user, onNavigate }: { user: AccountUser | null; onNavigate?: () => void }) {
  const { t } = useI18n();
  if (!user) {
    return (
      <>
        <div className="px-3 pt-2 pb-1">
          <p className="text-ink text-sm font-semibold">{t("Acceso de equipo")}</p>
          <p className="text-muted text-xs leading-snug">
            {t("Para ejecutivos y administradores de la plataforma.")}
          </p>
        </div>
        <Link href="/ingresar" title={t("Iniciar sesión")} onClick={onNavigate} className={item}>
          <LuLogIn aria-hidden="true" className="icon-hover text-brand-blue-text size-4" />
          {t("Iniciar sesión")}
        </Link>
      </>
    );
  }
  return (
    <>
      <div className="px-3 pt-2 pb-1">
        <p className="text-ink truncate text-sm font-semibold">{user.name}</p>
        <p className="text-muted text-xs">{user.role}</p>
      </div>
      <Link href="/panel" title={t("Ir al panel")} onClick={onNavigate} className={item}>
        <LuLayoutDashboard aria-hidden="true" className="icon-hover text-brand-blue-text size-4" />
        {t("Ir al panel")}
      </Link>
      <form action={signOutAction}>
        <button type="submit" className={item}>
          <LuLogOut aria-hidden="true" className="icon-hover text-muted size-4" />
          {t("Cerrar sesión")}
        </button>
      </form>
    </>
  );
}

/** Lista abierta de opciones de cuenta, para el menu movil. */
export function AccountInline({
  user,
  onNavigate,
}: {
  user: AccountUser | null;
  onNavigate?: () => void;
}) {
  return (
    <div className="border-line rounded-[1.4rem] border bg-white/70 p-1.5">
      <Content user={user} onNavigate={onNavigate} />
    </div>
  );
}

/** Boton "Ir a mi cuenta" con menu desplegable. Solo ofrece ingresar: no hay registro publico. */
export default function AccountDropdown({ user }: { user: AccountUser | null }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="border-line/80 text-ink hover:border-brand-blue/40 shadow-card inline-flex min-h-11 items-center gap-2 rounded-full border bg-white/90 py-1 pr-1.5 pl-1.5 text-sm font-medium backdrop-blur transition-colors lg:pr-3.5"
      >
        <span className="bg-surface-2 text-brand-blue-text flex size-8 items-center justify-center rounded-full">
          <LuCircleUser aria-hidden="true" className="icon-hover size-4" />
        </span>
        {t("Ir a mi cuenta")}
        <LuChevronDown
          aria-hidden="true"
          className={`text-muted size-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            style={{ transformOrigin: "top right" }}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="border-line shadow-soft absolute top-full right-0 z-40 mt-2 w-64 rounded-[1.25rem] border bg-white p-1.5"
          >
            <Content user={user} onNavigate={() => setOpen(false)} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
