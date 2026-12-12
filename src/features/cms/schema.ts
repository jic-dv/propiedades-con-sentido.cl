import { z } from "zod";
import { COVER_KEY } from "./cover";
import type { FieldDef, SectionDef } from "./registry";
import { parseVideoUrl, VIDEO_PROVIDERS } from "./video";

// Solo rutas internas o https: evita javascript: y otros esquemas en enlaces editables.
export function isSafeUrl(value: string): boolean {
  if (value === "") return true;
  if (value.startsWith("/") && !value.startsWith("//")) return !/[\s\\]/.test(value);
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function fieldSchema(field: FieldDef) {
  const base = z.string().trim().max(field.max, `Máximo ${field.max} caracteres`);
  if (field.type === "url") {
    return base.refine(isSafeUrl, "Usa una ruta que empiece con / o un enlace https://");
  }
  if (field.type === "video") {
    return base.refine(
      (v) => v === "" || parseVideoUrl(v) !== null,
      `Enlace no reconocido. Usa ${VIDEO_PROVIDERS}.`,
    );
  }
  if (field.type === "image") {
    return base.refine((v) => v === "" || COVER_KEY.test(v), "La portada no es válida.");
  }
  return base;
}

// Construye el schema de una seccion a partir de su definicion: ignora cualquier campo no declarado.
export function buildSectionSchema(section: SectionDef) {
  return z.object(Object.fromEntries(section.fields.map((f) => [f.key, fieldSchema(f)])));
}

export function readSectionForm(section: SectionDef, formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of section.fields) {
    const v = formData.get(f.key);
    out[f.key] = typeof v === "string" ? v : "";
  }
  return out;
}

// Mezcla lo guardado con los valores por defecto: un campo vacio o ausente usa el valor por defecto.
export function mergeContent(section: SectionDef, stored: unknown): Record<string, string> {
  const source =
    stored && typeof stored === "object" && !Array.isArray(stored)
      ? (stored as Record<string, unknown>)
      : {};
  const out: Record<string, string> = {};
  for (const f of section.fields) {
    const v = source[f.key];
    out[f.key] = typeof v === "string" && v.trim() !== "" ? v : (section.defaults[f.key] ?? "");
  }
  return out;
}
