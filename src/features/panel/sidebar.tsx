"use client";

import Avatar from "@/shared/components/ui/avatar";
import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { LuLogOut, LuPanelLeftClose, LuPanelLeftOpen } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import { clearLocalPropertyData } from "@/features/properties/clear-local-data";
import BrandLogo, { BrandMark } from "@/features/public/brand-logo";
import { sidebarStyle, isBrandWhite, type SidebarThemeKey } from "./sidebar-theme";
import { useSidebarTheme } from "./use-sidebar-theme";
import PanelNav, { type NavLinkItem } from "./panel-nav";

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
  initialTheme,
}: {
  items: NavLinkItem[];
  name: string;
  role: string;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
  initialTheme: SidebarThemeKey;
}) {
  const [theme] = useSidebarTheme(initialTheme);
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    window.localStorage.setItem(KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event(EVENT));
  }, [collapsed]);

  const toggleButton = (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
      className={`group/tip relative grid shrink-0 place-items-center rounded-full transition-colors ${
        collapsed
          ? "size-10 bg-[var(--sb-soft)] hover:bg-[var(--sb-soft-2)]"
          : "bg-surface-2 text-ink hover:bg-line size-8"
      }`}
    >
      {collapsed ? (
        <LuPanelLeftOpen aria-hidden="true" className="size-5" />
      ) : (
        <LuPanelLeftClose aria-hidden="true" className="size-4" />
      )}
      {collapsed ? <Tip label="Expandir menú" /> : null}
    </button>
  );

  return (
    <aside
      data-collapsed={collapsed}
      style={sidebarStyle(theme)}
      data-sb-brand={isBrandWhite(theme) || undefined}
      className={`relative z-40 hidden flex-col gap-6 bg-[var(--sb-bg)] p-4 text-[var(--sb-fg)] transition-[width] duration-300 ease-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 print:hidden ${
        collapsed
          ? "lg:w-[5.25rem] lg:gap-4 lg:overflow-visible lg:pt-5 lg:pb-4"
          : "lg:w-[22.5rem] lg:overflow-hidden lg:p-5"
      }`}
    >
      <div
        aria-hidden="true"
        className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
      />
      {collapsed ? (
        <div className="flex flex-col items-center gap-3 pt-2">
          <span className="grid size-11 place-items-center rounded-2xl bg-white p-1.5 shadow-md">
            <BrandMark className="size-full" />
          </span>
          {toggleButton}
        </div>
      ) : (
        // El logo original va sobre una placa blanca: conserva sus colores y contrasta con cualquier tema.
        <div className="relative mt-2 rounded-2xl bg-white p-3 pr-11 shadow-md">
          <BrandLogo tagline="Corredora boutique" />
          <div className="absolute top-2 right-2">{toggleButton}</div>
        </div>
      )}

      {/* Solo el menu se desplaza: logo y perfil quedan fijos. En modo compacto el scroll va oculto y los tooltips son fijos. */}
      <div
        className={
          collapsed
            ? "min-h-0 flex-1 [scrollbar-width:none] overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:hidden"
            : "sb-scroll -mr-2 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2"
        }
      >
        <PanelNav items={items} collapsed={collapsed} />
      </div>

      <div
        className={`flex shrink-0 flex-col border-t border-[var(--sb-line)] ${collapsed ? "items-center gap-2.5 pt-3" : "gap-3 pt-4"}`}
      >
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
        )}
        <form action={signOutAction} onSubmit={clearLocalPropertyData}>
          <button
            type="submit"
            aria-label="Cerrar sesión"
            className={`group/tip relative flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--sb-line)] text-sm font-medium transition-colors hover:bg-[var(--sb-soft)] ${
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
