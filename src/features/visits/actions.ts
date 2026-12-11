"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import {
  HORIZON_DAYS,
  MAX_SLOTS_PER_RUN,
  SLOT_MINUTES,
  addDays,
  generateSlots,
  todayKey,
} from "./time";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida");
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida");

/** Quien administra su propia agenda (ejecutivo) o la de cualquiera (administracion). */
async function actor() {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) return null;
  return { user, all };
}

const slotsSchema = z
  .object({
    ownerId: z.uuid().optional(),
    from: dateKey,
    to: dateKey,
    weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Elige al menos un día"),
    start: hhmm,
    end: hhmm,
    minutes: z.coerce
      .number()
      .refine((n) => (SLOT_MINUTES as readonly number[]).includes(n), "Duración no válida"),
  })
  .refine((v) => v.start < v.end, {
    path: ["end"],
    message: "El término debe ser posterior al inicio",
  });

/** Publica horarios: bloques consecutivos en los dias elegidos, dentro de los proximos 31 dias. */
export async function createSlotsAction(_p: FormState, formData: FormData): Promise<FormState> {
  const a = await actor();
  if (!a) return { ok: false, message: "No tienes permiso para administrar la agenda." };
  const raw = {
    ownerId: String(formData.get("ownerId") ?? "") || undefined,
    from: String(formData.get("from") ?? ""),
    to: String(formData.get("to") ?? ""),
    weekdays: formData.getAll("weekdays").map(String),
    start: String(formData.get("start") ?? ""),
    end: String(formData.get("end") ?? ""),
    minutes: String(formData.get("minutes") ?? ""),
  };
  const values = {
    from: raw.from,
    to: raw.to,
    start: raw.start,
    end: raw.end,
    minutes: raw.minutes,
    weekdays: raw.weekdays.join(","),
  };
  const parsed = slotsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      values,
    };
  }
  const v = parsed.data;
  const today = todayKey();
  const last = addDays(today, HORIZON_DAYS);
  const errors: Record<string, string[]> = {};
  if (v.from < today) errors.from = ["No puede ser anterior a hoy"];
  if (v.to < v.from) errors.to = ["Debe ser igual o posterior al inicio"];
  else if (v.to > last) errors.to = ["El calendario abarca como máximo un mes desde hoy"];
  if (Object.keys(errors).length) {
    return { ok: false, message: "Revisa los datos.", fieldErrors: errors, values };
  }
  // La administracion puede crear el calendario de cualquier ejecutivo; los demas, solo el suyo.
  const ownerId = a.all && v.ownerId ? v.ownerId : a.user.id;

  const now = Date.now();
  const slots = generateSlots({ ...v }).filter((s) => s.startsAt.getTime() > now);
  if (slots.length === 0) {
    return { ok: false, message: "Con esos datos no se genera ningún horario.", values };
  }
  if (slots.length > MAX_SLOTS_PER_RUN) {
    return {
      ok: false,
      message: `Son demasiados horarios (${slots.length}). Crea el calendario por tramos de menos días.`,
      values,
    };
  }

  const supabase = await createClient();
  // Un horario no puede toparse con otro ya publicado del mismo ejecutivo. Publicar exactamente el mismo bloque
  // otra vez no es un choque (se ignora); cualquier otro cruce, aunque sea parcial, se rechaza completo.
  const first = slots[0]!.startsAt.toISOString();
  const lastEnd = slots[slots.length - 1]!.endsAt.toISOString();
  const { data: existing } = await supabase
    .from("visit_slots")
    .select("starts_at, ends_at")
    .eq("owner_id", ownerId)
    .lt("starts_at", lastEnd)
    .gt("ends_at", first);
  const taken = (existing ?? []).map((e) => ({
    start: new Date(e.starts_at).getTime(),
    end: new Date(e.ends_at).getTime(),
  }));
  const clashes = slots.filter((s) => {
    const a = s.startsAt.getTime();
    const b = s.endsAt.getTime();
    return taken.some((t) => t.start < b && t.end > a && !(t.start === a && t.end === b));
  });
  if (clashes.length > 0) {
    const fmt = new Intl.DateTimeFormat("es-CL", {
      timeZone: "America/Santiago",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    const sample = clashes
      .slice(0, 3)
      .map((s) => fmt.format(s.startsAt))
      .join("; ");
    return {
      ok: false,
      message: `No se publicó nada: ${clashes.length} horario${clashes.length === 1 ? "" : "s"} se topa${clashes.length === 1 ? "" : "n"} con otros ya publicados (${sample}${clashes.length > 3 ? "…" : ""}). Borra esos horarios o elige otra hora.`,
      values,
    };
  }
  // Los horarios que ya existen (mismo inicio) se conservan: crear el mismo bloque dos veces no duplica nada.
  const { data, error } = await supabase
    .from("visit_slots")
    .upsert(
      slots.map((s) => ({
        owner_id: ownerId,
        starts_at: s.startsAt.toISOString(),
        ends_at: s.endsAt.toISOString(),
      })),
      { onConflict: "owner_id,starts_at", ignoreDuplicates: true },
    )
    .select("id");
  if (error) {
    return {
      ok: false,
      message: error.message?.includes("VISIT_SLOT_OVERLAP")
        ? "Alguno de esos horarios se topa con otro ya publicado."
        : error.code === "23514"
          ? "El calendario abarca como máximo un mes."
          : GENERIC,
      values,
    };
  }
  revalidatePath("/panel/agenda-visitas");
  const created = data?.length ?? 0;
  return {
    ok: true,
    message:
      created === 0 ? "Esos horarios ya estaban publicados." : `Se publicaron ${created} horarios.`,
  };
}

/** Quita un horario libre. Si tiene una visita (aun cancelada) queda en el historial y no se borra. */
export async function deleteSlotAction(slotId: string): Promise<{ ok: boolean; message: string }> {
  const a = await actor();
  if (!a || !z.uuid().safeParse(slotId).success) return { ok: false, message: GENERIC };
  const { data, error } = await (
    await createClient()
  )
    .from("visit_slots")
    .delete()
    .eq("id", slotId)
    .select("id");
  if (error) {
    return {
      ok: false,
      message:
        error.code === "23503"
          ? "Este horario tiene una visita registrada. Cancélala desde la lista de solicitudes."
          : GENERIC,
    };
  }
  if (!data?.length) return { ok: false, message: "No se encontró el horario." };
  revalidatePath("/panel/agenda-visitas");
  return { ok: true, message: "Horario eliminado." };
}

/** Retira todos los horarios libres desde hoy: para rehacer el calendario del mes. */
export async function clearFreeSlotsAction(
  ownerId?: string,
): Promise<{ ok: boolean; message: string }> {
  const a = await actor();
  if (!a) return { ok: false, message: GENERIC };
  const owner = a.all && ownerId && z.uuid().safeParse(ownerId).success ? ownerId : a.user.id;
  const supabase = await createClient();
  const { data: slots } = await supabase
    .from("visit_slots")
    .select("id")
    .eq("owner_id", owner)
    .gte("starts_at", new Date().toISOString())
    .limit(2000);
  const ids = (slots ?? []).map((s) => s.id);
  if (!ids.length) return { ok: true, message: "No hay horarios por retirar." };
  const { data: used } = await supabase.from("visit_requests").select("slot_id").in("slot_id", ids);
  const keep = new Set((used ?? []).map((u) => u.slot_id));
  const free = ids.filter((id) => !keep.has(id));
  if (!free.length) return { ok: true, message: "Todos los horarios tienen una visita." };
  const { error } = await supabase.from("visit_slots").delete().in("id", free);
  if (error) return { ok: false, message: GENERIC };
  revalidatePath("/panel/agenda-visitas");
  return { ok: true, message: `Se retiraron ${free.length} horarios libres.` };
}

const NEXT: Record<string, string[]> = {
  pendiente: ["confirmada", "cancelada"],
  confirmada: ["realizada", "cancelada"],
  realizada: [],
  cancelada: [],
};

/** Confirma, cancela (libera el horario) o marca como realizada una visita. */
export async function setVisitStatusAction(
  id: string,
  status: "confirmada" | "realizada" | "cancelada",
): Promise<{ ok: boolean; message: string }> {
  const a = await actor();
  if (!a || !z.uuid().safeParse(id).success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const { data: current } = await supabase
    .from("visit_requests")
    .select("status")
    .eq("id", id)
    .maybeSingle();
  if (!current) return { ok: false, message: "No se encontró la visita." };
  if (!NEXT[current.status]?.includes(status)) {
    return { ok: false, message: "La visita ya no admite ese cambio." };
  }
  const { data, error } = await supabase
    .from("visit_requests")
    .update({ status, read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", current.status)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };
  revalidatePath("/panel/agenda-visitas");
  return {
    ok: true,
    message:
      status === "confirmada"
        ? "Visita confirmada."
        : status === "realizada"
          ? "Visita marcada como realizada."
          : "Visita cancelada. El horario quedó libre.",
  };
}

/**
 * Elimina una solicitud de visita (en cualquier estado). Al borrarla el horario vuelve a quedar libre.
 * Ejecutivo: las suyas; administracion: todas. Nadie tiene permiso de borrado por RLS, asi que se borra con el
 * cliente de servicio una vez comprobado, con la RLS de lectura, que la persona puede ver esa visita.
 */
export async function deleteVisitAction(id: string): Promise<{ ok: boolean; message: string }> {
  const a = await actor();
  if (!a || !z.uuid().safeParse(id).success) return { ok: false, message: GENERIC };
  const { data: visible } = await (
    await createClient()
  )
    .from("visit_requests")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!visible) return { ok: false, message: "No se encontró la visita." };
  const { data, error } = await createAdminClient()
    .from("visit_requests")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };
  revalidatePath("/panel/agenda-visitas");
  revalidatePath("/panel", "layout");
  return { ok: true, message: "Solicitud de visita eliminada." };
}

export async function markVisitsReadAction(): Promise<{ ok: boolean; message: string }> {
  const a = await actor();
  if (!a) return { ok: false, message: GENERIC };
  let query = (await createClient())
    .from("visit_requests")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  if (!a.all) query = query.eq("owner_id", a.user.id);
  const { error } = await query.select("id");
  if (error) return { ok: false, message: GENERIC };
  revalidatePath("/panel/agenda-visitas");
  return { ok: true, message: "Visitas marcadas como leídas." };
}
