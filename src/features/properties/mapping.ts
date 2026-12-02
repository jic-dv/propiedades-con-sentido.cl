import type { Database, Json } from "@/types/database";
import { FEATURE_KEYS, readAttributes, readFeatures } from "./features";
import { ORIENTATIONS } from "./options";
import { emptyPayload, type PropertyPayload, type PropertyPayloadParsed } from "./payload";

type PropertyInsert = Database["public"]["Tables"]["properties"]["Insert"];

/** Columnas de la propiedad a partir del payload validado. No incluye slug ni propietario. */
export function toRow(p: PropertyPayloadParsed): Omit<PropertyInsert, "slug" | "owner_id"> {
  const { main, characteristics: c, location: l } = p;
  const characteristics: Record<string, Json> = {};
  if (c.parkingCoverage) characteristics.parking_coverage = c.parkingCoverage;
  if (c.terraces !== null) characteristics.terraces = c.terraces;
  if (c.terraceM2 !== null) characteristics.terrace_m2 = c.terraceM2;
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
    common_expenses_clp: c.commonExpensesClp,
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
  const security = Array.isArray(ch.security_types)
    ? ch.security_types.filter((v): v is string => typeof v === "string")
    : [];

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
      commonExpensesClp: row.common_expenses_clp,
      cadastralRoll: row.cadastral_roll,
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
      amenities: readFeatures(row.features).filter((k) => FEATURE_KEYS.includes(k)),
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
