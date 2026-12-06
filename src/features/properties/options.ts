// Opciones de los selectores de la ficha de una propiedad. Lo que se guarda es el valor (clave estable);
// la etiqueta es solo para mostrar.

export type Option<V extends string = string> = { value: V; label: string };

const opts = <V extends string>(list: readonly (readonly [V, string])[]): Option<V>[] =>
  list.map(([value, label]) => ({ value, label }));

export const ORIENTATIONS = opts([
  ["N", "Norte (N)"],
  ["NE", "Noreste (NE)"],
  ["E", "Este (E)"],
  ["SE", "Sureste (SE)"],
  ["S", "Sur (S)"],
  ["SO", "Suroeste (SO)"],
  ["O", "Oeste (O)"],
  ["NO", "Noroeste (NO)"],
]);

export const KITCHEN_TYPES = opts([
  ["americana", "Americana (abierta)"],
  ["cerrada", "Cerrada"],
  ["tradicional", "Tradicional"],
  ["integrada", "Integrada al living"],
  ["isla", "Con isla"],
  ["kitchenette", "Kitchenette"],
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
]);

export const HOUSE_TYPES = opts([
  ["casa", "Casa"],
  ["duplex", "Dúplex"],
  ["chalet", "Chalet"],
  ["triplex", "Tríplex"],
  ["ph", "PH"],
  ["cabana", "Cabaña"],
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
  security: (v: string | null | undefined) => labelOf(SECURITY_TYPES, v),
  parking: (v: string | null | undefined) => labelOf(PARKING_COVERAGE, v),
  condition: (v: string | null | undefined) => labelOf(CONDITIONS, v),
};
