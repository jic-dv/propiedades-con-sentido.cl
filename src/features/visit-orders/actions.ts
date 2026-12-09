"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import "@/shared/lib/zod-es";
import { requirePermission } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ISO_DATE } from "./format";

export type VisitOrderResult =
  | { ok: true; id: string; code: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

const GENERIC = "No se pudo generar la orden. Inténtalo de nuevo.";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

const schema = z
  .object({
    propertyId: z.uuid(),
    executiveId: z.uuid("Elige el ejecutivo"),
    clientId: z.uuid().nullable(),
    clientName: z.string().trim().min(2, "Escribe el nombre del cliente").max(160),
    clientPhone: optionalText(40),
    clientEmail: optionalText(254).refine((v) => v === null || /^[^@\s]+@[^@\s]+$/.test(v), {
      message: "Correo no válido",
    }),
    visitDate: z.string().regex(ISO_DATE, "Elige la fecha de la visita"),
    visitTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Hora no válida")
      .nullable(),
    validUntil: z.string().regex(ISO_DATE, "Elige hasta cuándo vale la orden"),
    meetingNote: optionalText(300),
  })
  .refine((v) => v.validUntil >= v.visitDate, {
    path: ["validUntil"],
    message: "Debe ser igual o posterior a la fecha de la visita",
  });

/**
 * Emite una orden de visita: valida los datos, comprueba que el usuario ve la propiedad (y el cliente, si lo
 * eligio) y la registra. El codigo correlativo lo arma la base de datos (iniciales + PCS + numero), asi que
 * nunca se repite. El RUT del cliente no llega aqui: no se guarda.
 */
export async function createVisitOrderAction(input: unknown): Promise<VisitOrderResult> {
  const user = await requirePermission("properties.create");
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }
    return { ok: false, message: "Revisa los datos marcados en rojo.", fieldErrors };
  }
  const v = parsed.data;

  const supabase = await createClient();
  // La RLS limita estas lecturas a lo que el usuario puede ver: sin fila = sin acceso.
  const { data: property } = await supabase
    .from("properties")
    .select("id")
    .eq("id", v.propertyId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!property) return { ok: false, message: "Propiedad no encontrada." };

  if (v.clientId) {
    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .eq("id", v.clientId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!client) return { ok: false, message: "No tienes acceso a ese cliente." };
  }

  // Un ejecutivo normal no puede leer el perfil de otro: se comprueba con la clave de servicio.
  const { data: executive } = await createAdminClient()
    .from("profiles")
    .select("id")
    .eq("id", v.executiveId)
    .eq("status", "active")
    .maybeSingle();
  if (!executive) {
    return {
      ok: false,
      message: "Revisa los datos marcados en rojo.",
      fieldErrors: { executiveId: "Elige un ejecutivo activo" },
    };
  }

  const { data, error } = await supabase
    .from("visit_orders")
    .insert({
      property_id: v.propertyId,
      executive_id: v.executiveId,
      client_id: v.clientId,
      client_name: v.clientName,
      client_phone: v.clientPhone,
      client_email: v.clientEmail,
      visit_date: v.visitDate,
      visit_time: v.visitTime,
      valid_until: v.validUntil,
      meeting_note: v.meetingNote,
      created_by: user.id,
    })
    .select("id, code")
    .single();
  if (error || !data) return { ok: false, message: GENERIC };

  revalidatePath(`/panel/propiedades/${v.propertyId}/orden-visita`);
  return { ok: true, id: data.id, code: data.code };
}
