import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { clientEnv } from "@/lib/env/client";
import { hardenCookie } from "@/lib/supabase/cookies";
import type { Database } from "@/types/database";

export async function createClient() {
  // El cliente de Auth usa Date.now() al inicializarse: debe ocurrir en tiempo de request.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, hardenCookie(options));
            }
          } catch {
            // Llamado desde un Server Component: el proxy ya refresca la sesion.
          }
        },
      },
    },
  );
}
