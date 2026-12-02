// Caracteristicas filtrables de una propiedad (columna features: {"piscina": true, ...}) y datos
// adicionales de la ficha (columna attributes: [{label, value}]). La lista de claves vive solo aqui:
// agregar una caracteristica nueva es agregarla a un grupo.

export const FEATURE_GROUPS = [
  {
    label: "Servicios básicos",
    items: [
      ["agua", "Agua"],
      ["electricidad", "Electricidad"],
      ["gas", "Gas"],
      ["alcantarillado", "Alcantarillado"],
      ["internet", "Internet o fibra"],
    ],
  },
  {
    label: "Interior",
    items: [
      ["living", "Living"],
      ["comedor", "Comedor"],
      ["cocina_equipada", "Cocina equipada"],
      ["closets", "Clósets"],
      ["logia", "Logia"],
      ["calefaccion", "Calefacción"],
      ["amoblado", "Amoblado"],
    ],
  },
  {
    label: "Exterior y comunidad",
    items: [
      ["jardin", "Jardín"],
      ["terraza", "Terraza"],
      ["quincho", "Quincho"],
      ["piscina", "Piscina"],
      ["bodega", "Bodega"],
      ["ascensor", "Ascensor"],
      ["conserjeria", "Conserjería"],
      ["gimnasio", "Gimnasio"],
    ],
  },
  {
    label: "Entorno",
    items: [
      ["vista_al_mar", "Vista al mar"],
      ["frente_playa", "Frente de playa"],
      ["orilla_lago", "Orilla de lago o río"],
      ["bosque_nativo", "Bosque nativo"],
      ["acceso_pavimentado", "Acceso pavimentado"],
    ],
  },
  {
    label: "Condiciones",
    items: [
      ["acepta_mascotas", "Acepta mascotas"],
      ["apto_credito", "Apto crédito hipotecario"],
    ],
  },
] as const;

export type FeatureKey = (typeof FEATURE_GROUPS)[number]["items"][number][0];

export const FEATURE_LABEL = Object.fromEntries(
  FEATURE_GROUPS.flatMap((g) => g.items.map(([k, l]) => [k, l])),
) as Record<FeatureKey, string>;

export const FEATURE_KEYS = Object.keys(FEATURE_LABEL) as FeatureKey[];

export function isFeatureKey(k: string): k is FeatureKey {
  return Object.hasOwn(FEATURE_LABEL, k);
}

/** Claves marcadas de un valor guardado; ignora claves desconocidas o valores que no son true. */
export function readFeatures(json: unknown): FeatureKey[] {
  if (!json || typeof json !== "object" || Array.isArray(json)) return [];
  return Object.entries(json)
    .filter(([k, v]) => v === true && isFeatureKey(k))
    .map(([k]) => k as FeatureKey);
}

export type Attribute = { label: string; value: string };

export const ATTRIBUTE_LIMITS = { rows: 40, label: 60, value: 200 } as const;

/** Lista guardada a pares validos; descarta lo que no tenga forma de {label, value}. */
export function readAttributes(json: unknown): Attribute[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter(
      (a): a is Attribute =>
        !!a && typeof a === "object" && typeof a.label === "string" && typeof a.value === "string",
    )
    .slice(0, ATTRIBUTE_LIMITS.rows);
}

/** Texto del formulario ("Etiqueta: valor" por linea) a pares. Devuelve el error de la primera linea mala. */
export function parseAttributes(
  text: string,
): { ok: true; value: Attribute[] } | { ok: false; error: string } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length > ATTRIBUTE_LIMITS.rows)
    return { ok: false, error: `Máximo ${ATTRIBUTE_LIMITS.rows} líneas` };
  const out: Attribute[] = [];
  for (const [i, line] of lines.entries()) {
    const at = line.indexOf(":");
    const label = at > 0 ? line.slice(0, at).trim() : "";
    const value = at > 0 ? line.slice(at + 1).trim() : "";
    if (!label || !value)
      return { ok: false, error: `Línea ${i + 1}: usa el formato "Etiqueta: valor"` };
    if (label.length > ATTRIBUTE_LIMITS.label || value.length > ATTRIBUTE_LIMITS.value)
      return {
        ok: false,
        error: `Línea ${i + 1}: etiqueta de hasta ${ATTRIBUTE_LIMITS.label} y valor de hasta ${ATTRIBUTE_LIMITS.value} caracteres`,
      };
    out.push({ label, value });
  }
  return { ok: true, value: out };
}

export function formatAttributes(list: Attribute[]): string {
  return list.map((a) => `${a.label}: ${a.value}`).join("\n");
}

/** Superficie legible: hectareas desde 1 ha, metros cuadrados por debajo. */
export function formatArea(m2: number): string {
  if (m2 >= 10_000)
    return `${(m2 / 10_000).toLocaleString("es-CL", { maximumFractionDigits: 2 })} ha`;
  return `${m2.toLocaleString("es-CL", { maximumFractionDigits: 0 })} m²`;
}
