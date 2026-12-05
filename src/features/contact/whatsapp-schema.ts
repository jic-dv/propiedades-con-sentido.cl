import { z } from "zod";
import { phoneSchema } from "@/shared/lib/phone-schema";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
export const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Escribe ${label}`)
    .max(80, "Máximo 80 caracteres")
    .regex(
      NAME_PATTERN,
      `${label[0]?.toUpperCase()}${label.slice(1)} contiene caracteres no válidos`,
    );

/** Datos que deja quien quiere escribir por WhatsApp al ejecutivo: quedan registrados para la administración. */
export const whatsappSchema = z.object({
  firstName: personName("tu nombre"),
  lastName: personName("tu apellido"),
  phone: phoneSchema,
  propertyId: z.uuid(),
  consent: z.literal("on", "Debes aceptar para poder continuar"),
});

export const WHATSAPP_FIELDS = ["firstName", "lastName", "phone", "propertyId", "consent"] as const;

export function readWhatsappForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of WHATSAPP_FIELDS) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
