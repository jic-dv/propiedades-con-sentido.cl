// Superficies de un departamento: util, terraza y su suma. Varios portales publican "superficie total util"
// como util + terraza; aqui se calcula igual y solo para departamentos.

export type AreaSummary = {
  useful: number | null;
  terrace: number | null;
  /** util + terraza; solo en departamentos que tienen ambas. */
  total: number | null;
};

const positive = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

export function areaSummary(type: string, useful: unknown, terrace: unknown): AreaSummary {
  const u = positive(useful);
  const t = positive(terrace);
  const total =
    type === "departamento" && u !== null && t !== null ? Math.round((u + t) * 100) / 100 : null;
  return { useful: u, terrace: t, total };
}

/** Lo mismo, leyendo el jsonb `characteristics` de la propiedad. */
export function areaSummaryOf(type: string, characteristics: unknown): AreaSummary {
  const ch =
    characteristics && typeof characteristics === "object" && !Array.isArray(characteristics)
      ? (characteristics as Record<string, unknown>)
      : {};
  return areaSummary(type, ch.useful_m2, ch.terrace_m2);
}
