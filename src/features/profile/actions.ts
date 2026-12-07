"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { updatePasswordSchema } from "@/lib/auth/schemas";
import { requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { optionalPhoneSchema } from "@/shared/lib/phone-schema";
import type { FormState } from "@/shared/types/form-state";
import { saveAvatar } from "./avatar-server";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Ingresa ${label}`)
    .max(80, `${label} es demasiado largo`)
    .regex(NAME_PATTERN, `${label} contiene caracteres no válidos`);

const profileSchema = z.object({
  firstName: personName("tu nombre"),
  lastName: personName("tu apellido"),
  phone: optionalPhoneSchema,
});

/** Cada persona actualiza solo sus datos de contacto; rol, estado y correo siguen siendo de administracion. */
export async function updateProfileAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireActiveUser();
  const parsed = profileSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const supabase = await createClient();
  const { error, data } = await supabase
    .from("profiles")
    .update({
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      phone: parsed.data.phone,
    })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length) {
    return { ok: false, message: "No se pudo guardar tu perfil. Inténtalo de nuevo." };
  }
  revalidatePath("/panel", "layout");
  // Nombre y cargo se ven en el equipo de la web.
  updateTag("team");
  return { ok: true, message: "Perfil actualizado." };
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa tu contraseña actual").max(200),
});

/** Cambia la contrasena de quien tiene la sesion: exige la actual y cierra las demas sesiones abiertas. */
export async function changePasswordAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireActiveUser();
  const current = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
  });
  const next = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!current.success || !next.success) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: {
        ...(current.success ? {} : z.flattenError(current.error).fieldErrors),
        ...(next.success ? {} : z.flattenError(next.error).fieldErrors),
      } as Record<string, string[]>,
    };
  }

  const supabase = await createClient();
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: current.data.currentPassword,
  });
  if (authError) {
    return { ok: false, fieldErrors: { currentPassword: ["La contraseña actual no es correcta"] } };
  }
  const { error } = await supabase.auth.updateUser({ password: next.data.password });
  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, fieldErrors: { password: ["Elige una contraseña más segura"] } };
    }
    if (error.code === "same_password") {
      return { ok: false, fieldErrors: { password: ["La nueva contraseña debe ser distinta"] } };
    }
    return { ok: false, message: "No se pudo cambiar la contraseña. Inténtalo de nuevo." };
  }
  // Cierra el resto de las sesiones (otros dispositivos); esta se mantiene.
  await supabase.auth.signOut({ scope: "others" });
  return { ok: true, message: "Contraseña actualizada. Se cerraron tus otras sesiones." };
}

/** Cambia el avatar de quien tiene la sesion. Recibe el archivo ya reducido a WebP por el navegador. */
export async function setAvatarAction(
  formData: FormData,
): Promise<{ ok: boolean; message: string }> {
  const user = await requireActiveUser();
  const file = formData.get("avatar");
  if (!(file instanceof File)) return { ok: false, message: "Elige una imagen." };
  const res = await saveAvatar(user.id, file);
  if (res.ok) updateTag("team");
  return res.ok ? { ok: true, message: "Foto de perfil actualizada." } : res;
}

/** Quita el avatar: vuelven a verse las iniciales. */
export async function removeAvatarAction(): Promise<{ ok: boolean; message: string }> {
  const user = await requireActiveUser();
  const res = await saveAvatar(user.id, null);
  if (res.ok) updateTag("team");
  return res.ok ? { ok: true, message: "Foto de perfil eliminada." } : res;
}
