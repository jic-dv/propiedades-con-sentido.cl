import { z } from "zod";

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

// Solo letras, numeros, espacios y @ . _ - : evita caracteres con significado
// en los filtros de PostgREST (comas, parentesis, comodines).
export function sanitizeSearch(value: string): string {
  return value
    .replace(/[^\p{L}\p{N} @._-]/gu, "")
    .trim()
    .slice(0, 80);
}

export const listParamsSchema = z.object({
  q: z
    .string()
    .optional()
    .transform((v) => (v ? sanitizeSearch(v) : "")),
  vista: z.enum(["tabla", "grilla"]).catch("tabla"),
  pagina: z.coerce.number().int().min(1).max(10_000).catch(1),
  /** Items por pagina: solo los tamanos permitidos. */
  por: z.coerce
    .number()
    .refine((n): n is (typeof PAGE_SIZES)[number] => (PAGE_SIZES as readonly number[]).includes(n))
    .catch(DEFAULT_PAGE_SIZE),
});

export function firstParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function buildHref(
  base: string,
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === 1) continue;
    if (key === "por" && value === DEFAULT_PAGE_SIZE) continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}
