import { z } from "zod";
import { currencies, operations, propertyStatuses, propertyTypes } from "./constants";
import { isFeatureKey, parseAttributes } from "./features";

// Un campo numerico opcional llega como "" desde el formulario.
const optionalInt = (max: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int("Debe ser un número entero").min(0).max(max).nullable());

const optionalDecimal = (max: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
    .pipe(z.number("Número no válido").positive("Debe ser mayor que 0").max(max).nullable());

// Numero con signo (coordenadas): "" es nulo y se acepta coma decimal.
const optionalCoordinate = (limit: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
    .pipe(z.number("Número no válido").min(-limit).max(limit).nullable());

const optionalYear = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(
    z.number().int("Debe ser un año").min(1800, "Desde 1800").max(2200, "Hasta 2200").nullable(),
  );

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

export const propertySchema = z
  .object({
    title: z.string().trim().min(5, "Mínimo 5 caracteres").max(140, "Máximo 140 caracteres"),
    description: z.string().trim().max(10000, "Máximo 10.000 caracteres"),
    operation: z.enum(operations),
    type: z.enum(propertyTypes),
    status: z.enum(propertyStatuses),
    currency: z.enum(currencies),
    price: z
      .string()
      .trim()
      .min(1, "Ingresa un precio")
      .transform((v) => Number(v.replace(",", ".")))
      .pipe(z.number("Ingresa un precio").min(0, "No puede ser negativo").max(99_999_999_999)),
    common_expenses_clp: optionalInt(1_000_000_000),
    bedrooms: optionalInt(50),
    bathrooms: optionalInt(50),
    parking_spots: optionalInt(50),
    built_area_m2: optionalDecimal(1_000_000),
    land_area_m2: optionalDecimal(100_000_000),
    storage_units: optionalInt(50),
    floors: optionalInt(200),
    year_built: optionalYear,
    orientation: optionalText(40),
    cadastral_roll: optionalText(40),
    commune_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(z.number().int().positive().nullable()),
    address: optionalText(200),
    latitude: optionalCoordinate(90),
    longitude: optionalCoordinate(180),
    // Llega como claves separadas por coma (ver readPropertyForm); lo desconocido se descarta.
    features: z
      .string()
      .transform((v) =>
        Object.fromEntries(
          [...new Set(v.split(","))].filter(isFeatureKey).map((k) => [k, true] as const),
        ),
      ),
    attributes: z
      .string()
      .max(10_000, "Texto demasiado largo")
      .transform((v, ctx) => {
        const parsed = parseAttributes(v);
        if (parsed.ok) return parsed.value;
        ctx.addIssue({ code: "custom", message: parsed.error });
        return z.NEVER;
      }),
  })
  .superRefine((value, ctx) => {
    if (value.currency === "CLP" && !Number.isInteger(value.price)) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "En pesos no se admiten decimales",
      });
    }
    if (value.status === "publicada" && value.commune_id === null) {
      ctx.addIssue({
        code: "custom",
        path: ["commune_id"],
        message: "Para publicar, elige la comuna",
      });
    }
  });

export type PropertyInput = z.output<typeof propertySchema>;

export const PROPERTY_FIELDS = [
  "title",
  "description",
  "operation",
  "type",
  "status",
  "currency",
  "price",
  "common_expenses_clp",
  "bedrooms",
  "bathrooms",
  "parking_spots",
  "built_area_m2",
  "land_area_m2",
  "storage_units",
  "floors",
  "year_built",
  "orientation",
  "cadastral_roll",
  "commune_id",
  "address",
  "latitude",
  "longitude",
  "features",
  "attributes",
] as const;

// Lee solo los campos esperados de un FormData; lo demas se ignora. Las caracteristicas son casillas
// con el mismo nombre y se juntan separadas por coma para que el formulario pueda reponerlas.
export function readPropertyForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of PROPERTY_FIELDS) {
    if (key === "features") {
      out[key] = formData
        .getAll(key)
        .filter((v): v is string => typeof v === "string")
        .join(",");
      continue;
    }
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
