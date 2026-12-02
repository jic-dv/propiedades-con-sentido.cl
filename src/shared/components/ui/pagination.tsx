import Link from "next/link";
import { buttonClasses } from "./button";

export default function Pagination({
  page,
  total,
  pageSize,
  hrefFor,
}: {
  page: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3">
      <p className="text-muted text-sm">
        Página {page} de {pages} · {total} resultados
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={buttonClasses("secondary")}>
            Anterior
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={hrefFor(page + 1)} className={buttonClasses("secondary")}>
            Siguiente
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
