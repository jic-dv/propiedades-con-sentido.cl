import "server-only";
import { createClient } from "@supabase/supabase-js";
import { clientEnv } from "@/lib/env/client";
import { serverEnv } from "@/lib/env/server";
import type { Database } from "@/types/database";

// Cliente con la clave secreta: SALTA RLS. Usar solo despues de verificar el
// permiso con requirePermission() y solo para operaciones de la Admin API de Auth.
export function createAdminClient() {
  return createClient<Database>(clientEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Sin cache de fetch de Next: el cache de la web publica lo manejan "use cache" y sus etiquetas. Con el cache de
    // fetch (que se guarda en disco y sobrevive a reinicios) una lectura puede devolver datos viejos.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
