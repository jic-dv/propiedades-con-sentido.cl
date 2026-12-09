"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/shared/types/form-state";
import { allianceSchema, readAllianceForm } from "./alliance-schema";
import { verifyCaptcha } from "./captcha";
import { CONSENT_VERSION } from "./consent";
import { contactAllowed } from "./rate-limit";

const GENERIC = "No pudimos enviar tu solicitud. Inténtalo de nuevo en unos minutos.";
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

/**
 * Solicitud de colaboración inmobiliaria ("Captación compartida con nosotros"): la envía otra corredora o
 * corredor desde el pie de la web. Sin sesión; escribe con la clave de servicio tras validar captcha,
 * consentimiento y datos. Solo la administración la lee, en Solicitudes de contacto > Alianzas.
 */
export async function submitAllianceAction(_p: FormState, formData: FormData): Promise<FormState> {
  // Campo trampa: un humano no lo ve. Se responde como exito para no darle pistas al bot.
  if (String(formData.get("website") ?? "") !== "")
    return { ok: true, message: "Solicitud enviada." };

  const raw = readAllianceForm(formData);
  const parsed = allianceSchema.safeParse(raw);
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

  const d = parsed.data;
  const db = createAdminClient();

  // Un doble clic o un reintento no debe llegar dos veces a la administracion.
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
  const { data: dup } = await db
    .from("alliance_requests")
    .select("id")
    .eq("email", d.email)
    .eq("interest", d.interest)
    .gte("created_at", since)
    .limit(1);

  if (!dup?.length) {
    const { error } = await db.from("alliance_requests").insert({
      first_name: d.firstName,
      last_name: d.lastName,
      role: d.role,
      brokerage: d.brokerage,
      proposal_type: d.proposal,
      interest: d.interest,
      reason: d.reason,
      phone: d.phone,
      email: d.email,
      social_links: [d.link1, ...(d.link2 ? [d.link2] : [])],
      consent_version: CONSENT_VERSION,
    });
    if (error) return { ok: false, message: GENERIC, values: raw };
  }

  return {
    ok: true,
    message: "¡Gracias! Revisaremos tu propuesta y te contactaremos a la brevedad.",
  };
}
