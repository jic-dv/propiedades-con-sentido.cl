"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { adminSetPasswordSchema } from "@/lib/auth/schemas";
import { deleteObjects } from "@/lib/storage/s3";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { saveAvatar } from "@/features/profile/avatar-server";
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
  if (error.message?.includes("ROLE_LOCKED"))
    return "El rol de un administrador está bloqueado y no se puede cambiar.";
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
  // El equipo de la web solo muestra cuentas activas: se actualiza al instante.
  updateTag("team");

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
  // Un administrador no baja de rol: el campo esta bloqueado (la base de datos tambien lo impide).
  const { data: target } = await supabase
    .from("profiles")
    .select("role:roles(key)")
    .eq("id", parsed.data.userId)
    .maybeSingle();
  if (target?.role?.key === "superadmin") {
    return {
      ok: false,
      message: "El rol de un administrador está bloqueado y no se puede cambiar.",
    };
  }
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
  updateTag("team");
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

  const { data: target } = await supabase
    .from("profiles")
    .select("avatar_key")
    .eq("id", parsed.data.userId)
    .maybeSingle();
  const { error } = await createAdminClient().auth.admin.deleteUser(parsed.data.userId);
  if (error) {
    return {
      ok: false,
      message: "No se pudo eliminar. Verifica que no sea el único superadministrador.",
    };
  }
  // Su foto ya no tiene dueno: se borra del almacenamiento.
  if (target?.avatar_key) await deleteObjects([target.avatar_key]).catch(() => undefined);
  updateTag("team");
  redirect("/panel/usuarios?mensaje=usuario-eliminado");
}

/** Contrasena aleatoria de 16 caracteres, sin simbolos ambiguos (0/O, 1/l/I). */
function generatePassword(): string {
  const alphabet = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(16);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/**
 * Crea la cuenta de un ejecutivo o administrador, ya activa y con el correo confirmado (no hay correo de
 * invitacion). La contrasena es la que escribe quien crea o una generada que se muestra una sola vez.
 * Es la unica forma de dar de alta usuarios: el registro publico esta deshabilitado.
 */
export async function createUserAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("users.manage");
  const values = raw(formData);
  // Nunca se devuelve la contrasena escrita para repoblar el formulario.
  const { password: _omit, ...safeValues } = values;
  void _omit;
  const parsed = createUserSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa los datos del usuario.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      values: safeValues,
    };
  }
  const { firstName, lastName, email, phone, roleId, passwordMode } = parsed.data;
  const password = passwordMode === "manual" ? (parsed.data.password ?? "") : generatePassword();

  const { data, error } = await createAdminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: firstName, last_name: lastName },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.status === 422) {
      return {
        ok: false,
        message: "Ya existe una cuenta con ese correo.",
        fieldErrors: { email: ["Ya existe una cuenta con este correo"] },
        values: safeValues,
      };
    }
    if (error?.code === "weak_password") {
      return {
        ok: false,
        message: "La contraseña es demasiado débil.",
        fieldErrors: { password: ["Elige una contraseña más segura"] },
        values: safeValues,
      };
    }
    return { ok: false, message: GENERIC, values: safeValues };
  }

  // El perfil nace pendiente y como ejecutivo: quien crea decide el rol, el telefono publico y lo deja activo.
  // Se hace con la sesion de quien crea para que las reglas de la base sigan aplicando.
  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ role_id: roleId, status: "active", phone })
    .eq("id", data.user.id);
  revalidatePath("/panel/usuarios");
  if (profileError) {
    return {
      ok: false,
      message: `La cuenta de ${email} se creó, pero no se pudo asignar rol y teléfono. Ábrela en Usuarios y corrígela.`,
    };
  }
  // Foto opcional: si falla, la cuenta ya existe y se puede subir despues desde su perfil.
  const avatar = formData.get("avatar");
  let avatarNote = "";
  if (avatar instanceof File && avatar.size > 0) {
    const saved = await saveAvatar(data.user.id, avatar);
    if (!saved.ok) avatarNote = " No se pudo guardar la foto: súbela luego desde su perfil.";
  }
  return {
    ok: true,
    message: `Cuenta creada para ${email}.${avatarNote}`,
    secret: passwordMode === "generate" ? password : undefined,
  };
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
