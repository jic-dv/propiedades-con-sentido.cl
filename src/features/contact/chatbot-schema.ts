import { z } from "zod";
import { phoneSchema } from "@/shared/lib/phone-schema";
import { CHATBOT_MESSAGE_MAX } from "./chatbot-limits";
import { personName } from "./whatsapp-schema";

export const CHATBOT_TOPICS = [
  "propiedad",
  "busqueda",
  "propietario",
  "servicios",
  "equipo",
  "otro",
] as const;
export type ChatbotTopic = (typeof CHATBOT_TOPICS)[number];

export const CHATBOT_TOPIC_LABEL: Record<ChatbotTopic, string> = {
  propiedad: "Consulta por una propiedad",
  busqueda: "Busca una propiedad",
  propietario: "Quiere vender o arrendar la suya",
  servicios: "Consulta por servicios",
  equipo: "Consulta por el equipo",
  otro: "Consulta general",
};

export { CHATBOT_MESSAGE_MAX };

/**
 * Datos que deja un cliente desde el asistente virtual. Mismo estandar que los demas formularios de la web:
 * nombre y apellido con letras, telefono con codigo de pais y consentimiento explicito.
 */
export const chatbotSchema = z.object({
  firstName: personName("tu nombre"),
  lastName: personName("tu apellido"),
  phone: phoneSchema,
  channel: z.enum(["mensaje", "whatsapp"]),
  topic: z.enum(CHATBOT_TOPICS),
  propertyId: z
    .union([z.literal(""), z.uuid()])
    .optional()
    .transform((v) => v || undefined),
  message: z
    .string()
    .trim()
    .max(CHATBOT_MESSAGE_MAX, `Máximo ${CHATBOT_MESSAGE_MAX} caracteres`)
    .optional()
    .transform((v) => v || undefined),
  consent: z.literal("on", "Debes aceptar para poder continuar"),
});

export const CHATBOT_FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "channel",
  "topic",
  "propertyId",
  "message",
  "consent",
] as const;

export function readChatbotForm(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of CHATBOT_FIELDS) {
    const v = formData.get(key);
    out[key] = typeof v === "string" ? v : "";
  }
  return out;
}
