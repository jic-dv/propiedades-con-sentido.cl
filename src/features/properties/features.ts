// Caracteristicas filtrables de una propiedad (columna features: {"piscina": true, ...}) y datos
// adicionales de la ficha (columna attributes: [{label, value}]). La lista de claves vive solo aqui:
// agregar una caracteristica nueva es agregarla a un grupo.

export const FEATURE_GROUPS = [
  {
    label: "Condiciones de la propiedad",
    items: [
      ["habilitada", "Habilitada"],
      ["amoblado", "Amoblada"],
      ["apto_credito", "Apta para crédito hipotecario"],
      ["acepta_permuta", "Acepta permuta"],
      ["acepta_mascotas", "Acepta mascotas"],
      ["tiene_escritura", "Tiene escritura"],
      ["uso_comercial", "Uso comercial"],
      ["regularizada", "Regularizada"],
    ],
  },
  {
    label: "Ambientes",
    items: [
      ["living", "Living"],
      ["comedor", "Comedor"],
      ["cocina", "Cocina"],
      ["comedor_diario", "Comedor diario"],
      ["suite", "Dormitorio en suite"],
      ["walk_in_closet", "Walk-in closet"],
      ["home_office", "Home office"],
      ["playroom", "Playroom"],
      ["pieza_servicio", "Dormitorio de servicio"],
      ["bano_visita", "Baño de visita"],
      ["logia", "Logia"],
      ["mansarda", "Mansarda"],
      ["sotano", "Sótano"],
      ["segundo_nivel", "Segundo nivel"],
      ["living_juntos", "Living (juntos)"],
      ["living_separado", "Living (separados)"],
      ["comedor_separado", "Comedor (separado)"],
      ["despensa", "Despensa"],
      ["bano_extractor", "Baño con extractor"],
      ["proteccion_ventanas", "Protección de ventanas"],
      ["estudio", "Estudio"],
    ],
  },
  {
    label: "Exterior",
    items: [
      ["balcon", "Balcón"],
      ["terraza", "Terraza"],
      ["patio", "Patio"],
      ["jardin", "Jardín"],
      ["parrilla", "Parrilla"],
      ["quincho", "Quincho"],
      ["piscina", "Piscina"],
      ["jacuzzi", "Jacuzzi"],
      ["rooftop", "Rooftop"],
      ["bodega", "Bodega"],
      ["garage", "Garaje"],
    ],
  },
  {
    label: "Equipamiento y climatización",
    items: [
      ["aire_acondicionado", "Aire acondicionado"],
      ["caldera", "Caldera"],
      ["calefaccion", "Calefacción"],
      ["chimenea", "Chimenea"],
      ["closets", "Clósets"],
      ["cocina_equipada", "Cocina equipada"],
      ["refrigerador", "Refrigerador"],
      ["conexion_lavadora", "Conexión a lavarropas"],
      ["panel_termico", "Panel térmico"],
    ],
  },
  {
    label: "Seguridad",
    items: [
      ["alarma", "Alarma"],
      ["porton_automatico", "Portón automático"],
      ["acceso_controlado", "Acceso controlado"],
      ["sistema_incendios", "Sistema contra incendios"],
    ],
  },
  {
    label: "Edificio y condominio",
    items: [
      ["condominio", "En condominio"],
      ["condominio_cerrado", "Condominio cerrado"],
      ["ascensor", "Ascensor"],
      ["conserjeria", "Conserjería"],
      ["recepcion", "Recepción"],
      ["business_center", "Business center"],
      ["bicicletero", "Bicicletero"],
      ["estacionamiento_visitas", "Estacionamiento de visitas"],
      ["gimnasio", "Gimnasio"],
      ["sauna", "Sauna"],
      ["solarium", "Solárium"],
      ["sala_fiestas", "Salón de fiestas"],
      ["sala_eventos", "Salón de eventos"],
      ["sala_multiuso", "Sala multiuso"],
      ["sala_juegos", "Sala de juegos"],
      ["cine", "Área de cine"],
      ["juegos_infantiles", "Área de juegos infantiles"],
      ["areas_verdes", "Área verde"],
      ["lavanderia", "Lavandería"],
      ["rampa_accesible", "Rampa para silla de ruedas"],
    ],
  },
  {
    label: "Canchas",
    items: [
      ["cancha_tenis", "Cancha de tenis"],
      ["cancha_basquetbol", "Cancha de básquetbol"],
      ["cancha_futbol", "Cancha de fútbol"],
      ["cancha_multiuso", "Cancha polideportiva"],
      ["cancha_padel", "Cancha de pádel"],
    ],
  },
  {
    label: "Servicios",
    items: [
      ["agua", "Agua corriente"],
      ["agua_caliente", "Agua caliente"],
      ["electricidad", "Electricidad"],
      ["gas", "Gas natural"],
      ["alcantarillado", "Alcantarillado"],
      ["internet", "Acceso a internet"],
      ["linea_telefonica", "Línea telefónica"],
      ["encargado", "Encargado"],
      ["generador", "Generador eléctrico"],
      ["energia_solar", "Con energía solar"],
      ["cisterna", "Cisterna"],
    ],
  },
  {
    label: "Oficinas y locales comerciales",
    items: [
      ["area_comedor", "Área de comedor"],
      ["sala_juntas", "Sala de juntas"],
      ["lobby", "Lobby"],
      ["valet_parking", "Valet parking"],
      ["kitchenette", "Kitchenette"],
      ["probador", "Probador"],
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

/**
 * Superficie legible. Con `unit` se respeta la unidad elegida en la ficha; sin ella, hectareas desde
 * 1 ha y metros cuadrados por debajo.
 */
export function formatArea(m2: number, unit?: "m2" | "ha"): string {
  if (unit === "ha")
    return `${(m2 / 10_000).toLocaleString("es-CL", { maximumFractionDigits: 4 })} ha`;
  if (unit === "m2") return `${m2.toLocaleString("es-CL", { maximumFractionDigits: 2 })} m²`;
  if (m2 >= 10_000)
    return `${(m2 / 10_000).toLocaleString("es-CL", { maximumFractionDigits: 2 })} ha`;
  return `${m2.toLocaleString("es-CL", { maximumFractionDigits: 0 })} m²`;
}
