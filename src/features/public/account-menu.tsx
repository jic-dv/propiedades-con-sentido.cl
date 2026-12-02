import "server-only";
import { getAuthUser } from "@/lib/auth/dal";
import AccountDropdown, { AccountInline, type AccountUser } from "./account-dropdown";

async function currentAccount(): Promise<AccountUser | null> {
  const user = await getAuthUser();
  // Solo cuentas activas ven el acceso al panel; el resto ve la invitacion a ingresar.
  if (!user || user.status !== "active") return null;
  return { name: `${user.firstName} ${user.lastName}`.trim(), role: user.role.name };
}

/** Lee la sesion en el servidor: va dentro de Suspense para no volver dinamica toda la pagina. */
export default async function AccountMenu({ variant }: { variant: "dropdown" | "inline" }) {
  const user = await currentAccount();
  return variant === "inline" ? <AccountInline user={user} /> : <AccountDropdown user={user} />;
}
