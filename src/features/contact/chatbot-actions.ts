"use server";

import { z } from "zod";
import { getSection } from "@/features/public/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhoneDisplay } from "@/shared/lib/phone";
import type { FormState } from "@/shared/types/form-state";
import { verifyCaptcha } from "./captcha";
import { chatbotSchema, readChatbotForm } from "./chatbot-schema";
import { CONSENT_VERSION } from "./consent";
import { contactAllowed } from "./rate-limit";

const GENERIC = "No pudimos enviar tu solicitud. Inténtalo de nuevo en unos minutos.";

/**
 * Registra la solicitud que deja un cliente desde el asistente virtual (pestaña Chatbot del CRM).
 * - "mensaje": queda la consulta para que un ejecutivo llame.
 * - "whatsapp": ademas se entrega el WhatsApp del ejecutivo responsable de la propiedad. Su telefono nunca viaja
 *   en la pagina: el servidor lo lee recien ahora, despues de registrar quien consulta.
 */
export async function submitChatbotLeadAction(
  _p: FormState,
  formData: FormData,
): Promise<FormState> {
  if (String(formData.get("website") ?? "") !== "") return { ok: false, message: GENERIC };

  const raw = readChatbotForm(formData);
  const parsed = chatbotSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      values: { ...raw, consent: "" },
    };
  }
  if (!(await contactAllowed())) {
    return {
      ok: false,
      message: "Recibimos muchos mensajes desde tu conexión. Inténtalo de nuevo más tarde.",
      values: raw,
    };
  }
  if (!(await verifyCaptcha(String(formData.get("captchaToken") ?? "")))) {
    return {
      ok: false,
      message: "No pudimos verificar que eres una persona. Inténtalo de nuevo.",
      values: raw,
    };
  }

  const db = createAdminClient();
  const { firstName, lastName, phone, channel, topic, propertyId, message } = parsed.data;

  let property: { id: string; title: string; owner_id: string } | null = null;
  if (propertyId) {
    const { data } = await db
      .from("properties")
      .select("id, title, owner_id")
      .eq("id", propertyId)
      .eq("status", "publicada")
      .is("deleted_at", null)
      .maybeSingle();
    if (!data) return { ok: false, message: "Esta propiedad ya no está disponible.", values: raw };
    property = data;
  }
  const { data: broker } = property
    ? await db
        .from("profiles")
        .select("id, first_name, last_name, phone, status")
        .eq("id", property.owner_id)
        .maybeSingle()
    : { data: null };
  const brokerName = broker ? `${broker.first_name} ${broker.last_name}`.slice(0, 200) : null;

  const { error } = await db.from("chatbot_leads").insert({
    first_name: firstName,
    last_name: lastName,
    phone,
    channel,
    topic,
    message: message ?? null,
    property_id: property?.id ?? null,
    property_title: property?.title.slice(0, 200) ?? null,
    broker_id: broker?.id ?? null,
    broker_name: brokerName,
    consent_version: CONSENT_VERSION,
  });
  if (error) return { ok: false, message: GENERIC, values: raw };

  const shown = formatPhoneDisplay(phone);
  if (channel === "mensaje") {
    return {
      ok: true,
      message: brokerName
        ? `¡Listo, ${firstName}! Le enviamos tu solicitud a ${brokerName}. Te contactará a la brevedad al ${shown}.`
        : `¡Listo, ${firstName}! Recibimos tu solicitud. Un ejecutivo te contactará a la brevedad al ${shown}.`,
    };
  }

  // WhatsApp: al ejecutivo activo de la propiedad; si no tiene telefono, a la linea general de la corredora.
  const contact = await getSection("inicio", "contact");
  const target = broker?.status === "active" && broker.phone ? broker.phone : contact.content.phone;
  const digits = (target ?? "").replace(/\D/g, "");
  if (digits.length < 8) {
    return {
      ok: true,
      message: `¡Listo, ${firstName}! Registramos tu consulta y te contactaremos a la brevedad al ${shown}.`,
    };
  }
  const text = property
    ? `Hola, soy ${firstName} ${lastName}. Te escribo desde el asistente de la web por "${property.title}".`
    : `Hola, soy ${firstName} ${lastName}. Te escribo desde el asistente de la web.`;
  return {
    ok: true,
    message: brokerName
      ? `¡Listo! Te llevamos al WhatsApp de ${brokerName}.`
      : "¡Listo! Te llevamos a nuestro WhatsApp.",
    url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
  };
}
