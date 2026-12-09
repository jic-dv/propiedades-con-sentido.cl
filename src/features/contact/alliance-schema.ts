import { z } from "zod";
import { phoneSchema } from "@/shared/lib/phone-schema";
import { personName } from "./whatsapp-schema";

export const ALLIANCE_PROPOSALS = ["captacion_compartida", "canje", "otra_region", "otro"] as const;
export type AllianceProposal = (typeof ALLIANCE_PROPOSALS)[number];

export const ALLIANCE_PROPOSAL_LABEL: Record<AllianceProposal, string> = {
  captacion_compartida: "Captación compartida",
  canje: "Canje de propiedades",
  otra_region: "Colaboración en otra región",
  otro: "Otra forma de colaborar",
};

/**
 * Enlace a una red social o sitio web: se acepta sin "https://" (se agrega) y debe tener un dominio. Se usa
 * para verificar que quien escribe realmente es corredor o corredora.
 */
export const profileUrl = z
  .string()
  .trim()
  .max(300, "Enlace demasiado largo")
  .transform((v, ctx) => {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`;
    try {
      const url = new URL(withScheme);
      const host = url.hostname;
      if ((url.protocol !== "https:" && url.protocol !== "http:") || !host.includes(".")) {
        throw new Error("host");
      }
      return url.toString();
    } catch {
      ctx.addIssue({ code: "custom", message: "Enlace no válido. Ej: instagram.com/tu.corredora" });
      return z.NEVER;
    }
  });

export const allianceSchema = z.object({
  firstName: personName("tu nombre"),
  lastName: personName("tu apellido"),
  role: z.string().trim().min(2, "Escribe tu rol").max(80, "Máximo 80 caracteres"),
  brokerage: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de tu corredora")
    .max(120, "Máximo 120 caracteres"),
  proposal: z.enum(ALLIANCE_PROPOSALS, "Elige el tipo de colaboración"),
  interest: z
    .string()
    .trim()
    .min(10, "Cuéntanos en qué tienes interés (mínimo 10 caracteres)")
    .max(1500, "Máximo 1500 caracteres"),
  reason: z
    .string()
    .trim()
    .min(10, "Cuéntanos por qué quieres colaborar (mínimo 10 caracteres)")
    .max(1500, "Máximo 1500 caracteres"),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(254, "Correo demasiado largo")
    .regex(/^[^@\s]+@[^@\s]+$/, "Correo no válido"),
  link1: profileUrl,
  link2: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.union([z.null(), profileUrl])),
  consent: z.literal("on", "Debes aceptar para poder contactarte"),
});

export const ALLIANCE_FIELDS = [
  "firstName",
  "lastName",
  "role",
  "brokerage",
  "proposal",
  "interest",
  "reason",
  "phone",
  "email",
  "link1",
  "link2",
  "consent",
] as const;

export function readAllianceForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ALLIANCE_FIELDS) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
