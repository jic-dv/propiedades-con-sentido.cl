"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

const createSchema = z.object({
  name: z.string().trim().min(2, "El nombre es muy corto").max(60, "El nombre es muy largo"),
});

export async function createRoleAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("roles.manage");
  const parsed = createSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const key = slugify(parsed.data.name);
  if (!/^[a-z][a-z0-9_]{1,31}$/.test(key)) {
    return { ok: false, message: "El nombre debe empezar con una letra." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("roles")
    .insert({ key, name: parsed.data.name })
    .select("id")
    .single();
  if (error) {
    return {
      ok: false,
      message: error.code === "23505" ? "Ya existe un rol con ese nombre." : GENERIC,
    };
  }
  redirect(`/panel/roles/${data.id}`);
}

const permissionsSchema = z.object({
  roleId: z.uuid(),
  keys: z.array(z.string().regex(/^[a-z_]+\.[a-z_]+$/)).max(100),
});

export async function updateRolePermissionsAction(
  _p: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("roles.manage");
  const parsed = permissionsSchema.safeParse({
    roleId: formData.get("roleId"),
    keys: formData.getAll("permission"),
  });
  if (!parsed.success) return { ok: false, message: "Solicitud no válida." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_role_permissions", {
    p_role_id: parsed.data.roleId,
    p_keys: [...new Set(parsed.data.keys)],
  });
  if (error) {
    if (error.code === "P0001") {
      return { ok: false, message: "El superadministrador tiene todos los permisos." };
    }
    if (error.code === "23503") return { ok: false, message: "Algún permiso no existe." };
    return { ok: false, message: GENERIC };
  }
  return { ok: true, message: "Permisos guardados." };
}

export async function deleteRoleAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("roles.manage");
  const id = z.uuid().safeParse(formData.get("roleId"));
  if (!id.success) return { ok: false, message: "Solicitud no válida." };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("roles")
    .delete({ count: "exact" })
    .eq("id", id.data);
  if (error) {
    if (error.code === "23503") {
      return { ok: false, message: "No se puede eliminar: hay usuarios con este rol." };
    }
    if (error.code === "P0001") {
      return { ok: false, message: "Los roles de sistema no se pueden eliminar." };
    }
    return { ok: false, message: GENERIC };
  }
  if (!count) return { ok: false, message: "El rol no existe." };
  redirect("/panel/roles");
}
