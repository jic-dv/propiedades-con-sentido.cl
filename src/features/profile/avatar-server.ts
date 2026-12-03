import "server-only";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { AVATAR_MAX_BYTES, avatarKey } from "@/lib/storage/avatar";
import { isWebpHeader } from "@/lib/storage/keys";
import { deleteObjects, putObject } from "@/lib/storage/s3";
import { createClient } from "@/lib/supabase/server";

export type AvatarResult = { ok: true } | { ok: false; message: string };

/**
 * Guarda (o quita) el avatar de una cuenta. El navegador ya lo reduce a un cuadrado WebP chico; aqui no se
 * confia en eso: se exige WebP real y el tope de tamano. La base de datos decide si puede editar esa cuenta
 * (la propia, o cualquiera para quien gestiona usuarios).
 */
export async function saveAvatar(userId: string, file: File | null): Promise<AvatarResult> {
  const supabase = await createClient();
  const { data: current } = await supabase
    .from("profiles")
    .select("avatar_key")
    .eq("id", userId)
    .maybeSingle();
  if (!current) return { ok: false, message: "No se encontró la cuenta." };

  let nextKey: string | null = null;
  if (file) {
    if (file.size === 0 || file.size > AVATAR_MAX_BYTES) {
      return { ok: false, message: "La imagen es demasiado pesada." };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isWebpHeader(bytes))
      return { ok: false, message: "El formato de la imagen no es válido." };
    nextKey = avatarKey(userId, randomUUID());
    try {
      await putObject(nextKey, bytes, "image/webp");
    } catch {
      return { ok: false, message: "No se pudo subir la imagen. Inténtalo de nuevo." };
    }
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ avatar_key: nextKey })
    .eq("id", userId)
    .select("id");
  if (error || !data?.length) {
    if (nextKey) await deleteObjects([nextKey]);
    return { ok: false, message: "No se pudo guardar la imagen." };
  }
  // La imagen anterior ya no se usa: se borra para no acumular archivos.
  if (current.avatar_key) await deleteObjects([current.avatar_key]).catch(() => undefined);
  revalidatePath("/panel", "layout");
  return { ok: true };
}
