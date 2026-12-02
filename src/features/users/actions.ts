"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { adminSetPasswordSchema } from "@/lib/auth/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { createUserSchema } from "./schema";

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

/**
 * Crea la cuenta de un corredor o administrador y le envia una invitacion por correo para elegir su contrasena.
 * Es la unica forma de dar de alta usuarios: el registro publico esta deshabilitado.
 */
export async function createUserAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("users.manage");
  const values = raw(formData);
  const parsed = createUserSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      values,
    };
  }
  const { firstName, lastName, email, roleId } = parsed.data;

  const { data, error } = await createAdminClient().auth.admin.inviteUserByEmail(email, {
    data: { first_name: firstName, last_name: lastName },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.status === 422) {
      return {
        ok: false,
        fieldErrors: { email: ["Ya existe una cuenta con este correo"] },
        values,
      };
    }
    if (error?.status === 429 || error?.code === "over_email_send_rate_limit") {
      return {
        ok: false,
        message: "Se enviaron muchas invitaciones. Espera unos minutos.",
        values,
      };
    }
    return { ok: false, message: GENERIC, values };
  }

  // El perfil nace pendiente y como corredor: quien invita decide el rol y lo deja activo.
  // Se hace con la sesion de quien invita para que las reglas de la base sigan aplicando.
  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ role_id: roleId, status: "active" })
    .eq("id", data.user.id);
  revalidatePath("/panel/usuarios");
  if (profileError) {
    return {
      ok: false,
      message: `La invitación se envió a ${email}, pero no se pudo asignar el rol. Ábrelo en Usuarios y corrígelo.`,
    };
  }
  return { ok: true, message: `Cuenta creada. Enviamos una invitación a ${email}.` };
}

/**
 * Cambia la contrasena de otra cuenta (por ejemplo, si la persona la olvido). Solo quien gestiona usuarios.
 * Se hace con el cliente de administracion y el valor nunca se devuelve ni se registra.
 */
export async function setUserPasswordAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("users.manage");
  const parsed = adminSetPasswordSchema.safeParse(raw(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Solicitud no válida.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const { error } = await createAdminClient().auth.admin.updateUserById(parsed.data.userId, {
    password: parsed.data.password,
  });
  if (error) {
    return {
      ok: false,
      message: error.code === "weak_password" ? "La contraseña es demasiado débil." : GENERIC,
    };
  }
  return {
    ok: true,
    message: "Contraseña actualizada. Compártela con la persona por un canal seguro.",
  };
}
