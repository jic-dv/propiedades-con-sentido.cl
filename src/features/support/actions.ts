"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveUser, requirePermission, can } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/shared/types/form-state";
import { ticketStatuses } from "./status";
import { SUPPORT_MAX_CHARS, SUPPORT_SUBJECTS } from "./subjects";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

const createSchema = z.object({
  subject: z.enum(SUPPORT_SUBJECTS, "Elige el asunto de tu solicitud"),
  body: z
    .string()
    .trim()
    .min(1, "Describe tu consulta")
    .max(SUPPORT_MAX_CHARS, `Máximo ${SUPPORT_MAX_CHARS} caracteres`),
});

export async function createTicketAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("support.create");
  const parsed = createSchema.safeParse({
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: { subject: String(formData.get("subject") ?? "") },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_support_ticket", {
    p_subject: parsed.data.subject,
    p_body: parsed.data.body,
  });
  if (error || !data) return { ok: false, message: GENERIC };
  redirect(`/panel/soporte/${data}`);
}

const replySchema = z.object({
  ticketId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Escribe un mensaje")
    .max(SUPPORT_MAX_CHARS, `Máximo ${SUPPORT_MAX_CHARS} caracteres`),
});

export async function replyTicketAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireActiveUser();
  if (!can(user, "support.create") && !can(user, "support.manage")) {
    return { ok: false, message: "No tienes permiso para responder." };
  }
  const parsed = replySchema.safeParse({
    ticketId: formData.get("ticketId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("support_messages").insert({
    ticket_id: parsed.data.ticketId,
    author_id: user.id,
    body: parsed.data.body,
  });
  if (error) {
    return {
      ok: false,
      message: error.code === "42501" ? "No puedes responder este ticket." : GENERIC,
    };
  }
  return { ok: true, message: "Mensaje enviado." };
}

const statusSchema = z.object({ ticketId: z.uuid(), status: z.enum(ticketStatuses) });

export async function setTicketStatusAction(_p: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("support.manage");
  const parsed = statusSchema.safeParse({
    ticketId: formData.get("ticketId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, message: "Solicitud no válida." };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("support_tickets")
    .update({ status: parsed.data.status }, { count: "exact" })
    .eq("id", parsed.data.ticketId);
  if (error) return { ok: false, message: GENERIC };
  if (!count) return { ok: false, message: "El ticket no existe." };
  return { ok: true, message: "Estado actualizado." };
}

/** Elimina una solicitud de soporte: la administracion cualquiera; cada ejecutivo, las que el mismo creo. */
export async function deleteTicketAction(_p: FormState, formData: FormData): Promise<FormState> {
  const user = await requireActiveUser();
  const manage = can(user, "support.manage");
  if (!manage && !can(user, "support.create")) return { ok: false, message: GENERIC };
  const id = z.uuid().safeParse(formData.get("ticketId"));
  if (!id.success) return { ok: false, message: "Solicitud no válida." };

  const supabase = await createClient();
  // La RLS de lectura deja ver solo las propias (o todas a la administracion): si no la ve, no la elimina.
  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id")
    .eq("id", id.data)
    .maybeSingle();
  if (!ticket) return { ok: false, message: "La solicitud no existe." };
  // Solo la administracion tiene permiso de borrado por RLS; para un ejecutivo (ya comprobado que es suya) se
  // borra con el cliente de servicio. Los mensajes se eliminan en cascada.
  const client = manage ? supabase : createAdminClient();
  const { data, error } = await client
    .from("support_tickets")
    .delete()
    .eq("id", id.data)
    .select("id");
  if (error) return { ok: false, message: GENERIC };
  if (!data?.length) return { ok: false, message: "La solicitud no existe." };
  revalidatePath("/panel/soporte");
  return { ok: true, message: "Solicitud eliminada." };
}
