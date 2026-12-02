"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";

const idSchema = z.uuid();

const statusSchema = z.object({
  userId: idSchema,
  status: z.enum(["active", "disabled"]),
});
const roleSchema = z.object({ userId: idSchema, roleId: idSchema });
const deleteSchema = z.object({ userId: idSchema, confirm: z.literal("on") });

const DENIED = "No tienes permiso para realizar esta acción.";
const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

function mapDbError(error: { code?: string; message: string }): string {
  if (error.code === "42501") return DENIED;
  if (error.code === "P0001") return "Debe existir al menos un superadministrador activo.";
  return GENERIC;
}

function raw(formData: FormData) {
  return Object.fromEntries(
    [...formData.entries()].filter((e): e is [string, string] => typeof e[1] === "string"),
  );
}

export async function setUserStatusAction(_p: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.manage");
  const parsed = statusSchema.safeParse(raw(formData));
  if (!parsed.success) return { ok: false, message: "Solicitud no válida." };
  if (parsed.data.userId === actor.id && parsed.data.status === "disabled") {
    return { ok: false, message: "No puedes deshabilitar tu propia cuenta." };
  }

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles")
    .update({ status: parsed.data.status }, { count: "exact" })
    .eq("id", parsed.data.userId);
  if (error) return { ok: false, message: mapDbError(error) };
  if (!count) return { ok: false, message: "El usuario no existe." };

  return {
    ok: true,
    message: parsed.data.status === "active" ? "Cuenta activada." : "Cuenta deshabilitada.",
  };
}

export async function setUserRoleAction(_p: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.manage");
  const parsed = roleSchema.safeParse(raw(formData));
  if (!parsed.success) return { ok: false, message: "Solicitud no válida." };
  if (parsed.data.userId === actor.id) {
    return { ok: false, message: "No puedes cambiar tu propio rol." };
  }

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles")
    .update({ role_id: parsed.data.roleId }, { count: "exact" })
    .eq("id", parsed.data.userId);
  if (error) {
    return {
      ok: false,
      message: error.code === "23503" ? "El rol no existe." : mapDbError(error),
    };
  }
  if (!count) return { ok: false, message: "El usuario no existe." };
  return { ok: true, message: "Rol actualizado." };
}

export async function deleteUserAction(_p: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("users.manage");
  const parsed = deleteSchema.safeParse(raw(formData));
  if (!parsed.success)
    return { ok: false, message: "Confirma que entiendes que no se puede deshacer." };
  if (parsed.data.userId === actor.id) {
    return { ok: false, message: "No puedes eliminar tu propia cuenta." };
  }

  // Propiedades y clientes bloquean la eliminacion: hay que reasignarlos antes.
  const supabase = await createClient();
  const [props, clients] = await Promise.all([
    supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", parsed.data.userId),
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", parsed.data.userId),
  ]);
  if ((props.count ?? 0) > 0 || (clients.count ?? 0) > 0) {
    return {
      ok: false,
      message: `El usuario tiene ${props.count ?? 0} propiedades y ${clients.count ?? 0} clientes. Reasígnalos o elimínalos antes de borrar la cuenta.`,
    };
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(parsed.data.userId);
  if (error) {
    return {
      ok: false,
      message: "No se pudo eliminar. Verifica que no sea el único superadministrador.",
    };
  }
  redirect("/panel/usuarios?mensaje=usuario-eliminado");
}
