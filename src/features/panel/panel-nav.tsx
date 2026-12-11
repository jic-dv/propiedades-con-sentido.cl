"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import type { IconType } from "react-icons";
import {
  LuCalendarDays,
  LuCirclePlay,
  LuBuilding2,
  LuFileText,
  LuLayoutDashboard,
  LuInbox,
  LuLifeBuoy,
  LuBadgeCheck,
  LuChevronDown,
  LuFolderOpen,
  LuGlobe,
  LuBriefcase,
  LuSettings,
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
  "/panel/archivos": LuFolderOpen,
  "/panel/contenidos": LuFileText,
  "/panel/usuarios": LuUserCog,
  "/panel/equipo": LuBadgeCheck,
  "/panel/roles": LuShieldCheck,
  "/panel/soporte": LuLifeBuoy,
  "/panel/tutoriales": LuCirclePlay,
};

export type NavLinkItem = { href: string; label: string; badge?: number; group?: string };

const GROUP_ICONS: Record<string, IconType> = {
  Gestión: LuBriefcase,
  "Sitio web": LuGlobe,
  Administración: LuSettings,
};

type Entry =
  { kind: "link"; item: NavLinkItem } | { kind: "group"; name: string; items: NavLinkItem[] };

/** Un enlace suelto queda en su lugar; los de un mismo grupo se reunen en el lugar del primero. */
function buildEntries(items: NavLinkItem[]): Entry[] {
  const out: Entry[] = [];
  const groups = new Map<string, Extract<Entry, { kind: "group" }>>();
  for (const item of items) {
    if (!item.group) {
      out.push({ kind: "link", item });
      continue;
    }
    let g = groups.get(item.group);
    if (!g) {
      g = { kind: "group", name: item.group, items: [] };
      groups.set(item.group, g);
      out.push(g);
    }
    g.items.push(item);
  }
  return out;
}

const isActive = (pathname: string, href: string) =>
  href === "/panel" ? pathname === "/panel" : pathname.startsWith(href);

/** Menu del panel sobre fondo azul: el item activo es una pastilla blanca que se desliza entre opciones. */
export default function PanelNav({
  items,
  onNavigate,
  collapsed = false,
}: {
  items: NavLinkItem[];
  onNavigate?: () => void;
  /** Solo iconos; el nombre aparece en un tooltip al pasar el cursor o enfocar. */
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const group = useId();
  const entries = buildEntries(items);
  const firstGroup = entries.find((e) => e.kind === "group")?.name;
  // Abiertos: el primer grupo y el que contiene la pagina actual; el resto se despliega a pedido.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  // Contraido: el tooltip es fijo (no se recorta por el scroll del menu) y se ubica junto al icono activo.
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const showTip = (label: string) => (e: React.SyntheticEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const edge = e.currentTarget.closest("aside")?.getBoundingClientRect().right ?? r.right;
    setTip({ label, top: r.top + r.height / 2, left: edge + 8 });
  };
  const hideTip = () => setTip(null);

  const renderLink = (item: NavLinkItem, nested = false) => {
    const active = isActive(pathname, item.href);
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
        onMouseEnter={collapsed ? showTip(item.label) : undefined}
        onFocus={collapsed ? showTip(item.label) : undefined}
        onMouseLeave={collapsed ? hideTip : undefined}
        onBlur={collapsed ? hideTip : undefined}
        className={`group relative flex items-center rounded-full text-base font-medium whitespace-nowrap transition-colors duration-200 ${
          collapsed
            ? "mx-auto size-11 justify-center px-0"
            : nested
              ? "min-h-11 gap-3 pr-4 pl-5"
              : "min-h-11 gap-3 px-4"
        } ${active ? "text-accent" : "hover:bg-[var(--sb-soft)]"}`}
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
        {collapsed ? null : <span className="relative">{item.label}</span>}
        {item.badge && collapsed ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 size-2.5 rounded-full bg-red-500 ring-2 ring-white/90"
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
  };

  return (
    <LayoutGroup id={group}>
      <nav aria-label="Principal" className={`flex flex-col ${collapsed ? "gap-1.5" : "gap-1"}`}>
        {collapsed && tip ? (
          <span
            aria-hidden="true"
            style={{ top: tip.top, left: tip.left }}
            className="bg-ink pointer-events-none fixed z-50 -translate-y-1/2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-lg"
          >
            {tip.label}
          </span>
        ) : null}
        {entries.map((entry) => {
          if (entry.kind === "link") return renderLink(entry.item);
          // Contraido: solo iconos, sin desplegables, separados por una linea fina.
          if (collapsed) {
            return (
              <div
                key={entry.name}
                className="mx-1 mt-1 flex flex-col gap-1.5 border-t border-[var(--sb-line)] pt-2.5"
              >
                {entry.items.map((i) => renderLink(i))}
              </div>
            );
          }
          const hasActive = entry.items.some((i) => isActive(pathname, i.href));
          const open = toggled[entry.name] ?? (hasActive || entry.name === firstGroup);
          const pending = entry.items.some((i) => i.badge);
          const Icon = GROUP_ICONS[entry.name];
          const panelId = `${group}-g${entries.indexOf(entry)}`;
          return (
            <div key={entry.name} className="flex flex-col">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setToggled((t) => ({ ...t, [entry.name]: !open }))}
                className={`flex min-h-11 items-center gap-3 rounded-full px-4 text-base font-semibold transition-colors hover:bg-[var(--sb-soft)] ${
                  hasActive && !open ? "bg-[var(--sb-soft-2)]" : ""
                }`}
              >
                {Icon ? <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" /> : null}
                <span>{entry.name}</span>
                {pending && !open ? (
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-red-500" />
                ) : null}
                <LuChevronDown
                  aria-hidden="true"
                  className={`ml-auto size-4 shrink-0 transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`}
                />
              </button>
              {/* Altura animada con grid 0fr -> 1fr; cerrado queda invisible (sin foco ni lectura) al terminar. */}
              <div
                id={panelId}
                aria-hidden={!open}
                className={`grid motion-reduce:transition-none ${
                  open
                    ? "visible grid-rows-[1fr] opacity-100"
                    : "invisible grid-rows-[0fr] opacity-0"
                }`}
                style={{
                  transition: `grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, visibility 0s linear ${open ? "0s" : "280ms"}`,
                }}
              >
                <div className="overflow-hidden">
                  <div className="ml-4 flex flex-col gap-1 border-l border-[var(--sb-line)] py-0.5 pl-2">
                    {entry.items.map((i) => renderLink(i, true))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
