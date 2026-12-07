"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { isWebpHeader } from "@/lib/storage/keys";
import { deleteObjects, putObject } from "@/lib/storage/s3";
import { TEAM_PHOTO_MAX_BYTES, teamPhotoKey } from "@/lib/storage/team-photo";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { matchCommunes, parseCommunes, TEAM_TITLE_MAX } from "./constants";

const GENERIC = "No se pudo guardar. Inténtalo de nuevo.";

const memberSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Escribe el cargo")
    .max(TEAM_TITLE_MAX, `Hasta ${TEAM_TITLE_MAX} caracteres`)
    .transform((v) => v.replace(/\s+/g, " ")),
  communes: z.string().trim().max(600, "Demasiadas comunas"),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z0-9-]{3,20}$/.test(v), "Usa 3 a 20 letras, números o guiones"),
  email: z
    .string()
    .trim()
    .max(254)
    .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Correo no válido"),
  form: z.string().optional(),
  position: z.coerce.number().int().min(0).max(999).catch(0),
});

function read(formData: FormData) {
  return Object.fromEntries(
    [...formData.entries()].filter((e): e is [string, string] => typeof e[1] === "string"),
  );
}

async function validate(raw: Record<string, string>) {
  const parsed = memberSchema.safeParse(raw);
  const fieldErrors: Record<string, string[]> = parsed.success
    ? {}
    : (z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
  let communes: string[] = [];
  if (parsed.success) {
    const wanted = parseCommunes(parsed.data.communes);
    const { data } = await (await createClient()).from("communes").select("name").limit(1000);
    const { valid, unknown } = matchCommunes(
      wanted,
      (data ?? []).map((c) => c.name),
    );
    if (wanted.length === 0) fieldErrors.communes = ["Indica al menos una comuna"];
    else if (unknown.length) fieldErrors.communes = [`No reconocemos: ${unknown.join(", ")}`];
    communes = valid;
    if (!parsed.data.email && !parsed.data.form) {
      fieldErrors.email = ["Define al menos un medio de contacto: correo o formulario"];
    }
  }
  if (!parsed.success || Object.keys(fieldErrors).length) {
    return {
      ok: false as const,
      state: { ok: false, message: "Revisa los datos.", fieldErrors, values: raw },
    };
  }
  return {
    ok: true as const,
    data: {
      team_title: parsed.data.title,
      team_communes: communes,
      team_code: parsed.data.code || null,
      team_email: parsed.data.email || null,
      team_form: parsed.data.form === "on",
      team_position: parsed.data.position,
    },
  };
}

type PhotoChange = { set: boolean; key: string | null; previous: string | null };

/**
 * La imagen del integrante llega ya recortada en cuadrado y reducida a WebP por el navegador. Aqui no se confia:
 * se exige WebP real y el tope de tamano. Devuelve el cambio a guardar o un error de campo.
 */
async function preparePhoto(
  userId: string,
  formData: FormData,
): Promise<{ ok: true; change: PhotoChange } | { ok: false; error: string }> {
  const file = formData.get("photo");
  const remove = formData.get("removePhoto") === "1";
  const { data: current } = await (
    await createClient()
  )
    .from("profiles")
    .select("team_photo_key")
    .eq("id", userId)
    .maybeSingle();
  const previous = current?.team_photo_key ?? null;
  if (file instanceof File && file.size > 0) {
    if (file.size > TEAM_PHOTO_MAX_BYTES)
      return { ok: false, error: "La imagen es demasiado pesada." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isWebpHeader(bytes)) return { ok: false, error: "El formato de la imagen no es válido." };
    const key = teamPhotoKey(userId, randomUUID());
    try {
      await putObject(key, bytes, "image/webp");
    } catch {
      return { ok: false, error: "No se pudo subir la imagen. Inténtalo de nuevo." };
    }
    return { ok: true, change: { set: true, key, previous } };
  }
  if (remove && previous) return { ok: true, change: { set: true, key: null, previous } };
  return { ok: true, change: { set: false, key: null, previous } };
}

/** Despues de guardar: si se reemplazo o quito la imagen, borra la anterior; si fallo, borra la nueva. */
async function settlePhoto(change: PhotoChange, saved: boolean) {
  if (!change.set) return;
  const stale = saved ? change.previous : change.key;
  if (stale) await deleteObjects([stale]).catch(() => undefined);
}

function done() {
  updateTag("cms");
  revalidatePath("/");
  revalidatePath("/panel/equipo");
}

function dbError(error: { code?: string }, raw: Record<string, string>): FormState {
  if (error.code === "23505") {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: { code: ["Ese código ya lo tiene otra persona"] },
      values: raw,
    };
  }
  return { ok: false, message: GENERIC, values: raw };
}

/** Agrega a un usuario al equipo: queda verificado y visible en la web. */
export async function addTeamMemberAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("users.manage");
  const raw = read(formData);
  const userId = z.uuid().safeParse(raw.userId);
  if (!userId.success) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: { userId: ["Elige a la persona"] },
      values: raw,
    };
  }
  const v = await validate(raw);
  if (!v.ok) return v.state;
  const photo = await preparePhoto(userId.data, formData);
  if (!photo.ok) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: { photo: [photo.error] },
      values: raw,
    };
  }
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .update({
      ...v.data,
      ...(photo.change.set ? { team_photo_key: photo.change.key } : {}),
      team_verified_at: new Date().toISOString(),
    })
    .eq("id", userId.data)
    .eq("status", "active")
    .is("team_verified_at", null)
    .select("id");
  await settlePhoto(photo.change, !error && Boolean(data?.length));
  if (error) return dbError(error, raw);
  if (!data?.length)
    return {
      ok: false,
      message: "La persona no existe, está inactiva o ya está en el equipo.",
      values: raw,
    };
  done();
  redirect("/panel/equipo?mensaje=equipo-agregado");
}

export async function updateTeamMemberAction(
  _p: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("users.manage");
  const raw = read(formData);
  const userId = z.uuid().safeParse(raw.userId);
  if (!userId.success) return { ok: false, message: "Solicitud no válida." };
  const v = await validate(raw);
  if (!v.ok) return v.state;
  const photo = await preparePhoto(userId.data, formData);
  if (!photo.ok) {
    return {
      ok: false,
      message: "Revisa los datos.",
      fieldErrors: { photo: [photo.error] },
      values: raw,
    };
  }
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .update({ ...v.data, ...(photo.change.set ? { team_photo_key: photo.change.key } : {}) })
    .eq("id", userId.data)
    .not("team_verified_at", "is", null)
    .select("id");
  await settlePhoto(photo.change, !error && Boolean(data?.length));
  if (error) return dbError(error, raw);
  if (!data?.length)
    return { ok: false, message: "La persona ya no está en el equipo.", values: raw };
  done();
  return { ok: true, message: "Datos del equipo actualizados.", values: raw };
}

/** Retira a la persona de la web. Conserva sus datos por si se vuelve a agregar. */
export async function removeTeamMemberAction(
  _p: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePermission("users.manage");
  const userId = z.uuid().safeParse(formData.get("userId"));
  if (!userId.success) return { ok: false, message: "Solicitud no válida." };
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .update({ team_verified_at: null })
    .eq("id", userId.data)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };
  done();
  return { ok: true, message: "Ejecutivo retirado del equipo." };
}
