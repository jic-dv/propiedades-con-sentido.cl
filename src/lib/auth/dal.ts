import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarKey: string | null;
  status: "pending" | "active" | "disabled";
  role: { key: string; name: string };
  permissions: ReadonlySet<string>;
};

// Verifica la sesion contra el servidor de Auth (no confia solo en la cookie)
// y carga perfil, rol y permisos. Sin cache entre requests: un usuario
// deshabilitado debe perder el acceso de inmediato.
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, email, first_name, last_name, avatar_key, status, role:roles(key, name, role_permissions(permission_key))",
    )
    .eq("id", auth.user.id)
    .single();
  if (!profile?.role) return null;

  const isSuperadmin = profile.role.key === "superadmin";
  const permissions = new Set(
    isSuperadmin ? ["*"] : profile.role.role_permissions.map((rp) => rp.permission_key),
  );

  return {
    id: profile.id,
    email: profile.email,
    firstName: profile.first_name,
    lastName: profile.last_name,
    avatarKey: profile.avatar_key,
    status: profile.status,
    role: { key: profile.role.key, name: profile.role.name },
    permissions,
  };
});

export function can(user: AuthUser, permission: string): boolean {
  return (
    user.status === "active" && (user.permissions.has("*") || user.permissions.has(permission))
  );
}

/** Para paginas del panel: exige sesion y cuenta activa. */
export async function requireActiveUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) redirect("/ingresar");
  if (user.status === "pending") redirect("/pendiente-aprobacion");
  if (user.status === "disabled") redirect("/ingresar?motivo=deshabilitada");
  return user;
}

/** Para autorizar acciones concretas: exige un permiso, no solo sesion. */
export async function requirePermission(permission: string): Promise<AuthUser> {
  const user = await requireActiveUser();
  if (!can(user, permission)) redirect("/panel?motivo=sin-permiso");
  return user;
}
