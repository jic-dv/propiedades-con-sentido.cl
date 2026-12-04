"use server";

import { z } from "zod";
import { verifyCaptcha } from "@/features/contact/captcha";
import { CONSENT_VERSION } from "@/features/contact/consent";
import { contactAllowed } from "@/features/contact/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { optionalPhoneSchema } from "@/shared/lib/phone-schema";
import type { FormState } from "@/shared/types/form-state";
import { loadPublicCalendar, type PublicDay } from "./queries";
import { HORIZON_DAYS, LEAD_HOURS } from "./time";

const GENERIC = "No pudimos agendar tu visita. Inténtalo de nuevo en unos minutos.";

/** Calendario publico de una propiedad: lo consulta el dialogo al abrirse, siempre con datos al dia. */
export async function loadCalendarAction(
  propertyId: string,
): Promise<{ broker: string | null; days: PublicDay[] } | null> {
  if (!z.uuid().safeParse(propertyId).success) return null;
  return loadPublicCalendar(propertyId);
}

const bookSchema = z.object({
  slotId: z.uuid("Elige un horario"),
  propertyId: z.uuid(),
  name: z.string().trim().min(2, "Escribe tu nombre").max(80, "Máximo 80 caracteres"),
  email: z
    .string()
    .trim()
    .max(254, "Correo demasiado largo")
    .regex(/^[^@\s]+@[^@\s]+$/, "Correo no válido"),
  phone: optionalPhoneSchema.refine((v) => v !== null, "Ingresa un teléfono de contacto"),
  message: z
    .string()
    .trim()
    .max(500, "Máximo 500 caracteres")
    .transform((v) => (v === "" ? null : v)),
  consent: z.literal("on", "Debes aceptar para poder contactarte"),
});

const FIELDS = ["slotId", "propertyId", "name", "email", "phone", "message", "consent"] as const;

/** Reserva publica: sin sesion. Un horario solo puede tomarlo una persona; lo garantiza la base de datos. */
export async function bookVisitAction(_p: FormState, formData: FormData): Promise<FormState> {
  if (String(formData.get("website") ?? "") !== "")
    return { ok: true, message: "Visita agendada." };

  const raw: Record<string, string> = {};
  for (const k of FIELDS) {
    const v = formData.get(k);
    raw[k] = typeof v === "string" ? v : "";
  }
  const parsed = bookSchema.safeParse(raw);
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
      message: "Recibimos muchas solicitudes desde tu conexión. Inténtalo de nuevo más tarde.",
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

  const v = parsed.data;
  const db = createAdminClient();
  const { data: property } = await db
    .from("properties")
    .select("id, title, owner_id")
    .eq("id", v.propertyId)
    .eq("status", "publicada")
    .is("deleted_at", null)
    .maybeSingle();
  if (!property) {
    return {
      ok: false,
      message: "Esta propiedad ya no está disponible.",
      values: raw,
    };
  }
  const { data: slot } = await db
    .from("visit_slots")
    .select("id, starts_at, owner_id")
    .eq("id", v.slotId)
    .eq("owner_id", property.owner_id)
    .maybeSingle();
  const startsAt = slot ? new Date(slot.starts_at).getTime() : 0;
  const now = Date.now();
  if (
    !slot ||
    startsAt < now + LEAD_HOURS * 3_600_000 ||
    startsAt > now + (HORIZON_DAYS + 1) * 86_400_000
  ) {
    return {
      ok: false,
      message: "Ese horario ya no está disponible. Elige otro.",
      fieldErrors: { slotId: ["Ese horario ya no está disponible"] },
      values: raw,
    };
  }

  const { error } = await db.from("visit_requests").insert({
    slot_id: slot.id,
    owner_id: property.owner_id,
    property_id: property.id,
    property_title: property.title,
    name: v.name,
    email: v.email,
    phone: v.phone!,
    message: v.message,
    consent_version: CONSENT_VERSION,
  });
  if (error) {
    if (error.code === "23505") {
      // Doble clic o reenvio de la misma persona: es la misma visita. Si no, el horario lo tomo otra persona.
      const { data: existing } = await db
        .from("visit_requests")
        .select("email")
        .eq("slot_id", slot.id)
        .neq("status", "cancelada")
        .maybeSingle();
      if (existing?.email === v.email) {
        return { ok: true, message: "Visita agendada.", values: { when: slot.starts_at } };
      }
      return {
        ok: false,
        message: "Ese horario acaba de ser tomado por otra persona. Elige otro.",
        fieldErrors: { slotId: ["Ese horario acaba de ser tomado"] },
        values: raw,
      };
    }
    return { ok: false, message: GENERIC, values: raw };
  }
  return { ok: true, message: "Visita agendada.", values: { when: slot.starts_at } };
}
