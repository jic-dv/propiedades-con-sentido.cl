import { z } from "zod";

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "./pagination";

export { DEFAULT_PAGE_SIZE, PAGE_SIZE, PAGE_SIZES, pageWindow } from "./pagination";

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
