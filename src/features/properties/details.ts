import { formatArea } from "./features";
import { BUILDING_FLOORS_MORE, countLabel, optionLabel, type AreaUnit } from "./options";
import { areaSummaryOf } from "./areas";
import type { AreaKey } from "./payload";

// Filas de detalle de una propiedad ("Etiqueta", "valor") a partir de sus columnas y del jsonb
// `characteristics`. Las usan la ficha publica y la ficha imprimible del panel; los datos internos
// (nombre de la unidad y roles de bodega y estacionamiento) solo salen con `includePrivate`.

export type DetailSource = {
  /** Tipo de inmueble: solo en departamentos se suma util + terraza. */
  type?: string;
  built_area_m2: number | null;
  land_area_m2: number | null;
  storage_units: number | null;
  floors: number | null;
  year_built: number | null;
  orientation: string | null;
  cadastral_roll: string | null;
  characteristics: unknown;
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const num = (v: unknown) => (typeof v === "number" ? v : null);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

/** Unidad elegida para cada superficie (m² si no se eligio). */
export function areaUnits(characteristics: unknown): Partial<Record<AreaKey, AreaUnit>> {
  const u = obj(obj(characteristics).area_units);
  return Object.fromEntries(
    Object.entries(u).filter(([, v]) => v === "m2" || v === "ha"),
  ) as Partial<Record<AreaKey, AreaUnit>>;
}

export function detailRows(
  p: DetailSource,
  { includePrivate = false }: { includePrivate?: boolean } = {},
): [string, string][] {
  const ch = obj(p.characteristics);
  const units = areaUnits(p.characteristics);
  const area = (m2: number | null, key: AreaKey) =>
    m2 === null ? null : formatArea(Number(m2), units[key]);
  const { total } = areaSummaryOf(p.type ?? "", p.characteristics);
  const buildingFloors = num(ch.building_floors);
  const security = Array.isArray(ch.security_types)
    ? ch.security_types
        .map((s) => optionLabel.security(typeof s === "string" ? s : null))
        .filter(Boolean)
        .join(", ")
    : null;

  const rows: [string, string | null][] = [
    ["Ambientes", countLabel(num(ch.rooms))],
    ["Baños de servicio", countLabel(num(ch.service_bathrooms))],
    ["Bodegas", p.storage_units !== null ? String(p.storage_units) : null],
    ["Pisos de la propiedad", p.floors !== null ? String(p.floors) : null],
    ["Piso", num(ch.floor_number) !== null ? String(ch.floor_number) : null],
    [
      "Pisos del edificio",
      buildingFloors === null
        ? null
        : buildingFloors >= BUILDING_FLOORS_MORE
          ? "Más de 50"
          : String(buildingFloors),
    ],
    [
      "Departamentos por piso",
      num(ch.units_per_floor) !== null ? String(ch.units_per_floor) : null,
    ],
    ...(includePrivate
      ? ([["Nombre de la unidad", str(ch.unit_name)]] as [string, string | null][])
      : []),
    ["Año de construcción", p.year_built !== null ? String(p.year_built) : null],
    ["Sector", str(ch.sector)],
    ["Manzana", str(ch.block)],
    ["Rol inmueble", p.cadastral_roll],
    ...(includePrivate
      ? ([
          ["Rol bodega", str(ch.storage_roll)],
          ["Rol estacionamiento", str(ch.parking_roll)],
        ] as [string, string | null][])
      : []),
    ["Superficie total construida", area(p.built_area_m2, "built")],
    ["Superficie útil", area(num(ch.useful_m2), "useful")],
    ["Superficie de terreno", area(p.land_area_m2, "land")],
    ["Superficie cubierta", area(num(ch.covered_m2), "covered")],
    ["Superficie descubierta", area(num(ch.uncovered_m2), "uncovered")],
    ["Superficie balcón", area(num(ch.balcony_m2), "balcony")],
    ["Superficie terraza", area(num(ch.terrace_m2), "terrace")],
    ["Superficie útil + terraza", total === null ? null : formatArea(total, "m2")],
    ["Superficie espacios comunes", area(num(ch.common_m2), "common")],
    ["Condición", optionLabel.condition(str(ch.condition))],
    ["Orientación", optionLabel.orientation(p.orientation)],
    ["Cobertura estacionamiento", optionLabel.parking(str(ch.parking_coverage))],
    ["Tipo de cocina", optionLabel.kitchen(str(ch.kitchen_type))],
    ["Calefacción", optionLabel.heating(str(ch.heating_type))],
    ["Tipo de casa", optionLabel.house(str(ch.house_type))],
    ["Tipo de departamento", optionLabel.apartment(str(ch.apartment_type))],
    ["Suites", num(ch.suites) !== null ? String(ch.suites) : null],
    ["Salas de estar", num(ch.living_rooms) !== null ? String(ch.living_rooms) : null],
    ["Tipo de gas", optionLabel.gas(str(ch.gas_type))],
    ["Agua caliente", optionLabel.hotWater(str(ch.hot_water_type))],
    ["Tipo de ventanas", optionLabel.windows(str(ch.window_type))],
    [
      "Contribuciones",
      num(ch.contributions) !== null
        ? `$ ${Number(ch.contributions).toLocaleString("es-CL")}`
        : null,
    ],
    ["Seguridad", security || null],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}
