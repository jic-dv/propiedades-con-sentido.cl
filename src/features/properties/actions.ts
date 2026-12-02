"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/shared/lib/slug";
import type { FormState } from "@/shared/types/form-state";
import { propertySchema, readPropertyForm } from "./schema";

const GENERIC = "No se pudo guardar. Inténtalo de nuevo.";

function dbMessage(error: { code?: string }): string {
  if (error.code === "42501")
    return "No tienes permiso para esta operación (por ejemplo, publicar).";
  if (error.code === "23514") return "Algún dato no cumple las reglas de la propiedad.";
  return GENERIC;
}

export async function createPropertyAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission("properties.create");
  const raw = readPropertyForm(formData);
  const parsed = propertySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }

  // El sufijo aleatorio evita colisiones entre titulos iguales sin consultar antes (sin carrera).
  const slug = `${slugify(parsed.data.title) || "propiedad"}-${randomBytes(3).toString("hex")}`;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .insert({ ...parsed.data, slug, owner_id: user.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: dbMessage(error ?? {}), values: raw };

  revalidatePath("/panel/propiedades");
  updateTag("properties");
  // Tras crear se va al editor para subir las imagenes.
  redirect(`/panel/propiedades/${data.id}`);
}

export async function updatePropertyAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("properties.create");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: GENERIC };

  const raw = readPropertyForm(formData);
  const parsed = propertySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }

  const supabase = await createClient();
  // La RLS limita la actualizacion al dueno (o a quien gestiona todas). Sin filas afectadas = sin acceso.
  const { data, error } = await supabase
    .from("properties")
    .update(parsed.data)
    .eq("id", id.data)
    .is("deleted_at", null)
    .select("id");
  if (error) return { ok: false, message: dbMessage(error), values: raw };
  if (!data?.length) return { ok: false, message: "Propiedad no encontrada.", values: raw };

  revalidatePath("/panel/propiedades");
  updateTag("properties");
  revalidatePath(`/panel/propiedades/${id.data}`);
  return { ok: true, message: "Cambios guardados.", values: raw };
}

export async function deletePropertyAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("properties.create");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: GENERIC };

  const supabase = await createClient();
  // Borrado logico: se puede recuperar y no deja la web publica con enlaces rotos de golpe.
  const { data, error } = await supabase
    .from("properties")
    .update({ deleted_at: new Date().toISOString(), status: "archivada" })
    .eq("id", id.data)
    .is("deleted_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };

  revalidatePath("/panel/propiedades");
  updateTag("properties");
  redirect("/panel/propiedades");
}
