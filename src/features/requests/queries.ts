import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PAGE_SIZE } from "@/shared/lib/list-params";
import type { ClientStatus } from "@/features/clients/constants";
import type { Operation, PropertyType } from "@/features/properties/constants";

// Solicitudes de clientes = todo lo que llega por el formulario web. Si el visitante escribio desde la ficha de una
// propiedad, el servidor guarda ese vinculo (property_id) y asi el ejecutivo ve al cliente junto a la propiedad.
// Se guardan como clientes (origen "web") ligados a la propiedad y al ejecutivo que la publico, asi el CRM
// sigue siendo una sola fuente. La RLS de `clients` ya decide quien ve que: cada ejecutivo solo las suyas
// y quien gestiona todo (administrador) todas, que puede filtrar por ejecutivo.

const SELECT =
  "id, first_name, last_name, email, phone, message, status, created_at, read_at, property:properties!clients_property_id_fkey(id, title, slug, type, operation, price, currency, commune:communes(name), cover:property_images(storage_key, width, height, position)), owner:profiles!clients_owner_id_fkey(first_name, last_name)";

export type RequestFilters = {
  /** Cuando es false, se limita al propio usuario (ademas de la RLS). */
  all: boolean;
  userId: string;
  estado?: ClientStatus;
  ejecutivo?: string;
  /** Filtros por la propiedad consultada. */
  operacion?: Operation;
  tipo?: PropertyType;
  q?: string;
  /** Solo mensajes recibidos desde esta fecha (ISO). */
  desde?: string;
  /** Solo los que consultan por una propiedad. */
  conPropiedad?: boolean;
  page?: number;
  pageSize?: number;
};

export async function listRequests(f: RequestFilters) {
  const supabase = await createClient();
  // Operacion y tipo viven en la propiedad: se buscan sus ids y se filtra por ellos.
  let propertyIds: string[] | null = null;
  if (f.operacion || f.tipo) {
    let pq = supabase.from("properties").select("id").is("deleted_at", null).limit(2000);
    if (f.operacion) pq = pq.eq("operation", f.operacion);
    if (f.tipo) pq = pq.eq("type", f.tipo);
    propertyIds = ((await pq).data ?? []).map((p) => p.id);
    if (propertyIds.length === 0) return { rows: [], count: 0 };
  }
  const page = f.page ?? 1;
  const size = f.pageSize ?? DEFAULT_PAGE_SIZE;
  let query = supabase
    .from("clients")
    .select(SELECT, { count: "exact" })
    .is("deleted_at", null)
    .eq("source", "web")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (!f.all) query = query.eq("owner_id", f.userId);
  if (f.ejecutivo) query = query.eq("owner_id", f.ejecutivo);
  if (f.estado) query = query.eq("status", f.estado);
  if (propertyIds) query = query.in("property_id", propertyIds);
  if (f.desde) query = query.gte("created_at", f.desde);
  if (f.conPropiedad) query = query.not("property_id", "is", null);
  if (f.q)
    query = query.or(`first_name.ilike.%${f.q}%,last_name.ilike.%${f.q}%,email.ilike.%${f.q}%`);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type RequestRow = Awaited<ReturnType<typeof listRequests>>["rows"][number];

/** Sin leer por pestana: mensajes de propiedades y (solo administracion) solicitudes del formulario. */
export async function countUnreadSplit(f: Pick<RequestFilters, "all" | "userId">): Promise<{
  properties: number;
  forms: number;
  whatsapp: number;
  chatbot: number;
  alliances: number;
}> {
  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .eq("source", "web")
    .is("read_at", null);
  if (!f.all) query = query.eq("owner_id", f.userId);
  const properties = (await query).count ?? 0;
  if (!f.all) return { properties, forms: 0, whatsapp: 0, chatbot: 0, alliances: 0 };
  const forms = await supabase
    .from("contact_requests")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  const whatsapp = await supabase
    .from("whatsapp_leads")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  const chatbot = await supabase
    .from("chatbot_leads")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  const alliances = await supabase
    .from("alliance_requests")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return {
    properties,
    forms: forms.count ?? 0,
    whatsapp: whatsapp.count ?? 0,
    chatbot: chatbot.count ?? 0,
    alliances: alliances.count ?? 0,
  };
}

/** Total sin leer (pin rojo del menu y del resumen): suma ambas pestanas. */
export async function countNewRequests(f: Pick<RequestFilters, "all" | "userId">): Promise<number> {
  const { properties, forms, whatsapp, chatbot, alliances } = await countUnreadSplit(f);
  return properties + forms + whatsapp + chatbot + alliances;
}
