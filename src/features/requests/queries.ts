import "server-only";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/shared/lib/list-params";
import type { ClientStatus } from "@/features/clients/constants";

// Solicitudes de clientes = consultas que un visitante envio desde la ficha de una propiedad del corredor.
// Los contactos generales de la web siguen llegando a Clientes, pero no son solicitudes por propiedad.
// Se guardan como clientes (origen "web") ligados a la propiedad y al corredor que la publico, asi el CRM
// sigue siendo una sola fuente. La RLS de `clients` ya decide quien ve que: cada corredor solo las suyas
// y quien gestiona todo (administrador) todas, que puede filtrar por corredor.

const SELECT =
  "id, first_name, last_name, email, phone, message, status, created_at, property:properties(id, title, slug, type, operation, price, currency, commune:communes(name), cover:property_images(storage_key, width, height, position)), owner:profiles!clients_owner_id_fkey(first_name, last_name)";

export type RequestFilters = {
  /** Cuando es false, se limita al propio usuario (ademas de la RLS). */
  all: boolean;
  userId: string;
  estado?: ClientStatus;
  corredor?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function listRequests(f: RequestFilters) {
  const supabase = await createClient();
  const page = f.page ?? 1;
  const size = f.pageSize ?? PAGE_SIZE;
  let query = supabase
    .from("clients")
    .select(SELECT, { count: "exact" })
    .is("deleted_at", null)
    .eq("source", "web")
    .not("property_id", "is", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (!f.all) query = query.eq("owner_id", f.userId);
  if (f.corredor) query = query.eq("owner_id", f.corredor);
  if (f.estado) query = query.eq("status", f.estado);
  if (f.q)
    query = query.or(`first_name.ilike.%${f.q}%,last_name.ilike.%${f.q}%,email.ilike.%${f.q}%`);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type RequestRow = Awaited<ReturnType<typeof listRequests>>["rows"][number];

/** Solicitudes sin atender (estado "nuevo"), con el mismo alcance por rol. */
export async function countNewRequests(f: Pick<RequestFilters, "all" | "userId">): Promise<number> {
  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .eq("source", "web")
    .not("property_id", "is", null)
    .eq("status", "nuevo");
  if (!f.all) query = query.eq("owner_id", f.userId);
  return (await query).count ?? 0;
}
