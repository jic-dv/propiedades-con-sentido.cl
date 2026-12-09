"use client";

import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { pageWindow } from "@/shared/lib/pagination";
import { useI18n } from "@/lib/i18n/client";
import Listbox from "./listbox";

const BTN =
  "inline-flex min-h-10 min-w-10 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-medium leading-none transition-colors";

/**
 * Misma paginacion que las tablas del panel, pero controlada por estado (sin URL): total de items,
 * items por pagina y numeros con "..." para las listas publicas que filtran en el navegador.
 */
export default function PaginationControls({
  page,
  total,
  pageSize,
  sizes,
  onPage,
  onSize,
}: {
  page: number;
  total: number;
  pageSize: number;
  sizes: readonly number[];
  onPage: (page: number) => void;
  onSize: (size: number) => void;
}) {
  const { t, numberLocale } = useI18n();
  if (total <= 0) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages);
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);

  return (
    <nav
      aria-label={t("Paginación")}
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Listbox
          label={t("Por página")}
          value={String(pageSize)}
          onChange={(v) => onSize(Number(v))}
          options={sizes.map((n) => ({ value: String(n), label: String(n), short: String(n) }))}
          variant="compact"
          direction="up"
          className="w-auto"
        />
        <p className="text-muted text-sm">
          {from}-{to} {t("de")} {total.toLocaleString(numberLocale)}
        </p>
      </div>
      {pages > 1 ? (
        <ul className="flex flex-nowrap items-center gap-1 overflow-x-auto">
          <li>
            <button
              type="button"
              disabled={current <= 1}
              onClick={() => onPage(current - 1)}
              aria-label={t("Página anterior")}
              className={`${BTN} hover:bg-surface-2 gap-1 disabled:pointer-events-none disabled:opacity-40`}
            >
              <LuChevronLeft aria-hidden="true" className="size-4" />
              <span className="hidden whitespace-nowrap sm:inline">{t("Anterior")}</span>
            </button>
          </li>
          {pageWindow(current, pages).map((n, i) =>
            n === "…" ? (
              <li
                key={`gap-${i}`}
                aria-hidden="true"
                className="text-muted grid min-h-10 place-items-center px-1"
              >
                …
              </li>
            ) : (
              <li key={n}>
                <button
                  type="button"
                  aria-current={n === current ? "page" : undefined}
                  aria-label={n === current ? undefined : t("Ir a la página {n}", { n })}
                  onClick={() => onPage(n)}
                  className={`${BTN} ${n === current ? "bg-brand-blue-text text-white" : "hover:bg-surface-2"}`}
                >
                  {n}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              disabled={current >= pages}
              onClick={() => onPage(current + 1)}
              aria-label={t("Página siguiente")}
              className={`${BTN} hover:bg-surface-2 gap-1 disabled:pointer-events-none disabled:opacity-40`}
            >
              <span className="hidden whitespace-nowrap sm:inline">{t("Siguiente")}</span>
              <LuChevronRight aria-hidden="true" className="size-4" />
            </button>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
