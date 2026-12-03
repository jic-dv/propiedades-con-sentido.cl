import "server-only";
import { createClient } from "@/lib/supabase/server";

export type RegionOption = { id: number; name: string };
export type CommuneOption = { id: number; name: string; regionId: number };
export type CustomerOption = { id: string; name: string; email: string | null };

/** Orden geografico de norte a sur (no por codigo): Arica, Tarapaca, ... Magallanes. */
const REGION_ORDER = [15, 1, 2, 3, 4, 5, 13, 6, 7, 16, 8, 9, 14, 10, 11, 12];
const regionRank = (id: number) => {
  const i = REGION_ORDER.indexOf(id);
  return i === -1 ? REGION_ORDER.length : i;
};

/** Regiones y comunas de Chile para los selectores encadenados de la ubicacion. */
export async function loadLocations(): Promise<{
  regions: RegionOption[];
  communes: CommuneOption[];
}> {
  const supabase = await createClient();
  const [regions, communes] = await Promise.all([
    supabase.from("regions").select("id, name").order("id"),
    supabase.from("communes").select("id, name, region_id").order("name"),
  ]);
  return {
    regions: [...(regions.data ?? [])].sort((a, b) => regionRank(a.id) - regionRank(b.id)),
    communes: (communes.data ?? []).map((c) => ({ id: c.id, name: c.name, regionId: c.region_id })),
  };
}

/** Clientes que el usuario puede ver (la RLS limita a los propios, salvo quien gestiona todos). */
export async function loadCustomers(): Promise<CustomerOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("id, first_name, last_name, email")
    .is("deleted_at", null)
    .order("first_name")
    .limit(500);
  return (data ?? []).map((c) => ({
    id: c.id,
    name: `${c.first_name} ${c.last_name ?? ""}`.trim(),
    email: c.email,
  }));
}
