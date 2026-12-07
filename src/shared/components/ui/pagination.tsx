import Link from "next/link";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { PAGE_SIZES, pageWindow } from "@/shared/lib/list-params";
import PageSizeSelect from "./page-size-select";

const BTN =
  "inline-flex min-h-10 min-w-10 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-medium leading-none transition-colors";

/**
 * Paginacion con selector de items por pagina (5, 10, 50), anterior/siguiente y numeros con "..." cuando
 * hay muchas paginas. Todo es por URL: se puede compartir y volver atras.
 */
export default function Pagination({
  page,
  total,
  pageSize,
  hrefFor,
  hrefForSize,
}: {
  page: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  hrefForSize: (size: number) => string;
}) {
  if (total <= 0) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages);
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);
  const hrefs = Object.fromEntries(PAGE_SIZES.map((n) => [n, hrefForSize(n)]));

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <PageSizeSelect value={pageSize} hrefs={hrefs} />
        <p className="text-muted text-sm">
          {from}-{to} de {total.toLocaleString("es-CL")}
        </p>
      </div>
      {pages > 1 ? (
        <ul className="flex flex-nowrap items-center gap-1 overflow-x-auto">
          <li>
            {current > 1 ? (
              <Link
                href={hrefFor(current - 1)}
                aria-label="Página anterior"
                className={`${BTN} hover:bg-surface-2 gap-1`}
              >
                <LuChevronLeft aria-hidden="true" className="size-4" />
                <span className="hidden whitespace-nowrap sm:inline">Anterior</span>
              </Link>
            ) : (
              <span aria-hidden="true" className={`${BTN} text-muted/50`}>
                <LuChevronLeft className="size-4" />
              </span>
            )}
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
                {n === current ? (
                  <span aria-current="page" className={`${BTN} bg-brand-blue-text text-white`}>
                    {n}
                  </span>
                ) : (
                  <Link
                    href={hrefFor(n)}
                    aria-label={`Ir a la página ${n}`}
                    className={`${BTN} hover:bg-surface-2`}
                  >
                    {n}
                  </Link>
                )}
              </li>
            ),
          )}
          <li>
            {current < pages ? (
              <Link
                href={hrefFor(current + 1)}
                aria-label="Página siguiente"
                className={`${BTN} hover:bg-surface-2 gap-1`}
              >
                <span className="hidden whitespace-nowrap sm:inline">Siguiente</span>
                <LuChevronRight aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <span aria-hidden="true" className={`${BTN} text-muted/50`}>
                <LuChevronRight className="size-4" />
              </span>
            )}
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
