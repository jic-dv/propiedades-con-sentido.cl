"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { z } from "zod";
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

  revalidatePath("/panel/contenidos");
  // Invalida el cache de la web publica: el cambio se ve de inmediato.
  updateTag("cms");
  return { ok: true, message: "Contenido guardado.", values: raw };
}
