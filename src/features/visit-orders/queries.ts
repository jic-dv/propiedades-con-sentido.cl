import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ExecutiveOption = { id: string; name: string; email: string | null };
export type ClientOption = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
};

/**
 * Ejecutivos que pueden figurar en una orden: cuentas activas con permiso para gestionar propiedades. Se leen
 * con la clave de servicio porque un ejecutivo normal solo puede ver su propio perfil; el permiso de quien
 * pide la lista ya se verifico en la pagina.
 */
export async function listExecutives(): Promise<ExecutiveOption[]> {
  const { data } = await createAdminClient()
    .from("profiles")
    .select("id, first_name, last_name, email, role:roles(key, role_permissions(permission_key))")
    .eq("status", "active")
    .order("first_name")
    .order("last_name");
  return (data ?? [])
    .filter(
      (p) =>
        p.role?.key === "superadmin" ||
        p.role?.role_permissions.some(
          (rp) =>
            rp.permission_key === "properties.create" ||
            rp.permission_key === "properties.manage_all",
        ),
    )
    .map((p) => ({
      id: p.id,
      name: `${p.first_name} ${p.last_name}`.trim(),
      email: p.email,
    }));
}

/** Clientes visibles para el usuario: los de su cartera, o todos si gestiona todos (lo decide la RLS). */
export async function listClients(): Promise<ClientOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("id, first_name, last_name, phone, email")
    .is("deleted_at", null)
    .order("first_name")
    .limit(1000);
  return (data ?? []).map((c) => ({
    id: c.id,
    name: `${c.first_name} ${c.last_name ?? ""}`.trim(),
    phone: c.phone,
    email: c.email,
  }));
}

export type VisitOrderRow = {
  id: string;
  code: string;
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  executiveName: string;
  visitDate: string;
  visitTime: string | null;
  validUntil: string;
  meetingNote: string | null;
  createdAt: string;
};

/**
 * Ordenes emitidas para una propiedad, de la mas reciente a la mas antigua. La RLS deja ver solo las propias
 * (o todas a quien gestiona todas las propiedades). Los nombres de ejecutivo se leen con la clave de servicio
 * porque un ejecutivo normal no puede leer el perfil de otro.
 */
export async function listPropertyVisitOrders(propertyId: string): Promise<VisitOrderRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("visit_orders")
    .select(
      "id, code, client_name, client_phone, client_email, executive_id, visit_date, visit_time, valid_until, meeting_note, created_at",
    )
    .eq("property_id", propertyId)
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r) => r.executive_id))];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: profiles } = await createAdminClient()
      .from("profiles")
      .select("id, first_name, last_name")
      .in("id", ids);
    for (const p of profiles ?? []) names.set(p.id, `${p.first_name} ${p.last_name}`.trim());
  }
  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    clientName: r.client_name,
    clientPhone: r.client_phone,
    clientEmail: r.client_email,
    executiveName: names.get(r.executive_id) ?? "—",
    visitDate: r.visit_date,
    visitTime: r.visit_time,
    validUntil: r.valid_until,
    meetingNote: r.meeting_note,
    createdAt: r.created_at,
  }));
}
