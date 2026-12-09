"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { CLIENT_STATUS_LABEL, clientStatuses } from "./constants";
import { clientSchema, readClientForm } from "./schema";

const GENERIC = "No se pudo guardar. Inténtalo de nuevo.";

async function requireClientAccess() {
  const user = await requireActiveUser();
  if (!can(user, "clients.manage_own") && !can(user, "clients.manage_all")) {
    redirect("/panel?motivo=sin-permiso");
  }
  return user;
}

export async function createClientAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireClientAccess();
  const raw = readClientForm(formData);
  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...parsed.data, owner_id: user.id, source: "manual" })
    .select("id")
    .single();
  if (error || !data) {
    return {
      ok: false,
      message: error?.code === "23503" ? "La propiedad indicada no existe." : GENERIC,
      values: raw,
    };
  }
  revalidatePath("/panel/clientes");
  redirect(`/panel/clientes/${data.id}`);
}

export async function updateClientAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requireClientAccess();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: GENERIC };
  const raw = readClientForm(formData);
  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }
  const supabase = await createClient();
  // La RLS limita a los clientes propios (o todos con clients.manage_all).
  const { data, error } = await supabase
    .from("clients")
    .update(parsed.data)
    .eq("id", id.data)
    .is("deleted_at", null)
    .select("id");
  if (error) return { ok: false, message: GENERIC, values: raw };
  if (!data?.length) return { ok: false, message: "Cliente no encontrado.", values: raw };
  revalidatePath("/panel/clientes");
  revalidatePath(`/panel/clientes/${id.data}`);
  return { ok: true, message: "Cambios guardados.", values: raw };
}

export async function deleteClientAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requireClientAccess();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const { count } = await supabase
    .from("properties")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", id.data)
    .is("deleted_at", null);
  if (count) {
    return {
      ok: false,
      message: "Este cliente está vinculado a una propiedad. Desvincúlalo antes de eliminarlo.",
    };
  }
  // Borrado logico: el dato personal deja de mostrarse; la eliminacion definitiva es un proceso aparte.
  const { data, error } = await supabase
    .from("clients")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id.data)
    .is("deleted_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC };
  revalidatePath("/panel/clientes");
  redirect("/panel/clientes?mensaje=cliente-eliminado");
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(clientStatuses) });

/** Cambia solo el estado de un cliente o mensaje. La RLS limita a quien puede gestionarlo. */
export async function updateClientStatusAction(
  input: unknown,
): Promise<{ ok: boolean; message: string }> {
  await requireClientAccess();
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    // Cambiar el estado fuera de "nuevo" implica que ya se leyo el mensaje.
    .update(
      parsed.data.status === "nuevo"
        ? { status: parsed.data.status }
        : { status: parsed.data.status, read_at: new Date().toISOString() },
    )
    .eq("id", parsed.data.id)
    .is("deleted_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo actualizar el estado." };
  revalidatePath("/panel", "layout");
  return { ok: true, message: `Estado: ${CLIENT_STATUS_LABEL[parsed.data.status]}.` };
}

const readSchema = z.object({ id: z.uuid(), read: z.boolean() });

/** Marca un mensaje como leido (o vuelve a dejarlo sin leer). */
export async function setMessageReadAction(
  input: unknown,
): Promise<{ ok: boolean; message: string }> {
  await requireClientAccess();
  const parsed = readSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .update({ read_at: parsed.data.read ? new Date().toISOString() : null })
    .eq("id", parsed.data.id)
    .is("deleted_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo actualizar el mensaje." };
  revalidatePath("/panel", "layout");
  return {
    ok: true,
    message: parsed.data.read ? "Mensaje marcado como leído." : "Mensaje marcado como no leído.",
  };
}

/** Marca como leidos todos los mensajes web sin leer que la persona puede ver (la RLS acota el alcance). */
export async function markAllMessagesReadAction(): Promise<{
  ok: boolean;
  message: string;
  count: number;
}> {
  const user = await requireClientAccess();
  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .update({ read_at: new Date().toISOString() })
    .eq("source", "web")
    .is("read_at", null)
    .is("deleted_at", null);
  const all = can(user, "clients.manage_all");
  if (!all) query = query.eq("owner_id", user.id);
  const { data, error } = await query.select("id");
  if (error) return { ok: false, message: "No se pudo actualizar los mensajes.", count: 0 };
  // La administracion tambien recibe las solicitudes del formulario de contacto.
  let formCount = 0;
  if (all) {
    const { data: forms } = await supabase
      .from("contact_requests")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null)
      .select("id");
    const { data: leads } = await supabase
      .from("whatsapp_leads")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null)
      .select("id");
    const { data: bot } = await supabase
      .from("chatbot_leads")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null)
      .select("id");
    const { data: alliances } = await supabase
      .from("alliance_requests")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null)
      .select("id");
    formCount =
      (forms?.length ?? 0) + (leads?.length ?? 0) + (bot?.length ?? 0) + (alliances?.length ?? 0);
  }
  revalidatePath("/panel", "layout");
  const count = (data?.length ?? 0) + formCount;
  return {
    ok: true,
    count,
    message:
      count === 0
        ? "No hay mensajes sin leer."
        : count === 1
          ? "1 mensaje marcado como leído."
          : `${count} mensajes marcados como leídos.`,
  };
}

/** Marca una solicitud del formulario de contacto como leida (o sin leer). Solo administracion. */
export async function setContactRequestReadAction(
  input: unknown,
): Promise<{ ok: boolean; message: string }> {
  const user = await requireClientAccess();
  if (!can(user, "clients.manage_all")) return { ok: false, message: GENERIC };
  const parsed = readSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC };
  const supabase = await createClient();
  const raw = (input as { kind?: string }).kind;
  const kind =
    raw === "whatsapp"
      ? "whatsapp_leads"
      : raw === "chatbot"
        ? "chatbot_leads"
        : raw === "alianza"
          ? "alliance_requests"
          : "contact_requests";
  const { data, error } = await supabase
    .from(kind)
    .update({ read_at: parsed.data.read ? new Date().toISOString() : null })
    .eq("id", parsed.data.id)
    .select("id");
  if (error || !data?.length) return { ok: false, message: "No se pudo actualizar la solicitud." };
  revalidatePath("/panel", "layout");
  return {
    ok: true,
    message: parsed.data.read
      ? "Solicitud marcada como leída."
      : "Solicitud marcada como no leída.",
  };
}
