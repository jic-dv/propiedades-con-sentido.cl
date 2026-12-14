"use client";

import Avatar from "@/shared/components/ui/avatar";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuLogOut, LuMenu, LuX } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import { clearLocalPropertyData } from "@/features/properties/clear-local-data";
import BrandLogo from "@/features/public/brand-logo";
import { sidebarStyle, isBrandWhite, type SidebarThemeKey } from "./sidebar-theme";
import { useSidebarTheme } from "./use-sidebar-theme";
import PanelNav, { type NavLinkItem } from "./panel-nav";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  items: NavLinkItem[];
  name: string;
  role: string;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
  initialTheme: SidebarThemeKey;
};

/** Barra superior azul con boton de menu y cajon lateral para pantallas pequenas. */
export default function MobileNav({
  items,
  name,
  role,
  firstName,
  lastName,
  avatarKey,
  initialTheme,
}: Props) {
  const [theme] = useSidebarTheme(initialTheme);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [seen, setSeen] = useState(pathname);

  // Al cambiar de pagina el cajon se cierra.
  if (pathname !== seen) {
    setSeen(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <div className="lg:hidden print:hidden">
      <header
        style={sidebarStyle(theme)}
        data-sb-brand={isBrandWhite(theme) || undefined}
        className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-[var(--sb-bg)] px-4 py-2.5 text-[var(--sb-fg)] shadow-md"
      >
        <span className="rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
          <BrandLogo />
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
          className="relative grid size-11 place-items-center rounded-full bg-[var(--sb-soft)] transition-colors hover:bg-[var(--sb-soft-2)]"
        >
          <LuMenu aria-hidden="true" className="size-5" />
          {items.some((i) => i.badge) ? (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 size-2.5 rounded-full bg-red-500 ring-2 ring-[var(--sb-bg)]"
            />
          ) : null}
        </button>
      </header>

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-[900]">
            <motion.button
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-[2px]"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menú del panel"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.34, ease: EASE }}
              style={sidebarStyle(theme)}
              data-sb-brand={isBrandWhite(theme) || undefined}
              className="absolute inset-y-0 left-0 flex w-[21rem] max-w-[88vw] flex-col gap-5 overflow-y-auto bg-[var(--sb-bg)] p-5 text-[var(--sb-fg)] shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-2xl bg-white p-3 shadow-md">
                  <BrandLogo tagline="Corredora boutique" />
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar menú"
                  className="grid size-10 place-items-center rounded-full bg-[var(--sb-soft)] transition-colors hover:bg-[var(--sb-soft-2)]"
                >
                  <LuX aria-hidden="true" className="size-5" />
                </button>
              </div>
              <PanelNav items={items} onNavigate={() => setOpen(false)} />
              <div className="mt-auto flex flex-col gap-3 border-t border-[var(--sb-line)] pt-4">
                <Link
                  href="/panel/perfil"
                  className="flex items-center gap-3 rounded-2xl bg-[var(--sb-soft)] p-3 transition-colors hover:bg-[var(--sb-soft-2)]"
                >
                  <Avatar
                    avatarKey={avatarKey}
                    firstName={firstName}
                    lastName={lastName}
                    tone="light"
                    className="size-10 text-sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{name}</p>
                    <p className="truncate text-xs">{role}</p>
                    <span className="sr-only">Ver mi perfil</span>
                  </div>
                </Link>
                <form action={signOutAction} onSubmit={clearLocalPropertyData}>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--sb-line)] text-sm font-medium transition-colors hover:bg-[var(--sb-soft)]"
                  >
                    <LuLogOut aria-hidden="true" className="size-4" />
                    Cerrar sesión
                  </button>
                </form>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
