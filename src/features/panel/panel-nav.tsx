"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuBuilding2,
  LuFileText,
  LuInbox,
  LuLayoutDashboard,
  LuLifeBuoy,
  LuShieldCheck,
  LuUserCog,
  LuUsers,
} from "react-icons/lu";

const ICONS: Record<string, IconType> = {
  "/panel": LuLayoutDashboard,
  "/panel/propiedades": LuBuilding2,
  "/panel/clientes": LuUsers,
  "/panel/solicitudes": LuInbox,
  "/panel/contenidos": LuFileText,
  "/panel/actividad": LuActivity,
  "/panel/usuarios": LuUserCog,
  "/panel/roles": LuShieldCheck,
  "/panel/soporte": LuLifeBuoy,
};

type Item = { href: string; label: string };

export default function PanelNav({ items }: { items: Item[] }) {
  const pathname = usePathname();

  return (
    <LayoutGroup>
      <nav
        aria-label="Principal"
        className="soft-scroll flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible"
      >
        {items.map((item) => {
          const active =
            item.href === "/panel" ? pathname === "/panel" : pathname.startsWith(item.href);
          const Icon = ICONS[item.href];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                active ? "text-white" : "text-ink hover:bg-surface-2"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="panel-nav-active"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  className="bg-accent absolute inset-0 rounded-full shadow-[0_6px_16px_oklch(0.31_0.095_263/0.3)]"
                />
              ) : null}
              {Icon ? (
                <Icon aria-hidden="true" className="icon-hover relative size-[1.1rem] shrink-0" />
              ) : null}
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
