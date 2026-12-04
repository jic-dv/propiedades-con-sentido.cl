"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuCalendarDays,
  LuBuilding2,
  LuFileText,
  LuLayoutDashboard,
  LuInbox,
  LuLifeBuoy,
  LuBadgeCheck,
  LuShieldCheck,
  LuUserCog,
  LuUsers,
} from "react-icons/lu";

const ICONS: Record<string, IconType> = {
  "/panel": LuLayoutDashboard,
  "/panel/propiedades": LuBuilding2,
  "/panel/clientes": LuUsers,
  "/panel/solicitudes-contacto": LuInbox,
  "/panel/agenda-visitas": LuCalendarDays,
  "/panel/contenidos": LuFileText,
  "/panel/actividad": LuActivity,
  "/panel/usuarios": LuUserCog,
  "/panel/equipo": LuBadgeCheck,
  "/panel/roles": LuShieldCheck,
  "/panel/soporte": LuLifeBuoy,
};

type Item = { href: string; label: string; badge?: number };

/** Menu del panel sobre fondo azul: el item activo es una pastilla blanca que se desliza entre opciones. */
export default function PanelNav({
  items,
  onNavigate,
  collapsed = false,
}: {
  items: Item[];
  onNavigate?: () => void;
  /** Solo iconos; el nombre aparece en un tooltip al pasar el cursor o enfocar. */
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const group = useId();

  return (
    <LayoutGroup id={group}>
      <nav aria-label="Principal" className="flex flex-col gap-1">
        {items.map((item) => {
          const active =
            item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
          const Icon = ICONS[item.href];
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-label={
                collapsed
                  ? `${item.label}${item.badge ? ` (${item.badge} ${item.badge === 1 ? "nuevo" : "nuevos"})` : ""}`
                  : undefined
              }
              className={`group relative flex min-h-11 items-center rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                collapsed ? "justify-center px-0" : "gap-3 px-4"
              } ${active ? "text-accent" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
            >
              {active ? (
                <motion.span
                  layoutId="panel-nav-active"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  className="absolute inset-0 rounded-full bg-white shadow-[0_6px_18px_oklch(0.2_0.08_248.5/0.35)]"
                />
              ) : null}
              {Icon ? (
                <Icon aria-hidden="true" className="icon-hover relative size-[1.1rem] shrink-0" />
              ) : null}
              {collapsed ? (
                <span
                  aria-hidden="true"
                  className="bg-ink pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {item.label}
                </span>
              ) : (
                <span className="relative">{item.label}</span>
              )}
              {item.badge && collapsed ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-2.5 size-2.5 rounded-full bg-red-500 ring-2 ring-white/90"
                />
              ) : null}
              {item.badge && !collapsed ? (
                <span className="relative ml-auto flex items-center">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full bg-red-500 ring-2 ring-white/90"
                  />
                  <span className="sr-only">
                    {item.badge === 1 ? "1 mensaje nuevo" : `${item.badge} mensajes nuevos`}
                  </span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
