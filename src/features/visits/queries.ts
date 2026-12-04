import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { HORIZON_DAYS, LEAD_HOURS, chileDateKey, chileTime } from "./time";

export type PublicDay = {
  date: string;
  free: { id: string; time: string; endTime: string }[];
  /** Horarios del dia que otras personas ya reservaron. */
  taken: number;
};

/**
 * Calendario publico de la propiedad: los horarios del ejecutivo, dentro del mes y con la anticipacion minima.
 * Cada dia trae los horarios libres y cuantos ya fueron tomados (sin datos de quien los tomo).
 */
export async function loadPublicCalendar(propertyId: string): Promise<{
  broker: string | null;
  days: PublicDay[];
} | null> {
  const db = createAdminClient();
  const { data: property } = await db
    .from("properties")
    .select("id, owner_id")
    .eq("id", propertyId)
    .eq("status", "publicada")
    .is("deleted_at", null)
    .maybeSingle();
  if (!property) return null;

  const now = Date.now();
  const from = new Date(now + LEAD_HOURS * 3_600_000).toISOString();
  const to = new Date(now + HORIZON_DAYS * 86_400_000 + 86_400_000).toISOString();
  const [{ data: slots }, { data: owner }] = await Promise.all([
    db
      .from("visit_slots")
      .select("id, starts_at, ends_at")
      .eq("owner_id", property.owner_id)
      .gte("starts_at", from)
      .lte("starts_at", to)
      .order("starts_at", { ascending: true })
      .limit(1000),
    db
      .from("profiles")
      .select("first_name, last_name")
      .eq("id", property.owner_id)
      .eq("status", "active")
      .maybeSingle(),
  ]);
  const ids = (slots ?? []).map((s) => s.id);
  const takenIds = new Set<string>();
  if (ids.length) {
    const { data: taken } = await db
      .from("visit_requests")
      .select("slot_id")
      .in("slot_id", ids)
      .neq("status", "cancelada");
    for (const t of taken ?? []) takenIds.add(t.slot_id);
  }

  const byDay = new Map<string, PublicDay>();
  for (const s of slots ?? []) {
    const start = new Date(s.starts_at);
    const key = chileDateKey(start);
    const day = byDay.get(key) ?? { date: key, free: [], taken: 0 };
    if (takenIds.has(s.id)) day.taken += 1;
    else
      day.free.push({ id: s.id, time: chileTime(start), endTime: chileTime(new Date(s.ends_at)) });
    byDay.set(key, day);
  }
  return {
    broker: owner ? `${owner.first_name} ${owner.last_name}` : null,
    days: [...byDay.values()],
  };
}

export type SlotRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  /** Estado de la visita que lo ocupa, o null si esta libre. */
  visit: { id: string; status: string; name: string } | null;
};

/** Horarios futuros publicados por un ejecutivo, con la visita que los ocupa (la RLS limita a lo permitido). */
export async function listOwnSlots(ownerId: string): Promise<SlotRow[]> {
  const supabase = await createClient();
  const { data: slots } = await supabase
    .from("visit_slots")
    .select("id, starts_at, ends_at")
    .eq("owner_id", ownerId)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(1000);
  const ids = (slots ?? []).map((s) => s.id);
  const visits = new Map<string, SlotRow["visit"]>();
  if (ids.length) {
    const { data } = await supabase
      .from("visit_requests")
      .select("id, slot_id, status, name")
      .in("slot_id", ids)
      .neq("status", "cancelada");
    for (const v of data ?? []) visits.set(v.slot_id, { id: v.id, status: v.status, name: v.name });
  }
  return (slots ?? []).map((s) => ({
    id: s.id,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    visit: visits.get(s.id) ?? null,
  }));
}

const REQUEST_SELECT =
  "id, name, email, phone, message, status, property_title, read_at, created_at, slot:visit_slots!visit_requests_slot_id_fkey(starts_at, ends_at), property:properties!visit_requests_property_id_fkey(id, slug, title), owner:profiles!visit_requests_owner_id_fkey(first_name, last_name)";

export type VisitFilters = {
  all: boolean;
  userId: string;
  ejecutivo?: string;
  estado?: "pendiente" | "confirmada" | "realizada" | "cancelada";
  q?: string;
  page: number;
  pageSize: number;
};

export async function listVisitRequests(f: VisitFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("visit_requests")
    .select(REQUEST_SELECT, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
  if (!f.all) query = query.eq("owner_id", f.userId);
  if (f.ejecutivo) query = query.eq("owner_id", f.ejecutivo);
  if (f.estado) query = query.eq("status", f.estado);
  if (f.q)
    query = query.or(`name.ilike.%${f.q}%,email.ilike.%${f.q}%,property_title.ilike.%${f.q}%`);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type VisitRow = Awaited<ReturnType<typeof listVisitRequests>>["rows"][number];

/** Visitas nuevas sin leer (punto rojo del menu). */
export async function countUnreadVisits(f: { all: boolean; userId: string }): Promise<number> {
  const supabase = await createClient();
  let query = supabase
    .from("visit_requests")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (!f.all) query = query.eq("owner_id", f.userId);
  return (await query).count ?? 0;
}
