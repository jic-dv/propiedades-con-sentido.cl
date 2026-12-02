import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CommuneOption } from "./property-form";

export async function loadCommunes(): Promise<CommuneOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("communes")
    .select("id, name, region:regions(name)")
    .order("name");
  return (data ?? []).map((c) => ({ id: c.id, name: c.name, region: c.region?.name ?? "Otras" }));
}
