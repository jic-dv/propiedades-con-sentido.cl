import { z } from "zod";

export const PAGE_SIZE = 20;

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
    if (value !== undefined && value !== "" && value !== 1) search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}
