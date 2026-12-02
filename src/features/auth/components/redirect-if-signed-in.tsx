import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/dal";

/** Para paginas solo de invitados: si hay una sesion valida, envia al panel. */
export default async function RedirectIfSignedIn() {
  const user = await getAuthUser();
  if (user) redirect("/panel");
  return null;
}
