import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const CONTACT_LIMIT = 8;
export const CONTACT_WINDOW = "1 hour";

/** IP del cliente segun el proxy de la plataforma (Vercel fija estas cabeceras). Sin cabecera (local), null. */
async function clientIp(): Promise<string | null> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || null;
}

/**
 * Registra el intento y dice si el origen sigue dentro del limite. Guarda solo un hash del IP.
 * Si no hay IP (desarrollo local) no limita; si la BD falla, deja pasar para no bloquear contactos legitimos:
 * el captcha y la deduplicacion siguen activos.
 */
export async function contactAllowed(): Promise<boolean> {
  const ip = await clientIp();
  if (!ip) return true;
  const keyHash = createHash("sha256")
    .update(`${serverEnv.SUPABASE_SECRET_KEY}:${ip}`)
    .digest("hex");
  const { data, error } = await createAdminClient().rpc("register_contact_attempt", {
    p_key_hash: keyHash,
    p_limit: CONTACT_LIMIT,
    p_window: CONTACT_WINDOW,
  });
  if (error) return true;
  return data === true;
}
