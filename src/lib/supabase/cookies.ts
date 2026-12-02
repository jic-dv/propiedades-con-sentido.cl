import type { CookieOptions } from "@supabase/ssr";

// Toda la autenticacion ocurre en el servidor: la cookie de sesion no necesita
// ser legible desde JavaScript, asi que un XSS no puede exfiltrarla.
export function hardenCookie(options: CookieOptions): CookieOptions {
  return {
    ...options,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
