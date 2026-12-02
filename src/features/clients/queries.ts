import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PropertyOption } from "./client-form";

// Propiedades que el usuario puede ver (RLS), para vincular un cliente. Tope para no cargar de mas.
export async function loadPropertyOptions(): Promise<PropertyOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("id, title")
    .is("deleted_at", null)
    .order("title")
    .limit(300);
  return data ?? [];
}
