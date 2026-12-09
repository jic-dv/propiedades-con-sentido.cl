import type { Database, Json } from "@/types/database";
import { FEATURE_KEYS, isFeatureKey, readAttributes, readFeatures } from "./features";
import { AREA_UNITS, ORIENTATIONS, SECURITY_TO_FEATURE, SECURITY_TYPES } from "./options";
import {
  AREA_KEYS,
  emptyPayload,
  parsePercent,
  type PropertyPayload,
  type PropertyPayloadParsed,
} from "./payload";

type PropertyInsert = Database["public"]["Tables"]["properties"]["Insert"];

/** Columnas de la propiedad a partir del payload validado. No incluye slug ni propietario. */
export function toRow(p: PropertyPayloadParsed): Omit<PropertyInsert, "slug" | "owner_id"> {
  const { main, characteristics: c, location: l } = p;
  const characteristics: Record<string, Json> = {};
  if (c.parkingCoverage) characteristics.parking_coverage = c.parkingCoverage;
  if (c.terraces !== null) characteristics.terraces = c.terraces;
  if (c.terraceM2 !== null) characteristics.terrace_m2 = c.terraceM2;
  if (c.usefulAreaM2 !== null) characteristics.useful_m2 = c.usefulAreaM2;
  if (c.balconyM2 !== null) characteristics.balcony_m2 = c.balconyM2;
  if (c.commonAreaM2 !== null) characteristics.common_m2 = c.commonAreaM2;
  if (c.coveredAreaM2 !== null) characteristics.covered_m2 = c.coveredAreaM2;
  if (c.uncoveredAreaM2 !== null) characteristics.uncovered_m2 = c.uncoveredAreaM2;
  const units = Object.fromEntries(Object.entries(c.areaUnits).filter(([, u]) => u === "ha"));
  if (Object.keys(units).length) characteristics.area_units = units;
  if (c.rooms !== null) characteristics.rooms = c.rooms;
  if (c.serviceBathrooms !== null) characteristics.service_bathrooms = c.serviceBathrooms;
  if (c.buildingFloors !== null) characteristics.building_floors = c.buildingFloors;
  if (c.unitName) characteristics.unit_name = c.unitName;
  if (c.sector) characteristics.sector = c.sector;
  if (c.block) characteristics.block = c.block;
  if (c.storageRoll) characteristics.storage_roll = c.storageRoll;
  if (c.parkingRoll) characteristics.parking_roll = c.parkingRoll;
  if (c.condition) characteristics.condition = c.condition;
  if (c.floorNumber !== null) characteristics.floor_number = c.floorNumber;
  if (c.unitsPerFloor !== null) characteristics.units_per_floor = c.unitsPerFloor;
  if (c.kitchenType) characteristics.kitchen_type = c.kitchenType;
  if (c.heatingType) characteristics.heating_type = c.heatingType;
  if (c.houseType) characteristics.house_type = c.houseType;
  if (c.securityTypes.length) characteristics.security_types = [...new Set(c.securityTypes)];

  return {
    status: p.status,
    title: main.title,
    description: main.description,
    operation: main.operation,
    type: main.type,
    currency: main.currency,
    price: main.price,
    customer_id: main.customerId,
    highlighted: main.highlighted,
    exclusive: main.exclusive,
    cowork: main.cowork,
    // El porcentaje solo aplica al arriendo con administracion.
    admin_fee_pct:
      main.operation === "arriendo_administracion" && main.adminFeePct
        ? parsePercent(main.adminFeePct)
        : null,
    common_expenses: main.commonExpenses,
    common_expenses_currency: main.commonExpensesCurrency,
    observations: main.observations,
    // El periodo solo aplica al arriendo temporal.
    available_from: main.operation === "arriendo_temporal" ? main.availableFrom : null,
    available_to: main.operation === "arriendo_temporal" ? main.availableTo : null,
    built_area_m2: c.builtAreaM2,
    land_area_m2: c.landAreaM2,
    bedrooms: c.bedrooms,
    bathrooms: c.bathrooms,
    parking_spots: c.parkingSpots,
    storage_units: c.storageUnits,
    floors: c.floors,
    orientation: c.orientation,
    year_built: c.yearBuilt,
    cadastral_roll: c.cadastralRoll,
    features: Object.fromEntries([...new Set(c.amenities)].map((k) => [k, true] as const)),
    attributes: c.extras,
    characteristics,
    commune_id: l.communeId,
    address: l.street,
    address_number: l.number,
    address_letter: l.letter,
    location_reference: l.reference,
    latitude: l.latitude,
    longitude: l.longitude,
  };
}

type PropertyRow = Database["public"]["Tables"]["properties"]["Row"];
export type PropertyRowWithRegion = PropertyRow & { commune: { region_id: number } | null };

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown) => (typeof v === "string" ? v : null);
const numOf = (v: unknown) => (typeof v === "number" ? v : null);

// Los datos anteriores guardaban el nombre completo ("Norte"): se llevan a su codigo.
const LEGACY_ORIENTATION: Record<string, string> = {
  norte: "N",
  noreste: "NE",
  este: "E",
  sureste: "SE",
  sur: "S",
  suroeste: "SO",
  oeste: "O",
  noroeste: "NO",
};
function orientationCode(v: string | null): string | null {
  if (!v) return null;
  if (ORIENTATIONS.some((o) => o.value === v)) return v;
  return LEGACY_ORIENTATION[v.trim().toLowerCase()] ?? null;
}

/** Payload para precargar el formulario de edicion. Lo desconocido se descarta o queda vacio. */
export function fromRow(row: PropertyRowWithRegion): PropertyPayload {
  const base = emptyPayload();
  const ch = obj(row.characteristics);
  const savedSecurity = Array.isArray(ch.security_types)
    ? ch.security_types.filter((v): v is string => typeof v === "string")
    : [];
  // Alarma, acceso controlado y sistema contra incendios ahora son amenidades.
  const security = savedSecurity.filter((v) => SECURITY_TYPES.some((o) => o.value === v));
  const movedToFeatures = savedSecurity
    .map((v) => SECURITY_TO_FEATURE[v])
    .filter((k): k is string => k !== undefined && isFeatureKey(k));
  const units = obj(ch.area_units);
  const areaUnits = Object.fromEntries(
    AREA_KEYS.flatMap((k) =>
      AREA_UNITS.some((u) => u.value === units[k]) ? [[k, units[k] as "m2" | "ha"]] : [],
    ),
  );
  const fee = row.admin_fee_pct === null ? null : Number(row.admin_fee_pct);

  return {
    status: row.status,
    main: {
      customerId: row.customer_id,
      operation: row.operation,
      type: (row.type === "campo"
        ? "agricola"
        : row.type === "local"
          ? "local_comercial"
          : row.type) as PropertyPayload["main"]["type"],
      currency: row.currency,
      price: Number(row.price),
      title: row.title,
      description: row.description,
      exclusive: row.exclusive,
      cowork: row.cowork,
      adminFeePct: fee === null ? null : String(fee).replace(".", ","),
      commonExpenses: row.common_expenses === null ? null : Number(row.common_expenses),
      commonExpensesCurrency: row.common_expenses_currency === "UF" ? "UF" : "CLP",
      highlighted: row.highlighted,
      observations: row.observations,
      availableFrom: row.available_from,
      availableTo: row.available_to,
    },
    characteristics: {
      ...base.characteristics,
      builtAreaM2: row.built_area_m2 === null ? null : Number(row.built_area_m2),
      landAreaM2: row.land_area_m2 === null ? null : Number(row.land_area_m2),
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      parkingSpots: row.parking_spots,
      storageUnits: row.storage_units,
      floors: row.floors,
      orientation: orientationCode(
        row.orientation,
      ) as PropertyPayload["characteristics"]["orientation"],
      yearBuilt: row.year_built,
      cadastralRoll: row.cadastral_roll,
      usefulAreaM2: numOf(ch.useful_m2),
      balconyM2: numOf(ch.balcony_m2),
      commonAreaM2: numOf(ch.common_m2),
      coveredAreaM2: numOf(ch.covered_m2),
      uncoveredAreaM2: numOf(ch.uncovered_m2),
      areaUnits,
      rooms: numOf(ch.rooms),
      serviceBathrooms: numOf(ch.service_bathrooms),
      buildingFloors: numOf(ch.building_floors),
      unitName: str(ch.unit_name),
      sector: str(ch.sector),
      block: str(ch.block),
      storageRoll: str(ch.storage_roll),
      parkingRoll: str(ch.parking_roll),
      condition: str(ch.condition) as PropertyPayload["characteristics"]["condition"],
      parkingCoverage: str(
        ch.parking_coverage,
      ) as PropertyPayload["characteristics"]["parkingCoverage"],
      terraces: typeof ch.terraces === "number" ? ch.terraces : null,
      terraceM2: typeof ch.terrace_m2 === "number" ? ch.terrace_m2 : null,
      floorNumber: typeof ch.floor_number === "number" ? ch.floor_number : null,
      unitsPerFloor: typeof ch.units_per_floor === "number" ? ch.units_per_floor : null,
      kitchenType: str(ch.kitchen_type) as PropertyPayload["characteristics"]["kitchenType"],
      heatingType: str(ch.heating_type) as PropertyPayload["characteristics"]["heatingType"],
      houseType: str(ch.house_type) as PropertyPayload["characteristics"]["houseType"],
      securityTypes: security as PropertyPayload["characteristics"]["securityTypes"],
      amenities: [...new Set([...readFeatures(row.features), ...movedToFeatures])].filter(
        (k): k is (typeof FEATURE_KEYS)[number] => FEATURE_KEYS.includes(k as never),
      ),
      extras: readAttributes(row.attributes),
    },
    location: {
      country: "Chile",
      regionId: row.commune?.region_id ?? null,
      communeId: row.commune_id,
      street: row.address,
      number: row.address_number,
      letter: row.address_letter,
      reference: row.location_reference,
      latitude: row.latitude === null ? null : Number(row.latitude),
      longitude: row.longitude === null ? null : Number(row.longitude),
    },
  };
}
