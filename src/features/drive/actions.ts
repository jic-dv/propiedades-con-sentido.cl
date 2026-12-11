"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { subtreeIds, type DriveFolder } from "./model";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  DocsBucket,
  deleteObjects as deleteIn,
  headObject as headIn,
  presignGet,
  presignPutFile,
  readFirstBytes as readIn,
} from "@/lib/storage/s3";
import {
  DRIVE_SECTIONS,
  FILE_TYPES,
  FOLDER_COLORS,
  MAX_FILES_PER_SECTION,
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_BYTES,
  MAX_FOLDERS_PER_SECTION,
  STORAGE_KEY_PATTERN,
  checkFile,
  cleanBaseName,
  driveKey,
  hasValidSignature,
  normalizeUrl,
  splitFileName,
} from "./constants";

// Todo el Drive vive en el bucket privado de documentos.
const deleteObjects = (keys: string[]) => deleteIn(keys, DocsBucket);
const headObject = (key: string) => headIn(key, DocsBucket);
const readFirstBytes = (key: string, count: number) => readIn(key, count, DocsBucket);

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const section = z.enum(DRIVE_SECTIONS);
const folderId = z.uuid().nullable();

export type Result<T = object> = ({ ok: true } & T) | { ok: false; message: string };

const done = () => revalidatePath("/panel/archivos");
const name80 = z
  .string()
  .transform((v) => cleanBaseName(v, 80))
  .pipe(z.string().min(1, "Escribe un nombre").max(80));

function ownerName(u: { firstName: string; lastName: string }) {
  return `${u.firstName} ${u.lastName}`.trim() || "Sin nombre";
}

// ---------------------------------------------------------------- carpetas

export async function createFolderAction(input: unknown): Promise<Result<{ id: string }>> {
  const user = await requirePermission("drive.create");
  const p = z.object({ section, name: name80, parentId: folderId }).safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "Datos no válidos." };
  const supabase = await createClient();
  const { count } = await supabase
    .from("drive_folders")
    .select("id", { count: "exact", head: true })
    .eq("section", p.data.section);
  if ((count ?? 0) >= MAX_FOLDERS_PER_SECTION) {
    return { ok: false, message: `Se admiten hasta ${MAX_FOLDERS_PER_SECTION} carpetas.` };
  }
  const { data, error } = await supabase
    .from("drive_folders")
    .insert({
      section: p.data.section,
      parent_id: p.data.parentId,
      name: p.data.name,
      owner_id: user.id,
      owner_name: ownerName(user),
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: GENERIC };
  done();
  return { ok: true, id: data.id };
}

export async function renameFolderAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z.object({ id: z.uuid(), name: name80 }).safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "Datos no válidos." };
  const { error } = await (
    await createClient()
  )
    .from("drive_folders")
    .update({ name: p.data.name })
    .eq("id", p.data.id);
  if (error) return { ok: false, message: GENERIC };
  done();
  return { ok: true };
}

export async function setFolderColorAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z.object({ id: z.uuid(), color: z.enum(FOLDER_COLORS) }).safeParse(input);
  if (!p.success) return { ok: false, message: "Color no válido." };
  const { error } = await (
    await createClient()
  )
    .from("drive_folders")
    .update({ color: p.data.color })
    .eq("id", p.data.id);
  if (error) return { ok: false, message: GENERIC };
  done();
  return { ok: true };
}

/** Elimina la carpeta y todo su contenido (subcarpetas y archivos), incluidos los objetos del almacenamiento. */
export async function deleteFolderAction(input: unknown): Promise<Result> {
  await requirePermission("drive.delete");
  const p = z.object({ id: z.uuid() }).safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const supabase = await createClient();
  const { data: all } = await supabase.from("drive_folders").select("id, parent_id");
  const ids = [
    ...subtreeIds(
      (all ?? []).map((f) => ({ id: f.id, parent_id: f.parent_id }) as DriveFolder),
      p.data.id,
    ),
  ];
  const { data: files } = await supabase
    .from("drive_files")
    .select("storage_key")
    .in("folder_id", ids);
  // Las filas de archivos y subcarpetas caen en cascada.
  const { error } = await supabase.from("drive_folders").delete().eq("id", p.data.id);
  if (error) return { ok: false, message: GENERIC };
  try {
    await deleteObjects((files ?? []).flatMap((f) => (f.storage_key ? [f.storage_key] : [])));
  } catch {
    // Los registros ya no existen; un objeto huerfano no es visible para nadie.
  }
  done();
  return { ok: true };
}

export async function moveFolderAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z.object({ id: z.uuid(), parentId: folderId }).safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const { error } = await (
    await createClient()
  )
    .from("drive_folders")
    .update({ parent_id: p.data.parentId })
    .eq("id", p.data.id);
  if (error) {
    return {
      ok: false,
      message: error.message.includes("niveles")
        ? "Se admiten como máximo 8 niveles de carpetas."
        : "No se puede mover una carpeta dentro de sí misma o de su contenido.",
    };
  }
  done();
  return { ok: true };
}

// ---------------------------------------------------------------- subida

const uploadRequest = z.object({
  section,
  folderId,
  files: z
    .array(z.object({ name: z.string().max(300), size: z.number().int().positive() }))
    .min(1)
    .max(MAX_FILES_PER_UPLOAD),
});

export type UploadTicket = { name: string; key: string; url: string; contentType: string };

/** Paso 1: valida nombre, formato y peso, y emite URLs firmadas (el navegador sube directo al almacenamiento). */
export async function requestUploadAction(
  input: unknown,
): Promise<Result<{ tickets: UploadTicket[] }>> {
  await requirePermission("drive.create");
  const p = uploadRequest.safeParse(input);
  if (!p.success) return { ok: false, message: "Archivos no válidos." };
  for (const f of p.data.files) {
    const check = checkFile(f.name, f.size);
    if (!check.ok) return { ok: false, message: check.message };
  }
  const supabase = await createClient();
  const { count } = await supabase
    .from("drive_files")
    .select("id", { count: "exact", head: true })
    .eq("section", p.data.section);
  if ((count ?? 0) + p.data.files.length > MAX_FILES_PER_SECTION) {
    return { ok: false, message: `Se admiten hasta ${MAX_FILES_PER_SECTION} archivos.` };
  }
  try {
    const tickets = await Promise.all(
      p.data.files.map(async (f) => {
        const { ext } = splitFileName(f.name);
        const contentType = FILE_TYPES[ext]!.mime;
        const key = driveKey(p.data.section, randomUUID(), ext);
        return {
          name: f.name,
          key,
          contentType,
          url: await presignPutFile(key, f.size, contentType),
        };
      }),
    );
    return { ok: true, tickets };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

/** Verifica en el servidor lo realmente subido: existencia, peso y contenido. Si algo no cuadra, borra el objeto. */
async function inspectUpload(key: string, name: string) {
  if (!STORAGE_KEY_PATTERN.test(key)) return null;
  const ext = key.slice(key.lastIndexOf(".") + 1);
  if (splitFileName(name).ext !== ext) return null;
  const head = await headObject(key);
  if (!head || head.size <= 0 || head.size > MAX_FILE_BYTES) {
    if (head) await deleteObjects([key]);
    return null;
  }
  const bytes = await readFirstBytes(key, 512);
  if (!hasValidSignature(ext, bytes)) {
    await deleteObjects([key]);
    return null;
  }
  return { ext, size: head.size };
}

const confirmSchema = z.object({
  section,
  folderId,
  items: z
    .array(z.object({ key: z.string().max(200), name: z.string().max(300) }))
    .min(1)
    .max(MAX_FILES_PER_UPLOAD),
});

/** Paso 2: registra los archivos ya subidos. Devuelve cuántos se guardaron y cuáles se rechazaron. */
export async function confirmUploadAction(
  input: unknown,
): Promise<Result<{ saved: number; rejected: string[] }>> {
  const user = await requirePermission("drive.create");
  const p = confirmSchema.safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const supabase = await createClient();
  const rejected: string[] = [];
  let saved = 0;
  for (const item of p.data.items) {
    const info = await inspectUpload(item.key, item.name);
    const { base } = splitFileName(item.name);
    if (!info) {
      rejected.push(item.name);
      continue;
    }
    const { error } = await supabase.from("drive_files").insert({
      section: p.data.section,
      folder_id: p.data.folderId,
      name: base,
      ext: info.ext,
      storage_key: item.key,
      size_bytes: info.size,
      owner_id: user.id,
      owner_name: ownerName(user),
    });
    if (error) {
      await deleteObjects([item.key]);
      rejected.push(item.name);
    } else saved += 1;
  }
  done();
  return { ok: true, saved, rejected };
}

// ---------------------------------------------------------------- archivos

export async function renameFileAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z
    .object({ id: z.uuid(), name: z.string().transform((v) => cleanBaseName(v, 100)) })
    .pipe(z.object({ id: z.uuid(), name: z.string().min(1, "Escribe un nombre") }))
    .safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "Datos no válidos." };
  const { error } = await (
    await createClient()
  )
    .from("drive_files")
    .update({ name: p.data.name })
    .eq("id", p.data.id);
  if (error) return { ok: false, message: GENERIC };
  done();
  return { ok: true };
}

export async function moveFileAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z.object({ id: z.uuid(), folderId }).safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const { error } = await (
    await createClient()
  )
    .from("drive_files")
    .update({ folder_id: p.data.folderId })
    .eq("id", p.data.id);
  if (error) return { ok: false, message: "No se pudo mover el archivo." };
  done();
  return { ok: true };
}

export async function deleteFileAction(input: unknown): Promise<Result> {
  await requirePermission("drive.delete");
  const p = z.object({ id: z.uuid() }).safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const supabase = await createClient();
  const { data } = await supabase
    .from("drive_files")
    .select("storage_key")
    .eq("id", p.data.id)
    .maybeSingle();
  const { error } = await supabase.from("drive_files").delete().eq("id", p.data.id);
  if (error) return { ok: false, message: GENERIC };
  if (data?.storage_key) await deleteObjects([data.storage_key]).catch(() => undefined);
  done();
  return { ok: true };
}

const replaceRequest = z.object({
  id: z.uuid(),
  name: z.string().max(300),
  size: z.number().int().positive(),
});

/** Actualizar: sube una version nueva con el mismo formato; el nombre y la carpeta se conservan. */
export async function requestReplaceAction(
  input: unknown,
): Promise<Result<{ ticket: UploadTicket }>> {
  await requirePermission("drive.edit");
  const p = replaceRequest.safeParse(input);
  if (!p.success) return { ok: false, message: "Archivo no válido." };
  const check = checkFile(p.data.name, p.data.size);
  if (!check.ok) return { ok: false, message: check.message };
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("drive_files")
    .select("section, ext")
    .eq("id", p.data.id)
    .maybeSingle();
  if (!row) return { ok: false, message: "Archivo no encontrado." };
  if (!row.ext) return { ok: false, message: "Un link no se actualiza con un archivo." };
  if (row.ext !== check.ext) {
    return {
      ok: false,
      message: `La nueva versión debe ser .${row.ext}, igual que el archivo actual.`,
    };
  }
  try {
    const contentType = FILE_TYPES[row.ext]!.mime;
    const key = driveKey(row.section, randomUUID(), row.ext);
    const url = await presignPutFile(key, p.data.size, contentType);
    return { ok: true, ticket: { name: p.data.name, key, url, contentType } };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

export async function confirmReplaceAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = z
    .object({ id: z.uuid(), key: z.string().max(200), name: z.string().max(300) })
    .safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("drive_files")
    .select("storage_key, section")
    .eq("id", p.data.id)
    .not("storage_key", "is", null)
    .maybeSingle();
  if (!row || !p.data.key.startsWith(`drive/${row.section}/`)) {
    return { ok: false, message: "Archivo no encontrado." };
  }
  const info = await inspectUpload(p.data.key, p.data.name);
  if (!info) return { ok: false, message: "El archivo no es válido o supera el tamaño permitido." };
  const { error } = await supabase
    .from("drive_files")
    .update({ storage_key: p.data.key, size_bytes: info.size })
    .eq("id", p.data.id);
  if (error) {
    await deleteObjects([p.data.key]).catch(() => undefined);
    return { ok: false, message: GENERIC };
  }
  if (row.storage_key) await deleteObjects([row.storage_key]).catch(() => undefined);
  done();
  return { ok: true };
}

// ---------------------------------------------------------------- links

const linkFields = z.object({
  name: z
    .string()
    .transform((v) => cleanBaseName(v, 100))
    .pipe(z.string().min(1, "Escribe un título para el link")),
  url: z.string().max(2100),
});

/** Crea un link (solo en "Links de interes"): titulo y direccion http/https, en una carpeta o suelto. */
export async function createLinkAction(input: unknown): Promise<Result<{ id: string }>> {
  const user = await requirePermission("drive.create");
  const p = linkFields.extend({ folderId }).safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "Datos no válidos." };
  const url = normalizeUrl(p.data.url);
  if (!url.ok) return { ok: false, message: url.message };
  const supabase = await createClient();
  const { count } = await supabase
    .from("drive_files")
    .select("id", { count: "exact", head: true })
    .eq("section", "links");
  if ((count ?? 0) >= MAX_FILES_PER_SECTION) {
    return { ok: false, message: `Se admiten hasta ${MAX_FILES_PER_SECTION} elementos.` };
  }
  const { data, error } = await supabase
    .from("drive_files")
    .insert({
      section: "links",
      folder_id: p.data.folderId,
      name: p.data.name,
      url: url.url,
      owner_id: user.id,
      owner_name: ownerName(user),
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: GENERIC };
  done();
  return { ok: true, id: data.id };
}

/** Cambia el titulo y la direccion de un link existente. */
export async function updateLinkAction(input: unknown): Promise<Result> {
  await requirePermission("drive.edit");
  const p = linkFields.extend({ id: z.uuid() }).safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "Datos no válidos." };
  const url = normalizeUrl(p.data.url);
  if (!url.ok) return { ok: false, message: url.message };
  const { data, error } = await (
    await createClient()
  )
    .from("drive_files")
    .update({ name: p.data.name, url: url.url })
    .eq("id", p.data.id)
    .not("url", "is", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };
  done();
  return { ok: true };
}

// ---------------------------------------------------------------- descarga

export async function getDownloadUrlAction(input: unknown): Promise<Result<{ url: string }>> {
  await requirePermission("drive.read");
  const p = z.object({ id: z.uuid() }).safeParse(input);
  if (!p.success) return { ok: false, message: "Datos no válidos." };
  const { data } = await (
    await createClient()
  )
    .from("drive_files")
    .select("storage_key, name, ext")
    .eq("id", p.data.id)
    .maybeSingle();
  if (!data?.storage_key || !data.ext) return { ok: false, message: "Archivo no encontrado." };
  try {
    return { ok: true, url: await presignGet(data.storage_key, `${data.name}.${data.ext}`) };
  } catch {
    return { ok: false, message: GENERIC };
  }
}
