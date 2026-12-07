// Ayudas de paginacion sin dependencias: las usan componentes de cliente, asi que este archivo no importa zod
// (el esquema de parametros vive en list-params.ts y solo corre en el servidor).
export const PAGE_SIZES = [5, 10, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;
/** Tamano por defecto de las listas (compatibilidad). */
export const PAGE_SIZE = DEFAULT_PAGE_SIZE;

/** Paginas a mostrar: siempre la primera y la ultima, la actual con sus vecinas y "..." en los saltos. */
export function pageWindow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, 2, pages - 1, pages, page - 1, page, page + 1]);
  if (page <= 3) [3, 4].forEach((n) => keep.add(n));
  if (page >= pages - 2) [pages - 2, pages - 3].forEach((n) => keep.add(n));
  const sorted = [...keep].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && n - prev > 1) out.push(n - prev === 2 ? n - 1 : "…");
    out.push(n);
  });
  return out;
}
