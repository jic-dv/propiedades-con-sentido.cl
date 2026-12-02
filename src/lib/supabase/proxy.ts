import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { clientEnv } from "@/lib/env/client";
import { hardenCookie } from "@/lib/supabase/cookies";
import type { Database } from "@/types/database";

// Rutas que requieren sesion. Es un filtro grueso: la autorizacion real vive en
// el DAL (src/lib/auth/dal.ts), que se invoca en cada pagina y accion protegida.
const PROTECTED_PREFIXES = ["/panel"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, hardenCookie(options));
          }
        },
      },
    },
  );

  // getClaims valida la firma del JWT y refresca la sesion si corresponde.
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  const redirectTo = (path: string, search = "") => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = search;
    const redirect = NextResponse.redirect(url);
    // Conserva las cookies de sesion refrescadas.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!isAuthenticated && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return redirectTo("/ingresar", `?siguiente=${encodeURIComponent(pathname)}`);
  }
  // Las paginas solo para invitados (ingresar, registro...) redirigen al panel desde
  // el propio componente, tras verificar al usuario contra el servidor: un JWT valido
  // de un usuario eliminado provocaria un bucle de redirecciones aqui.

  return response;
}
