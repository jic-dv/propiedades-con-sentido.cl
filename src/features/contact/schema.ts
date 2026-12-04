import { z } from "zod";
import { optionalPhoneSchema } from "@/shared/lib/phone-schema";

export const contactSchema = z
  .object({
    name: z.string().trim().min(2, "Escribe tu nombre").max(80, "Máximo 80 caracteres"),
    email: z
      .string()
      .trim()
      .max(254, "Correo demasiado largo")
      .regex(/^[^@\s]+@[^@\s]+$/, "Correo no válido"),
    phone: optionalPhoneSchema,
    message: z
      .string()
      .trim()
      .min(5, "Cuéntanos en qué podemos ayudarte")
      .max(2000, "Máximo 2000 caracteres"),
    propertyId: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .pipe(z.uuid().nullable()),
    executiveId: z
      .string()
      .trim()
      .default("")
      .transform((v) => (v === "" ? null : v))
      .pipe(z.uuid().nullable()),
    consent: z.literal("on", "Debes aceptar para poder contactarte"),
  })
  // Una consulta por una propiedad llega a la bandeja del ejecutivo: necesita nombre, correo y telefono.
  // `when` la ejecuta aunque otro campo (el consentimiento) ya tenga error, para mostrar todos los avisos juntos.
  .refine((v) => !(v.propertyId && !v.phone), {
    path: ["phone"],
    message: "Ingresa un teléfono de contacto",
    when: () => true,
  });

export const CONTACT_FIELDS = [
  "name",
  "email",
  "phone",
  "message",
  "propertyId",
  "executiveId",
  "consent",
] as const;

export function readContactForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of CONTACT_FIELDS) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
