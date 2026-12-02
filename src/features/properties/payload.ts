import "@/shared/lib/zod-es";
import { z } from "zod";
import { operations, propertyStatuses, propertyTypes, storedCurrencies } from "./constants";
import { FEATURE_KEYS, type Attribute } from "./features";
import {
  HEATING_TYPES,
  HOUSE_TYPES,
  KITCHEN_TYPES,
  ORIENTATIONS,
  PARKING_COVERAGE,
  SECURITY_TYPES,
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
    highlighted: z.boolean(),
    observations: text(2000),
    availableFrom: isoDate,
    availableTo: isoDate,
  })
  .superRefine((v, ctx) => {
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
export const characteristicsSchema = z.object({
  builtAreaM2: area(1_000_000),
  landAreaM2: area(100_000_000),
  bedrooms: int(0, 50).nullable(),
  bathrooms: int(0, 50).nullable(),
  parkingSpots: int(0, 50).nullable(),
  parkingCoverage: z.enum(values(PARKING_COVERAGE)).nullable(),
  storageUnits: int(0, 50).nullable(),
  terraces: int(0, 50).nullable(),
  terraceM2: area(100_000),
  floors: int(1, 200).nullable(),
  floorNumber: int(0, 200).nullable(),
  unitsPerFloor: int(1, 200).nullable(),
  orientation: z.enum(values(ORIENTATIONS)).nullable(),
  yearBuilt: int(1800, 2200).nullable(),
  commonExpensesClp: int(0, 1_000_000_000).nullable(),
  cadastralRoll: text(40),
  kitchenType: z.enum(values(KITCHEN_TYPES)).nullable(),
  heatingType: z.enum(values(HEATING_TYPES)).nullable(),
  houseType: z.enum(values(HOUSE_TYPES)).nullable(),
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
      highlighted: false,
      observations: null,
      availableFrom: null,
      availableTo: null,
    },
    characteristics: {
      builtAreaM2: null,
      landAreaM2: null,
      bedrooms: null,
      bathrooms: null,
      parkingSpots: null,
      parkingCoverage: null,
      storageUnits: null,
      terraces: null,
      terraceM2: null,
      floors: null,
      floorNumber: null,
      unitsPerFloor: null,
      orientation: null,
      yearBuilt: null,
      commonExpensesClp: null,
      cadastralRoll: null,
      kitchenType: null,
      heatingType: null,
      houseType: null,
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
