"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { matchCommunes, parseCommunes, teamTitles } from "./constants";

const GENERIC = "No se pudo guardar. Inténtalo de nuevo.";

const memberSchema = z.object({
  title: z.enum(teamTitles, "Elige el cargo"),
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
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .update({ ...v.data, team_verified_at: new Date().toISOString() })
    .eq("id", userId.data)
    .eq("status", "active")
    .is("team_verified_at", null)
    .select("id");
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
  const { data, error } = await (
    await createClient()
  )
    .from("profiles")
    .update(v.data)
    .eq("id", userId.data)
    .not("team_verified_at", "is", null)
    .select("id");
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
