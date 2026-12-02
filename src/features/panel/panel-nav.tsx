"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuBuilding2,
  LuFileText,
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
    <nav
      aria-label="Principal"
      className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible"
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
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-colors ${
              active ? "bg-accent text-white" : "text-ink hover:bg-surface-2"
            }`}
          >
            {Icon ? <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" /> : null}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
