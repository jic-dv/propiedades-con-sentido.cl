import { z } from "zod";
import { clientStatuses } from "./constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

export const clientSchema = z
  .object({
    first_name: z.string().trim().min(1, "Escribe el nombre").max(80, "Máximo 80 caracteres"),
    last_name: optionalText(80),
    email: optionalText(254).refine(
      (v) => v === null || /^[^@\s]+@[^@\s]+$/.test(v),
      "Correo no válido",
    ),
    phone: optionalText(20).refine(
      (v) => v === null || /^\+?[0-9 ()-]{6,20}$/.test(v),
      "Teléfono no válido (solo números, espacios, + ( ) -)",
    ),
    status: z.enum(clientStatuses),
    property_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .pipe(z.uuid().nullable()),
    message: optionalText(2000),
    notes: optionalText(5000),
  })
  .superRefine((v, ctx) => {
    if (v.email === null && v.phone === null) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Indica un correo o un teléfono" });
    }
  });

export const CLIENT_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "phone",
  "status",
  "property_id",
  "message",
  "notes",
] as const;

export function readClientForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of CLIENT_FIELDS) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
