import Link from "next/link";
import type { IconType } from "react-icons";

export type TabItem = {
  key: string;
  label: string;
  href: string;
  badge?: number;
  icon?: IconType;
};

/** Pestanas por URL: cada una es un enlace, asi se puede compartir, volver atras y funciona sin JavaScript. */
export default function TabsNav({
  tabs,
  active,
  label,
}: {
  tabs: TabItem[];
  active: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="border-line -mb-px flex gap-1 overflow-x-auto border-b">
      {tabs.map((t) => {
        const on = t.key === active;
        const Icon = t.icon;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 px-4 text-sm font-medium whitespace-nowrap transition-colors ${
              on ? "text-accent" : "text-muted hover:text-ink"
            }`}
          >
            {Icon ? <Icon aria-hidden="true" className="size-4 shrink-0" /> : null}
            {t.label}
            {t.badge ? (
              <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
                {t.badge}
              </span>
            ) : null}
            <span
              aria-hidden="true"
              className={`absolute inset-x-3 bottom-0 h-[3px] rounded-full transition-colors ${
                on ? "bg-accent" : "bg-transparent"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
