"use server";

import { revalidatePath, updateTag } from "next/cache";
import { randomUUID } from "node:crypto";
import { isWebpHeader } from "@/lib/storage/keys";
import { deleteObjects, putObject } from "@/lib/storage/s3";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { z } from "zod";
import { COVER_MAX_BYTES, COVER_PREFIX } from "./cover";
import { DEFAULT_LOCALE, findSection, isLocale } from "./registry";
import { buildSectionSchema, readSectionForm } from "./schema";

export async function saveSectionAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission("cms.manage");
  const pageKey = String(formData.get("page") ?? "");
  const sectionKey = String(formData.get("section") ?? "");
  const localeRaw = String(formData.get("locale") ?? DEFAULT_LOCALE);
  const section = findSection(pageKey, sectionKey);
  // Solo se guardan secciones e idiomas declarados en el registro.
  if (!section || !isLocale(localeRaw)) return { ok: false, message: "Sección no válida." };

  const raw = readSectionForm(section, formData);
  const parsed = buildSectionSchema(section).safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      values: raw,
    };
  }

  const supabase = await createClient();
  const { data: previous } = await supabase
    .from("cms_sections")
    .select("content")
    .eq("page_key", pageKey)
    .eq("section_key", sectionKey)
    .eq("locale", localeRaw)
    .maybeSingle();
  const { error } = await supabase.from("cms_sections").upsert(
    {
      page_key: pageKey,
      section_key: sectionKey,
      locale: localeRaw,
      content: parsed.data,
      is_published: formData.get("is_published") === "on",
      updated_by: user.id,
    },
    { onConflict: "page_key,section_key,locale" },
  );
  if (error) return { ok: false, message: "No se pudo guardar. Inténtalo de nuevo.", values: raw };

  // Portadas reemplazadas o quitadas: se borran para no acumular archivos.
  const before = (previous?.content ?? {}) as Record<string, unknown>;
  const kept = new Set(Object.values(parsed.data));
  const stale = section.fields
    .filter((f) => f.type === "image")
    .map((f) => before[f.key])
    .filter((k): k is string => typeof k === "string" && k !== "" && !kept.has(k));
  await deleteObjects(stale).catch(() => undefined);

  revalidatePath("/panel/contenidos");
  // Invalida el cache de la web publica: el cambio se ve de inmediato.
  updateTag("cms");
  return { ok: true, message: "Contenido guardado.", values: raw };
}

/** Sube una portada ya reducida por el navegador y devuelve su clave; se asocia al guardar la sección. */
export async function uploadCoverAction(
  formData: FormData,
): Promise<{ key?: string; error?: string }> {
  await requirePermission("cms.manage");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > COVER_MAX_BYTES) {
    return { error: "La imagen es demasiado pesada." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isWebpHeader(bytes)) return { error: "El formato de la imagen no es válido." };
  const key = `${COVER_PREFIX}/${randomUUID()}.webp`;
  try {
    await putObject(key, bytes, "image/webp");
  } catch {
    return { error: "No se pudo subir la imagen. Inténtalo de nuevo." };
  }
  return { key };
}
