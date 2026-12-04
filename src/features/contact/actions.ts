"use server";

import { z } from "zod";
import { serverEnv } from "@/lib/env/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/shared/types/form-state";
import { CONSENT_VERSION } from "./consent";
import { contactAllowed } from "./rate-limit";
import { contactSchema, readContactForm } from "./schema";

const GENERIC = "No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.";
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

async function verifyCaptcha(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: serverEnv.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    // Si no se puede verificar, se rechaza: es mejor pedir reintentar que dejar pasar bots.
    return false;
  }
}

/** Formulario publico: sin sesion. Escribe con la clave de servicio tras validar captcha, consentimiento y datos. */
export async function submitContactAction(_p: FormState, formData: FormData): Promise<FormState> {
  // Campo trampa: un humano no lo ve. Se responde como exito para no darle pistas al bot.
  if (String(formData.get("website") ?? "") !== "")
    return { ok: true, message: "Mensaje enviado." };

  const raw = readContactForm(formData);
  const parsed = contactSchema.safeParse(raw);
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
  const { name, email, phone, message, propertyId, executiveId } = parsed.data;

  // Mensaje directo a un integrante del equipo: solo si esta verificado, activo y recibe por el formulario.
  let teamOwner: string | null = null;
  if (executiveId && !propertyId) {
    const { data: member } = await db
      .from("profiles")
      .select("id")
      .eq("id", executiveId)
      .eq("status", "active")
      .eq("team_form", true)
      .not("team_verified_at", "is", null)
      .maybeSingle();
    if (!member) {
      return {
        ok: false,
        message: "Este ejecutivo ya no recibe mensajes por la web. Escríbenos desde el inicio.",
        values: raw,
      };
    }
    teamOwner = member.id;
  }

  // Contacto general (sin propiedad): llega a la administracion, en "Solicitudes de contacto".
  if (!propertyId && !teamOwner) {
    const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
    const { data: dupe } = await db
      .from("contact_requests")
      .select("id")
      .eq("email", email)
      .gte("created_at", since)
      .limit(1);
    if (dupe?.length) return { ok: true, message: "¡Gracias! Te responderemos a la brevedad." };
    const { error } = await db.from("contact_requests").insert({
      name,
      email,
      phone,
      message,
      terms_accepted: true,
      consent_version: CONSENT_VERSION,
    });
    if (error) return { ok: false, message: GENERIC, values: raw };
    return { ok: true, message: "¡Gracias! Te responderemos a la brevedad." };
  }

  // El contacto va al ejecutivo de la propiedad; si es general (o la propiedad ya no esta publicada), al superadmin.
  let ownerId: string | null = teamOwner;
  let linkedProperty: string | null = null;
  if (propertyId) {
    const { data } = await db
      .from("properties")
      .select("id, owner_id")
      .eq("id", propertyId)
      .eq("status", "publicada")
      .is("deleted_at", null)
      .maybeSingle();
    if (data) {
      ownerId = data.owner_id;
      linkedProperty = data.id;
    } else {
      // Pausada, vendida, arrendada, archivada o eliminada: ya no recibe consultas por la web.
      return {
        ok: false,
        message:
          "Esta propiedad ya no está disponible. Puedes escribirnos desde el formulario de contacto del inicio.",
        values: raw,
      };
    }
  }
  if (!ownerId) {
    const { data } = await db
      .from("profiles")
      .select("id, role:roles!inner(key)")
      .eq("status", "active")
      .eq("role.key", "superadmin")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    ownerId = data?.id ?? null;
  }
  if (!ownerId) return { ok: false, message: GENERIC, values: raw };

  // Evita duplicados por doble clic o reenvio: mismo correo y propiedad en los ultimos 10 minutos.
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
  let dup = db.from("clients").select("id").eq("email", email).gte("created_at", since).limit(1);
  dup = linkedProperty ? dup.eq("property_id", linkedProperty) : dup.is("property_id", null);
  if (teamOwner) dup = dup.eq("owner_id", teamOwner);
  const { data: existing } = await dup;
  if (existing?.length) return { ok: true, message: "¡Gracias! Te responderemos a la brevedad." };

  const { error } = await db.from("clients").insert({
    owner_id: ownerId,
    property_id: linkedProperty,
    first_name: name,
    email,
    phone,
    message,
    source: "web",
    consent_at: new Date().toISOString(),
    consent_version: CONSENT_VERSION,
  });
  if (error) return { ok: false, message: GENERIC, values: raw };
  return { ok: true, message: "¡Gracias! Te responderemos a la brevedad." };
}
