import {
  OPERATION_LABEL,
  TYPE_LABEL,
  type Currency,
  type Operation,
  type PropertyType,
} from "@/features/properties/constants";
import { FEATURE_LABEL, type FeatureKey } from "@/features/properties/features";
import type { PublicProperty } from "../queries";

// Filtros del explorador de propiedades del home. Todo es puro para poder probarlo sin navegador.

export const SORTS = {
  destacadas: "Destacadas y recientes",
  recientes: "Más recientes",
  antiguas: "Más antiguas",
  precio_asc: "Menor precio",
  precio_desc: "Mayor precio",
  superficie: "Mayor superficie",
} as const;
export type Sort = keyof typeof SORTS;

export type Filters = {
  q: string;
  operation?: Operation;
  type?: PropertyType;
  commune?: string;
  currency: Currency;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  parking?: number;
  builtMin?: number;
  builtMax?: number;
  /** En metros cuadrados; la interfaz puede mostrarlos en hectareas. */
  landMin?: number;
  landMax?: number;
  features: FeatureKey[];
  sort: Sort;
};

export const EMPTY_FILTERS: Filters = { q: "", currency: "CLP", features: [], sort: "destacadas" };

/** Dimensiones que se pueden excluir al contar opciones (conteo "si eligieras esta opcion"). */
type Dimension = "operation" | "type" | "commune" | "features";

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

const STOPWORDS = new Set([
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "en",
  "con",
  "y",
  "a",
  "o",
  "para",
]);

type Query = { words: string[]; bedrooms?: number; bathrooms?: number; parking?: number };

/** Texto libre a condiciones: "3 dormitorios" exige 3 o mas; el resto de palabras debe aparecer. */
export function parseQuery(q: string): Query {
  const out: Query = { words: [] };
  const tokens = normalize(q)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const next = tokens[i + 1] ?? "";
    if (/^\d+$/.test(t) && next) {
      const n = Number(t);
      if (/^(dorm|hab|pieza)/.test(next)) {
        out.bedrooms = n;
        i++;
        continue;
      }
      if (/^bano/.test(next)) {
        out.bathrooms = n;
        i++;
        continue;
      }
      if (/^estac/.test(next)) {
        out.parking = n;
        i++;
        continue;
      }
    }
    if (!STOPWORDS.has(t)) out.words.push(t);
  }
  return out;
}

function haystack(p: PublicProperty): string {
  return normalize(
    [
      p.title,
      p.commune,
      p.region,
      TYPE_LABEL[p.type],
      OPERATION_LABEL[p.operation],
      ...p.features.map((f) => FEATURE_LABEL[f]),
    ]
      .filter(Boolean)
      .join(" "),
  );
}

const atLeast = (v: number | null, min?: number) => min === undefined || (v ?? -1) >= min;
const inRange = (v: number | null, min?: number, max?: number) =>
  (min === undefined && max === undefined) ||
  (v !== null && (min === undefined || v >= min) && (max === undefined || v <= max));

export function matches(p: PublicProperty, f: Filters, skip?: Dimension): boolean {
  if (skip !== "operation" && f.operation && p.operation !== f.operation) return false;
  if (skip !== "type" && f.type && p.type !== f.type) return false;
  if (skip !== "commune" && f.commune && p.commune !== f.commune) return false;
  if (skip !== "features" && f.features.some((k) => !p.features.includes(k))) return false;
  // El precio solo se compara dentro de una misma moneda.
  if (f.minPrice !== undefined || f.maxPrice !== undefined) {
    if (p.currency !== f.currency || !inRange(p.price, f.minPrice, f.maxPrice)) return false;
  }
  if (!atLeast(p.bedrooms, f.bedrooms)) return false;
  if (!atLeast(p.bathrooms, f.bathrooms)) return false;
  if (!atLeast(p.parking_spots, f.parking)) return false;
  if (!inRange(p.built_area_m2, f.builtMin, f.builtMax)) return false;
  if (!inRange(p.land_area_m2, f.landMin, f.landMax)) return false;

  if (f.q.trim()) {
    const q = parseQuery(f.q);
    if (!atLeast(p.bedrooms, q.bedrooms)) return false;
    if (!atLeast(p.bathrooms, q.bathrooms)) return false;
    if (!atLeast(p.parking_spots, q.parking)) return false;
    const hay = haystack(p);
    // Prefijo de 5 letras: "piscinas" encuentra "piscina", "parcelas" encuentra "parcela".
    if (!q.words.every((w) => hay.includes(w.length > 5 ? w.slice(0, 5) : w))) return false;
  }
  return true;
}

const CURRENCY_ORDER: Record<Currency, number> = { CLP: 0, UF: 1, USD: 2 };
const time = (p: PublicProperty) => (p.published_at ? Date.parse(p.published_at) : 0);
const area = (p: PublicProperty) => p.land_area_m2 ?? p.built_area_m2 ?? 0;

/** Las destacadas van siempre primero; el orden elegido se aplica dentro de cada grupo. */
export function sortProperties(list: PublicProperty[], sort: Sort): PublicProperty[] {
  const byHighlight = (a: PublicProperty, b: PublicProperty) =>
    Number(b.highlighted) - Number(a.highlighted);
  const compare = ((): ((a: PublicProperty, b: PublicProperty) => number) => {
    switch (sort) {
      case "antiguas":
        return (a, b) => time(a) - time(b);
      // Sin tipo de cambio confiable, los precios se ordenan dentro de cada moneda (CLP, luego UF, USD).
      case "precio_asc":
        return (a, b) =>
          CURRENCY_ORDER[a.currency] - CURRENCY_ORDER[b.currency] || a.price - b.price;
      case "precio_desc":
        return (a, b) =>
          CURRENCY_ORDER[a.currency] - CURRENCY_ORDER[b.currency] || b.price - a.price;
      case "superficie":
        return (a, b) => area(b) - area(a);
      default:
        return (a, b) => time(b) - time(a);
    }
  })();
  return [...list].sort((a, b) => byHighlight(a, b) || compare(a, b));
}

export function applyFilters(list: PublicProperty[], f: Filters): PublicProperty[] {
  return sortProperties(
    list.filter((p) => matches(p, f)),
    f.sort,
  );
}

/** Cuantas propiedades quedarian con cada valor de una dimension, manteniendo los demas filtros. */
export function countBy<K extends string>(
  list: PublicProperty[],
  f: Filters,
  dim: Exclude<Dimension, "features">,
  key: (p: PublicProperty) => K | null,
): Map<K, number> {
  const out = new Map<K, number>();
  for (const p of list) {
    if (!matches(p, f, dim)) continue;
    const k = key(p);
    if (k !== null) out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/** Cuantas propiedades del resultado actual tienen cada caracteristica. */
export function countFeatures(list: PublicProperty[], f: Filters): Map<FeatureKey, number> {
  const out = new Map<FeatureKey, number>();
  for (const p of list) {
    if (!matches(p, f, "features")) continue;
    if (!f.features.every((k) => p.features.includes(k))) continue;
    for (const k of p.features) out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/** Cantidad de filtros aplicados (sin contar orden ni moneda). */
export function activeCount(f: Filters): number {
  return (
    [
      f.q.trim() || undefined,
      f.operation,
      f.type,
      f.commune,
      f.minPrice ?? f.maxPrice,
      f.bedrooms,
      f.bathrooms,
      f.parking,
      f.builtMin ?? f.builtMax,
      f.landMin ?? f.landMax,
    ].filter((v) => v !== undefined).length + f.features.length
  );
}
