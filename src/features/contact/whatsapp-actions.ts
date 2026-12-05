"use server";

import { z } from "zod";
import { getSection } from "@/features/public/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/shared/types/form-state";
import { verifyCaptcha } from "./captcha";
import { CONSENT_VERSION } from "./consent";
import { contactAllowed } from "./rate-limit";
import { readWhatsappForm, whatsappSchema } from "./whatsapp-schema";

const GENERIC = "No pudimos continuar. Inténtalo de nuevo en unos minutos.";

/**
 * Antes de abrir el WhatsApp del ejecutivo se registran los datos de quien consulta (nombre, apellido,
 * teléfono y propiedad). Así la administración sabe quién escribió, aunque la conversación ocurra fuera de la
 * plataforma. El teléfono del ejecutivo nunca viaja en la página: el servidor lo entrega recién ahora.
 */
export async function submitWhatsappLeadAction(
  _p: FormState,
  formData: FormData,
): Promise<FormState> {
  if (String(formData.get("website") ?? "") !== "") return { ok: false, message: GENERIC };

  const raw = readWhatsappForm(formData);
  const parsed = whatsappSchema.safeParse(raw);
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
  const { firstName, lastName, phone, propertyId } = parsed.data;
  const { data: property } = await db
    .from("properties")
    .select("id, title, owner_id")
    .eq("id", propertyId)
    .eq("status", "publicada")
    .is("deleted_at", null)
    .maybeSingle();
  if (!property) {
    return { ok: false, message: "Esta propiedad ya no está disponible.", values: raw };
  }
  const { data: broker } = await db
    .from("profiles")
    .select("id, first_name, last_name, phone")
    .eq("id", property.owner_id)
    .maybeSingle();

  // WhatsApp va al ejecutivo de la propiedad; si su perfil no tiene teléfono, al general de la corredora.
  const contact = await getSection("inicio", "contact");
  const brokerPhone = broker?.phone ?? contact.content.phone ?? "";
  const digits = brokerPhone.replace(/\D/g, "");
  if (digits.length < 8) return { ok: false, message: GENERIC, values: raw };

  const { error } = await db.from("whatsapp_leads").insert({
    first_name: firstName,
    last_name: lastName,
    phone,
    property_id: property.id,
    property_title: property.title.slice(0, 200),
    broker_id: broker?.id ?? null,
    broker_name: broker ? `${broker.first_name} ${broker.last_name}`.slice(0, 200) : null,
    consent_version: CONSENT_VERSION,
  });
  if (error) return { ok: false, message: GENERIC, values: raw };

  const text = `Hola, soy ${firstName} ${lastName}. Quiero información de "${property.title}".`;
  return {
    ok: true,
    message: "Listo. Te llevamos al WhatsApp del ejecutivo.",
    url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
  };
}
