// Opciones de los selectores de la ficha de una propiedad. Lo que se guarda es el valor (clave estable);
// la etiqueta es solo para mostrar.

export type Option<V extends string = string> = { value: V; label: string };

const opts = <V extends string>(list: readonly (readonly [V, string])[]): Option<V>[] =>
  list.map(([value, label]) => ({ value, label }));

export const ORIENTATIONS = opts([
  ["N", "Norte"],
  ["NE", "Nororiente (Noreste)"],
  ["E", "Oriente (Este)"],
  ["SE", "Suroriente (Sureste)"],
  ["S", "Sur"],
  ["SO", "Surponiente (Suroeste)"],
  ["O", "Poniente (Oeste)"],
  ["NO", "Norponiente (Noroeste)"],
  ["N-S", "Norte y sur"],
  ["E-O", "Oriente y poniente"],
  ["N-E", "Norte y oriente"],
  ["N-O", "Norte y poniente"],
  ["S-E", "Sur y oriente"],
  ["S-O", "Sur y poniente"],
  ["NE-SO", "Nororiente y surponiente"],
  ["NO-SE", "Norponiente y suroriente"],
  ["todas", "Todas las orientaciones"],
]);

export const KITCHEN_TYPES = opts([
  ["americana", "Americana (abierta)"],
  ["cerrada", "Cerrada"],
  ["tradicional", "Tradicional"],
  ["integrada", "Integrada al living"],
  ["isla", "Con isla"],
  ["kitchenette", "Kitchenette"],
  ["abierta", "Abierta"],
  ["semiabierta", "Semiabierta"],
]);

export const HEATING_TYPES = opts([
  ["gas", "Gas"],
  ["parafina", "Parafina"],
  ["lena", "Leña"],
  ["pellet", "Pellet"],
  ["electrica", "Eléctrica"],
  ["central", "Central"],
  ["losa_radiante", "Losa radiante"],
  ["bomba_calor", "Bomba de calor"],
  ["radiadores", "Radiadores"],
  ["aire_acondicionado", "Aire acondicionado"],
  ["sin_calefaccion", "Sin calefacción"],
]);

export const HOUSE_TYPES = opts([
  ["casa", "Tradicional"],
  ["duplex", "Dúplex"],
  ["triplex", "Tríplex"],
  ["chalet", "Chalet"],
  ["cabana", "Cabaña"],
  ["loft", "Loft"],
  ["mariposa", "Mariposa"],
  ["ph", "Penthouse"],
]);

/** La primera opción es la que se toma por defecto en un departamento. */
export const APARTMENT_TYPES = opts([
  ["tradicional", "Tradicional"],
  ["duplex", "Dúplex"],
  ["triplex", "Tríplex"],
  ["loft", "Loft"],
  ["penthouse", "Penthouse"],
  ["penthouse_duplex", "Penthouse dúplex"],
  ["penthouse_triplex", "Penthouse tríplex"],
  ["un_ambiente", "Un ambiente"],
  ["mariposa", "Mariposa"],
]);

export const GAS_TYPES = opts([
  ["natural", "Gas natural"],
  ["licuado_balon", "Gas licuado (balón)"],
  ["licuado_estanque", "Gas licuado (estanque)"],
  ["sin_gas", "Sin gas"],
]);

export const HOT_WATER_TYPES = opts([
  ["calefont", "Calefont"],
  ["caldera_central", "Caldera central"],
  ["termo_electrico", "Termo eléctrico"],
  ["termo_gas", "Termo a gas"],
  ["panel_solar", "Panel solar"],
  ["bomba_calor", "Bomba de calor"],
]);

export const WINDOW_TYPES = opts([
  ["pvc_termopanel", "PVC con termopanel"],
  ["pvc", "PVC"],
  ["aluminio_termopanel", "Aluminio con termopanel"],
  ["aluminio", "Aluminio"],
  ["madera", "Madera"],
  ["fierro", "Fierro"],
]);

export const ACQUISITION_TYPES = opts([
  ["compraventa", "Compraventa"],
  ["herencia", "Herencia"],
  ["donacion", "Donación"],
  ["permuta", "Permuta"],
  ["subsidio", "Subsidio habitacional"],
  ["adjudicacion", "Adjudicación"],
  ["otra", "Otra"],
]);

export const SECURITY_TYPES = opts([
  ["recepcion", "Recepción"],
  ["conserjeria_24h", "Conserjería 24 horas"],
  ["camaras", "Cámaras de seguridad"],
  ["acceso_codigo", "Acceso con código"],
  ["malla_seguridad", "Malla de seguridad"],
  ["guardia", "Guardia"],
  ["cerco_electrico", "Cerco eléctrico"],
]);

/**
 * Valores de seguridad que ahora son amenidades (switches): las propiedades antiguas que los tenian en
 * "Tipo de seguridad" los pasan a sus amenidades al editarse.
 */
export const SECURITY_TO_FEATURE: Record<string, string> = {
  alarma: "alarma",
  acceso_controlado: "acceso_controlado",
  control_incendios: "sistema_incendios",
};

export const PARKING_COVERAGE = opts([
  ["techado", "Techado"],
  ["subterraneo", "Subterráneo"],
  ["semitechado", "Semitechado"],
  ["descubierto", "Descubierto"],
  ["plataforma", "Plataforma"],
]);

export const CONDITIONS = opts([
  ["regular", "Regular"],
  ["bueno", "Bueno"],
  ["excelente", "Excelente"],
  ["reciclado", "Reciclado"],
  ["necesita_renovacion", "Necesita renovación"],
]);

export const AREA_UNITS = opts([
  ["m2", "m²"],
  ["ha", "ha"],
]);
export type AreaUnit = (typeof AREA_UNITS)[number]["value"];

/** Valor que representa "Más de N" en los selectores de cantidad (se guarda como N + 1). */
export const MORE = 11;
/** 1 a 10 y "Más de 10" (guardado como 11). */
export const COUNT_PLUS_OPTIONS: Option[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  { value: String(MORE), label: "Más de 10" },
];
/** Cantidad legible: 11 o mas se muestra como "Más de 10". */
export function countLabel(n: number | null | undefined): string | null {
  if (n === null || n === undefined) return null;
  return n >= MORE ? "Más de 10" : String(n);
}

/** Piso de la unidad: 1 a 35 y subterraneos del -1 al -6. */
export const UNIT_FLOOR_OPTIONS: Option[] = [
  ...Array.from({ length: 35 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  ...Array.from({ length: 6 }, (_, i) => ({
    value: String(-(i + 1)),
    label: `${-(i + 1)} (subterráneo)`,
  })),
];

/** Pisos del edificio: 1 a 50 y "Más de 50" (guardado como 51). */
export const BUILDING_FLOORS_MORE = 51;
export const BUILDING_FLOOR_OPTIONS: Option[] = [
  ...Array.from({ length: 50 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  { value: String(BUILDING_FLOORS_MORE), label: "Más de 50" },
];

/** 0 a 10; "0" en dormitorios es un estudio. */
export const COUNT_OPTIONS: Option[] = Array.from({ length: 11 }, (_, i) => ({
  value: String(i),
  label: String(i),
}));
export const BEDROOM_OPTIONS: Option[] = COUNT_OPTIONS.map((o) =>
  o.value === "0" ? { value: "0", label: "Estudio (0)" } : o,
);
export const FLOOR_COUNT_OPTIONS: Option[] = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

const labelOf = (list: Option[], value: string | null | undefined): string | null =>
  list.find((o) => o.value === value)?.label ?? null;

export const optionLabel = {
  orientation: (v: string | null | undefined) =>
    // Los datos anteriores guardaban el nombre completo ("Norte"): se muestra tal cual.
    labelOf(ORIENTATIONS, v) ?? (v ? v : null),
  kitchen: (v: string | null | undefined) => labelOf(KITCHEN_TYPES, v),
  heating: (v: string | null | undefined) => labelOf(HEATING_TYPES, v),
  house: (v: string | null | undefined) => labelOf(HOUSE_TYPES, v),
  apartment: (v: string | null | undefined) => labelOf(APARTMENT_TYPES, v),
  gas: (v: string | null | undefined) => labelOf(GAS_TYPES, v),
  hotWater: (v: string | null | undefined) => labelOf(HOT_WATER_TYPES, v),
  windows: (v: string | null | undefined) => labelOf(WINDOW_TYPES, v),
  acquisition: (v: string | null | undefined) => labelOf(ACQUISITION_TYPES, v),
  security: (v: string | null | undefined) => labelOf(SECURITY_TYPES, v),
  parking: (v: string | null | undefined) => labelOf(PARKING_COVERAGE, v),
  condition: (v: string | null | undefined) => labelOf(CONDITIONS, v),
};
