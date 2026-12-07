import { getAuthUser } from "@/lib/auth/dal";

/**
 * Cuenta de quien navega la web publica: nombre y rol, o null si no hay sesion activa. Lo pide el menu de la
 * cabecera desde el navegador, asi las paginas publicas no leen cookies y se sirven estaticas desde la CDN.
 */
export async function GET() {
  const user = await getAuthUser();
  const account =
    user && user.status === "active"
      ? { name: `${user.firstName} ${user.lastName}`.trim(), role: user.role.name }
      : null;
  return Response.json(account, { headers: { "Cache-Control": "private, no-store" } });
}
