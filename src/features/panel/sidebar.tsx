"use client";

import Avatar from "@/shared/components/ui/avatar";
import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { LuLogOut, LuPanelLeftClose, LuPanelLeftOpen } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import BrandLogo, { BrandMark } from "@/features/public/brand-logo";
import PanelNav from "./panel-nav";

const KEY = "panel-sidebar-collapsed";
const EVENT = "panel-sidebar-change";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
const read = () => window.localStorage.getItem(KEY) === "1";

/** Tooltip para controles que, con el menu contraido, quedan solo con icono. */
function Tip({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-ink pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100"
    >
      {label}
    </span>
  );
}

/**
 * Menu lateral de escritorio que se contrae a una columna de iconos. La preferencia se recuerda en el navegador.
 * Contraido, el logo pasa a su version pequena y cada icono muestra su nombre al pasar el cursor.
 */
export default function Sidebar({
  items,
  name,
  role,
  firstName,
  lastName,
  avatarKey,
}: {
  items: { href: string; label: string; badge?: number }[];
  name: string;
  role: string;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
}) {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    window.localStorage.setItem(KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event(EVENT));
  }, [collapsed]);

  return (
    <aside
      data-collapsed={collapsed}
      className={`bg-accent relative hidden flex-col gap-6 p-4 text-white transition-[width] duration-300 ease-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 print:hidden ${
        collapsed ? "lg:w-[5.25rem] lg:overflow-visible" : "lg:w-72 lg:overflow-y-auto lg:p-5"
      }`}
    >
      <div
        aria-hidden="true"
        className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
      />
      <div
        className={`flex pt-2 ${collapsed ? "flex-col items-center gap-3" : "items-center justify-between gap-2 px-2"}`}
      >
        {collapsed ? (
          <span className="grid size-11 place-items-center rounded-2xl bg-white p-1.5 shadow-md">
            <BrandMark className="size-full" />
          </span>
        ) : (
          <BrandLogo tone="light" />
        )}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
          className="group/tip relative grid size-10 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          {collapsed ? (
            <LuPanelLeftOpen aria-hidden="true" className="size-5" />
          ) : (
            <LuPanelLeftClose aria-hidden="true" className="size-5" />
          )}
          {collapsed ? <Tip label="Expandir menú" /> : null}
        </button>
      </div>

      <PanelNav items={items} collapsed={collapsed} />

      <div className="mt-auto flex flex-col gap-3 border-t border-white/15 pt-4">
        {collapsed ? (
          <span className="group/tip relative mx-auto" tabIndex={0} aria-label={`${name}, ${role}`}>
            <Avatar
              avatarKey={avatarKey}
              firstName={firstName}
              lastName={lastName}
              tone="light"
              className="size-11 text-sm"
            />
            <Tip label={`${name} · ${role}`} />
          </span>
        ) : (
          <Link
            href="/panel/perfil"
            className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 transition-colors hover:bg-white/20"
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
              <p className="truncate text-xs text-white/85">{role}</p>
              <span className="sr-only">Ver mi perfil</span>
            </div>
          </Link>
        )}
        <form action={signOutAction}>
          <button
            type="submit"
            aria-label="Cerrar sesión"
            className={`group/tip relative flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 text-sm font-medium transition-colors hover:bg-white/10 ${
              collapsed ? "mx-auto size-11" : "w-full"
            }`}
          >
            <LuLogOut aria-hidden="true" className="size-4" />
            {collapsed ? <Tip label="Cerrar sesión" /> : "Cerrar sesión"}
          </button>
        </form>
      </div>
    </aside>
  );
}
