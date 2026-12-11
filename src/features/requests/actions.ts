"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: boolean; message: string };

const schema = z.object({
  id: z.uuid(),
  kind: z.enum(["mensaje", "formulario", "whatsapp", "chatbot", "alianza"]),
});

const TABLE = {
  formulario: "contact_requests",
  whatsapp: "whatsapp_leads",
  chatbot: "chatbot_leads",
  alianza: "alliance_requests",
} as const;

/**
 * Elimina un mensaje o una solicitud de contacto.
 * - "mensaje" (consulta sobre una propiedad): la guarda como cliente, asi que se elimina igual que un cliente
 *   (borrado logico, solo el ejecutivo dueño o la administracion, segun la RLS).
 * - Formulario, WhatsApp, chatbot y alianzas: solo la administracion; borrado definitivo.
 */
export async function deleteMessageAction(input: unknown): Promise<Result> {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return { ok: false, message: "No tienes permiso para eliminar mensajes." };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "No se pudo eliminar. Inténtalo de nuevo." };
  const { id, kind } = parsed.data;

  if (kind === "mensaje") {
    const supabase = await createClient();
    const { count } = await supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", id)
      .is("deleted_at", null);
    if (count) {
      return {
        ok: false,
        message:
          "Este contacto está vinculado a una propiedad. Desvincúlalo antes de eliminar el mensaje.",
      };
    }
    const { data, error } = await supabase
      .from("clients")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .is("deleted_at", null)
      .select("id");
    if (error || !data?.length) return { ok: false, message: "No se pudo eliminar el mensaje." };
  } else {
    if (!all) return { ok: false, message: "No tienes permiso para eliminar esta solicitud." };
    // Estas tablas no dan permiso de borrado a nadie por RLS: se elimina con el cliente de servicio, ya
    // comprobado el permiso de administracion.
    const { data, error } = await createAdminClient()
      .from(TABLE[kind])
      .delete()
      .eq("id", id)
      .select("id");
    if (error || !data?.length) return { ok: false, message: "No se pudo eliminar la solicitud." };
  }
  revalidatePath("/panel", "layout");
  return { ok: true, message: kind === "mensaje" ? "Mensaje eliminado." : "Solicitud eliminada." };
}
