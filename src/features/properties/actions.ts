"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/shared/lib/slug";
import type { FormState } from "@/shared/types/form-state";
import { STATUS_LABEL, propertyStatuses } from "./constants";
import { toPrivateData, toRow } from "./mapping";
import { issuesByPath, propertyPayloadSchema } from "./payload";

const GENERIC = "No se pudo guardar. Inténtalo de nuevo.";
const REVIEW = "Revisa los datos marcados en rojo.";

const PROPERTY_LIMIT = 50;
const LIMIT_MESSAGE = `El número máximo de propiedades de este plan es de ${PROPERTY_LIMIT}. Comunícate con el administrador a través de Soporte.`;
const SUPPORT_LINK = { label: "Ir a Soporte", href: "/panel/soporte/nuevo" } as const;

function dbMessage(error: { code?: string; message?: string }): string {
  if (error.message?.includes("LIMIT_PROPERTIES")) return LIMIT_MESSAGE;
  if (error.code === "42501")
    return "No tienes permiso para esta operación (por ejemplo, publicar).";
  if (error.code === "23514") return "Algún dato no cumple las reglas de la propiedad.";
  return GENERIC;
}

/**
 * Crea o actualiza una propiedad a partir del payload agrupado por pasos (campo `payload`, JSON).
 * `intent`: "save" guarda y "photos" guarda y lleva a subir las fotos de la propiedad.
 * Las imagenes se suben despues, ya con el id de la propiedad.
 */
/**
 * La ficha publica se prerenderiza: ademas del tag de datos se invalida su ruta exacta, para que la primera visita
 * despues del cambio ya vea el estado nuevo (si no, esa primera respuesta podia salir con los datos anteriores).
 */
function revalidatePublicProperty(slug: string | null | undefined) {
  updateTag("properties");
  if (slug) revalidatePath(`/propiedades/${slug}`);
}

export async function savePropertyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission("properties.create");

  let json: unknown;
  try {
    json = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { ok: false, message: GENERIC };
  }
  const parsed = propertyPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, message: REVIEW, fieldErrors: issuesByPath(parsed.error) };
  }
  const payload = parsed.data;
  // Id elegido por el navegador para una propiedad nueva: si se reintenta un guardado cuya respuesta se perdio,
  // no se crea otra.
  const draftId = z.uuid().safeParse(formData.get("draftId"));
  const rawId = formData.get("id");
  const id = rawId ? z.uuid().safeParse(rawId) : null;
  if (id && !id.success) return { ok: false, message: GENERIC };
  const intent = formData.get("intent") === "photos" ? "photos" : "save";

  const supabase = await createClient();

  // La comuna debe pertenecer a la region elegida.
  const { data: commune } = await supabase
    .from("communes")
    .select("id")
    .eq("id", payload.location.communeId ?? -1)
    .eq("region_id", payload.location.regionId ?? -1)
    .maybeSingle();
  if (!commune) {
    return {
      ok: false,
      message: REVIEW,
      fieldErrors: { "location.communeId": ["Elige una comuna de la región"] },
    };
  }

  // El cliente vinculado debe ser uno al que el usuario tiene acceso (la RLS filtra el resto).
  if (payload.main.customerId) {
    const { data: customer } = await supabase
      .from("clients")
      .select("id")
      .eq("id", payload.main.customerId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!customer) {
      return {
        ok: false,
        message: REVIEW,
        fieldErrors: { "main.customerId": ["Elige un cliente de tu cartera"] },
      };
    }
  }

  const row = toRow(payload);
  let propertyId: string;
  let publicSlug: string | null = null;

  let existingId = id?.success ? id.data : null;
  if (!existingId && draftId.success) {
    const { data: mine } = await supabase
      .from("properties")
      .select("id")
      .eq("id", draftId.data)
      .eq("owner_id", user.id)
      .maybeSingle();
    existingId = mine?.id ?? null;
  }

  if (existingId) {
    // La RLS limita la actualizacion al dueno (o a quien gestiona todas). Sin filas = sin acceso.
    const { data, error } = await supabase
      .from("properties")
      .update(row)
      .eq("id", existingId)
      .is("deleted_at", null)
      .select("id, slug");
    if (error) return { ok: false, message: dbMessage(error) };
    if (!data?.length) return { ok: false, message: "Propiedad no encontrada." };
    propertyId = existingId;
    publicSlug = data[0]?.slug ?? null;
  } else {
    // El sufijo aleatorio evita colisiones entre titulos iguales sin consultar antes (sin carrera).
    const { count } = await supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null);
    if ((count ?? 0) >= PROPERTY_LIMIT) {
      return { ok: false, message: LIMIT_MESSAGE, link: SUPPORT_LINK };
    }
    const slug = `${slugify(payload.main.title) || "propiedad"}-${randomBytes(3).toString("hex")}`;
    const { data, error } = await supabase
      .from("properties")
      .insert({ ...row, slug, owner_id: user.id, ...(draftId.success ? { id: draftId.data } : {}) })
      .select("id")
      .single();
    if (error || !data) {
      const limit = error?.message?.includes("LIMIT_PROPERTIES");
      return { ok: false, message: dbMessage(error ?? {}), link: limit ? SUPPORT_LINK : undefined };
    }
    propertyId = data.id;
  }

  const { error: privateError } = await supabase
    .from("property_private")
    .upsert({ property_id: propertyId, data: toPrivateData(payload) });

  revalidatePath("/panel/propiedades");
  revalidatePath(`/panel/propiedades/${propertyId}`);
  revalidatePublicProperty(publicSlug);

  // La propiedad ya quedó guardada: se avisa para que no se pierdan los datos internos sin saberlo.
  if (privateError && id) {
    return {
      ok: false,
      message: "Se guardó la propiedad, pero no sus datos internos. Guarda de nuevo.",
    };
  }

  if (intent === "photos" && !id)
    redirect(`/panel/propiedades/${propertyId}?tab=fotos&mensaje=propiedad-creada`);
  if (intent === "photos") redirect(`/panel/propiedades/${propertyId}?tab=fotos`);
  if (!id) redirect(`/panel/propiedades/${propertyId}?mensaje=propiedad-creada`);
  return { ok: true, message: "Cambios guardados." };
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
    .select("id, slug");
  if (error || !data?.length) return { ok: false, message: GENERIC };

  revalidatePath("/panel/propiedades");
  revalidatePublicProperty(data[0]?.slug);
  redirect("/panel/propiedades?mensaje=propiedad-eliminada");
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(propertyStatuses) });

/** Cambia solo el estado de una propiedad (desde la tabla). La RLS limita quien puede hacerlo. */
export async function updatePropertyStatusAction(
  input: unknown,
): Promise<{ ok: boolean; message: string }> {
  await requirePermission("properties.create");
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .is("deleted_at", null)
    .select("id, commune_id, slug");
  if (error) {
    return {
      ok: false,
      message:
        error.code === "23514"
          ? "Para activarla, la propiedad necesita una comuna. Edítala y complétala."
          : dbMessage(error),
    };
  }
  if (!data?.length) return { ok: false, message: "No tienes permiso para cambiar este estado." };
  revalidatePath("/panel/propiedades");
  revalidatePath(`/panel/propiedades/${parsed.data.id}`);
  revalidatePublicProperty(data[0]?.slug);
  return { ok: true, message: `Estado: ${STATUS_LABEL[parsed.data.status]}.` };
}
