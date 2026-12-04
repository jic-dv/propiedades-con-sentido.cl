import "server-only";
import { serverEnv } from "@/lib/env/server";

/** Verifica el token de Turnstile en el servidor. */
export async function verifyCaptcha(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: serverEnv.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    // Si no se puede verificar, se rechaza: es mejor pedir reintentar que dejar pasar bots.
    return false;
  }
}
