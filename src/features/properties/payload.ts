import "@/shared/lib/zod-es";
import { z } from "zod";
import {
  currencies,
  operations,
  propertyStatuses,
  propertyTypes,
  storedCurrencies,
} from "./constants";
import { FEATURE_KEYS, type Attribute } from "./features";
import {
  ACQUISITION_TYPES,
  APARTMENT_TYPES,
  AREA_UNITS,
  CONDITIONS,
  GAS_TYPES,
  HEATING_TYPES,
  HOT_WATER_TYPES,
  HOUSE_TYPES,
  KITCHEN_TYPES,
  ORIENTATIONS,
  PARKING_COVERAGE,
  SECURITY_TYPES,
  WINDOW_TYPES,
} from "./options";

// Estructura unica de una propiedad, ordenada por los pasos de la creacion. Es lo que el formulario envia
// al servidor (JSON) y lo que se valida antes de guardar; `mapping.ts` la traduce a columnas.

const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as [T[number]["value"], ...T[number]["value"][]];

const int = (min: number, max: number) =>
  z
    .number("Ingresa un número válido")
    .int("Escribe un número entero, sin decimales")
    .min(min, `El valor mínimo es ${min}`)
    .max(max, `El valor máximo es ${max.toLocaleString("es-CL")}`);
const area = (max: number) =>
  z
    .number("Ingresa un número válido")
    .positive("Debe ser mayor que 0")
    .max(max, `El máximo es ${max.toLocaleString("es-CL")} m²`)
    .nullable();
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v))
    .nullable();
/** Porcentaje escrito por la persona: solo digitos y un separador decimal (punto o coma). */
export const PERCENT_PATTERN = /^\d{1,3}([.,]\d{1,2})?$/;
export function parsePercent(raw: string): number | null {
  const t = raw.trim();
  if (!PERCENT_PATTERN.test(t)) return null;
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) && n <= 100 ? n : null;
}

const money = z
  .number("Ingresa un número válido")
  .min(0, "No puede ser negativo")
  .max(99_999_999_999, "Monto demasiado alto")
  .nullable();

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida")
  .nullable();

/** Paso 1: informacion principal. */
export const mainSchema = z
  .object({
    customerId: z.uuid("Cliente no válido").nullable(),
    operation: z.enum(operations, "Elige la operación"),
    type: z.enum(propertyTypes, "Elige el tipo de inmueble"),
    currency: z.enum(storedCurrencies),
    price: z
      .number("Ingresa un precio")
      .min(0, "No puede ser negativo")
      .max(99_999_999_999, "Precio demasiado alto"),
    title: z.string().trim().min(5, "Mínimo 5 caracteres").max(140, "Máximo 140 caracteres"),
    description: z.string().trim().max(10_000, "Máximo 10.000 caracteres"),
    exclusive: z.boolean(),
    cowork: z.boolean(),
    // Texto tal como lo escribe la persona ("8,5"); se valida y se convierte al guardar.
    adminFeePct: z.string().trim().max(10).nullable(),
    commonExpenses: z
      .number("Ingresa un número válido")
      .min(0, "No puede ser negativo")
      .max(1_000_000_000, "Monto demasiado alto")
      .nullable(),
    commonExpensesCurrency: z.enum(currencies),
    // Comisión acordada con el vendedor (%). Interna.
    commissionPct: z.string().trim().max(10).nullable(),
    // Deudas y pagos. Solo las contribuciones se publican.
    contributions: money,
    acquisitionYear: int(1800, 2200).nullable(),
    acquisitionMethod: z.enum(values(ACQUISITION_TYPES)).nullable(),
    bankDebt: money,
    bankDebtCurrency: z.enum(currencies),
    debtInstitution: text(120),
    requiresGuarantor: z.boolean(),
    // Gestión interna.
    hasSign: z.boolean(),
    keysInOffice: z.boolean(),
    highlighted: z.boolean(),
    observations: text(2000),
    availableFrom: isoDate,
    availableTo: isoDate,
  })
  .superRefine((v, ctx) => {
    if (v.operation === "arriendo_administracion") {
      const raw = v.adminFeePct ?? "";
      if (raw === "") {
        ctx.addIssue({
          code: "custom",
          path: ["adminFeePct"],
          message: "Ingresa el porcentaje de administración",
        });
      } else if (!/^[\d.,]+$/.test(raw)) {
        ctx.addIssue({
          code: "custom",
          path: ["adminFeePct"],
          message: "Usa solo números, con punto o coma para decimales",
        });
      } else if (parsePercent(raw) === null) {
        ctx.addIssue({
          code: "custom",
          path: ["adminFeePct"],
          message: "Debe ser un porcentaje entre 0 y 100, con hasta 2 decimales",
        });
      }
    }
    if (v.commissionPct && parsePercent(v.commissionPct) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["commissionPct"],
        message: "Debe ser un porcentaje entre 0 y 100, con hasta 2 decimales",
      });
    }
    if (
      v.commonExpenses !== null &&
      v.commonExpensesCurrency === "CLP" &&
      !Number.isInteger(v.commonExpenses)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["commonExpenses"],
        message: "En pesos no se admiten decimales",
      });
    }
    if (v.currency === "CLP" && !Number.isInteger(v.price)) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "En pesos no se admiten decimales",
      });
    }
    if (v.price <= 0) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Ingresa un precio" });
    }
    if (v.availableFrom && v.availableTo && v.availableTo < v.availableFrom) {
      ctx.addIssue({
        code: "custom",
        path: ["availableTo"],
        message: "Debe ser posterior al inicio",
      });
    }
  });

/** Paso 2: caracteristicas y amenidades. */
export const AREA_KEYS = [
  "built",
  "useful",
  "land",
  "balcony",
  "terrace",
  "common",
  "covered",
  "uncovered",
] as const;
export type AreaKey = (typeof AREA_KEYS)[number];

export const characteristicsSchema = z.object({
  // Superficies, siempre en m² (la unidad elegida solo cambia como se escriben y se muestran).
  builtAreaM2: area(1_000_000),
  usefulAreaM2: area(1_000_000),
  landAreaM2: area(100_000_000),
  balconyM2: area(100_000),
  terraceM2: area(100_000),
  commonAreaM2: area(10_000_000),
  coveredAreaM2: area(1_000_000),
  uncoveredAreaM2: area(100_000_000),
  areaUnits: z.partialRecord(z.enum(AREA_KEYS), z.enum(values(AREA_UNITS))),
  rooms: int(1, 11).nullable(),
  bedrooms: int(0, 50).nullable(),
  bathrooms: int(0, 50).nullable(),
  serviceBathrooms: int(1, 11).nullable(),
  parkingSpots: int(0, 50).nullable(),
  parkingCoverage: z.enum(values(PARKING_COVERAGE)).nullable(),
  storageUnits: int(0, 99).nullable(),
  terraces: int(0, 50).nullable(),
  floors: int(1, 200).nullable(),
  floorNumber: int(-6, 200).nullable(),
  buildingFloors: int(1, 51).nullable(),
  unitsPerFloor: int(1, 200).nullable(),
  unitName: text(60),
  sector: text(80),
  block: text(40),
  orientation: z.enum(values(ORIENTATIONS)).nullable(),
  condition: z.enum(values(CONDITIONS)).nullable(),
  yearBuilt: int(1800, 2200).nullable(),
  cadastralRoll: text(40),
  storageRoll: text(40),
  parkingRoll: text(40),
  kitchenType: z.enum(values(KITCHEN_TYPES)).nullable(),
  heatingType: z.enum(values(HEATING_TYPES)).nullable(),
  houseType: z.enum(values(HOUSE_TYPES)).nullable(),
  apartmentType: z.enum(values(APARTMENT_TYPES)).nullable(),
  suites: int(0, 50).nullable(),
  livingRooms: int(0, 50).nullable(),
  gasType: z.enum(values(GAS_TYPES)).nullable(),
  hotWaterType: z.enum(values(HOT_WATER_TYPES)).nullable(),
  windowType: z.enum(values(WINDOW_TYPES)).nullable(),
  securityTypes: z.array(z.enum(values(SECURITY_TYPES))).max(SECURITY_TYPES.length),
  amenities: z.array(z.enum(FEATURE_KEYS as [string, ...string[]])).max(FEATURE_KEYS.length),
  extras: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(200),
      }),
    )
    .max(40, "Máximo 40 datos adicionales"),
});

/** Paso 3: ubicacion. La direccion exacta y las coordenadas son privadas: la web publica no las muestra. */
export const locationSchema = z
  .object({
    country: z.literal("Chile"),
    regionId: z.number().int().positive("Elige la región").nullable(),
    communeId: z.number().int().positive("Elige la comuna").nullable(),
    street: text(200),
    number: text(20),
    letter: text(10),
    // Etapa, condominio y dirección completa son internos.
    stage: text(60),
    condominium: text(120),
    fullAddress: text(300),
    reference: text(200),
    latitude: z.number("Ingresa un número válido").min(-90).max(90).nullable(),
    longitude: z.number("Ingresa un número válido").min(-180).max(180).nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.regionId === null) {
      ctx.addIssue({ code: "custom", path: ["regionId"], message: "Elige la región" });
    }
    if (v.communeId === null) {
      ctx.addIssue({ code: "custom", path: ["communeId"], message: "Elige la comuna" });
    }
    if ((v.latitude === null) !== (v.longitude === null)) {
      ctx.addIssue({ code: "custom", path: ["latitude"], message: "Marca el punto en el mapa" });
    }
  });

export const propertyPayloadSchema = z.object({
  status: z.enum(propertyStatuses),
  main: mainSchema,
  characteristics: characteristicsSchema,
  location: locationSchema,
});

export type MainInput = z.input<typeof mainSchema>;
export type CharacteristicsInput = z.input<typeof characteristicsSchema>;
export type LocationInput = z.input<typeof locationSchema>;
export type PropertyPayload = {
  status: (typeof propertyStatuses)[number];
  main: MainInput;
  characteristics: CharacteristicsInput & { extras: Attribute[] };
  location: LocationInput;
};
export type PropertyPayloadParsed = z.output<typeof propertyPayloadSchema>;

export const STEP_KEYS = ["main", "characteristics", "location"] as const;
export type StepKey = (typeof STEP_KEYS)[number];

/** Una propiedad nueva nace activa si quien la crea puede publicar; si no, como borrador. */
export function emptyPayload(canPublish = false): PropertyPayload {
  return {
    status: canPublish ? "publicada" : "borrador",
    main: {
      customerId: null,
      operation: "venta",
      type: "casa",
      currency: "CLP",
      price: 0,
      title: "",
      description: "",
      exclusive: false,
      cowork: false,
      adminFeePct: null,
      commonExpenses: null,
      commonExpensesCurrency: "CLP",
      commissionPct: null,
      contributions: null,
      acquisitionYear: null,
      acquisitionMethod: null,
      bankDebt: null,
      bankDebtCurrency: "UF",
      debtInstitution: null,
      requiresGuarantor: false,
      hasSign: false,
      keysInOffice: false,
      highlighted: false,
      observations: null,
      availableFrom: null,
      availableTo: null,
    },
    characteristics: {
      builtAreaM2: null,
      usefulAreaM2: null,
      landAreaM2: null,
      balconyM2: null,
      terraceM2: null,
      commonAreaM2: null,
      coveredAreaM2: null,
      uncoveredAreaM2: null,
      areaUnits: {},
      rooms: null,
      bedrooms: null,
      bathrooms: null,
      serviceBathrooms: null,
      parkingSpots: null,
      parkingCoverage: null,
      storageUnits: null,
      terraces: null,
      floors: null,
      floorNumber: null,
      buildingFloors: null,
      unitsPerFloor: null,
      unitName: null,
      sector: null,
      block: null,
      orientation: null,
      condition: null,
      yearBuilt: null,
      cadastralRoll: null,
      storageRoll: null,
      parkingRoll: null,
      kitchenType: null,
      heatingType: null,
      houseType: null,
      apartmentType: null,
      suites: null,
      livingRooms: null,
      gasType: null,
      hotWaterType: null,
      windowType: null,
      securityTypes: [],
      amenities: [],
      extras: [],
    },
    location: {
      country: "Chile",
      regionId: null,
      communeId: null,
      street: null,
      number: null,
      letter: null,
      stage: null,
      condominium: null,
      fullAddress: null,
      reference: null,
      latitude: null,
      longitude: null,
    },
  };
}

/** Errores por ruta ("main.price") para mostrarlos junto a cada campo. */
export function issuesByPath(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** Valida un paso y devuelve sus errores con la ruta completa, o null si esta bien. */
export function validateStep(
  step: StepKey,
  payload: PropertyPayload,
): Record<string, string[]> | null {
  const schema =
    step === "main"
      ? mainSchema
      : step === "characteristics"
        ? characteristicsSchema
        : locationSchema;
  const result = schema.safeParse(payload[step]);
  if (result.success) return null;
  const raw = issuesByPath(result.error);
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [`${step}.${k}`, v]));
}
