"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  IMAGE_VARIANTS,
  MAX_IMAGES_PER_PROPERTY,
  MAX_VARIANT_BYTES,
  imagePrefix,
  isWebpHeader,
  variantKey,
  type ImageVariant,
} from "@/lib/storage/keys";
import { deleteObjects, headObject, presignPut, readFirstBytes } from "@/lib/storage/s3";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

export type UploadTicket = {
  imageId: string;
  urls: Record<ImageVariant, string>;
};

export type UploadResult = { ok: true; tickets: UploadTicket[] } | { ok: false; message: string };

const requestSchema = z.object({
  propertyId: z.uuid(),
  files: z
    .array(
      z.object({
        large: z.number().int().positive().max(MAX_VARIANT_BYTES.large),
        thumb: z.number().int().positive().max(MAX_VARIANT_BYTES.thumb),
      }),
    )
    .min(1)
    .max(20),
});

// Devuelve el permiso minimo para tocar imagenes: crear propiedades (propias) o gestionar todas.
// La propiedad en si la valida la RLS al leerla con el cliente del usuario.
async function loadEditableProperty(propertyId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("id, property_images(count)")
    .eq("id", propertyId)
    .is("deleted_at", null)
    .maybeSingle();
  return { supabase, property: data };
}

/** Paso 1: el servidor emite URLs firmadas; el navegador sube directo al almacenamiento. */
export async function requestImageUploadsAction(input: unknown): Promise<UploadResult> {
  await requirePermission("properties.create");
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Archivos no válidos." };

  const { property } = await loadEditableProperty(parsed.data.propertyId);
  if (!property) return { ok: false, message: "Propiedad no encontrada." };

  const current = property.property_images[0]?.count ?? 0;
  if (current + parsed.data.files.length > MAX_IMAGES_PER_PROPERTY) {
    return {
      ok: false,
      message: `El límite máximo de fotos por propiedad es ${MAX_IMAGES_PER_PROPERTY}.`,
    };
  }

  try {
    const tickets = await Promise.all(
      parsed.data.files.map(async (file) => {
        const imageId = randomUUID();
        const prefix = imagePrefix(parsed.data.propertyId, imageId);
        const [large, thumb] = await Promise.all([
          presignPut(variantKey(prefix, "large"), file.large),
          presignPut(variantKey(prefix, "thumb"), file.thumb),
        ]);
        return { imageId, urls: { large, thumb } };
      }),
    );
    return { ok: true, tickets };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

const confirmSchema = z.object({
  propertyId: z.uuid(),
  images: z
    .array(
      z.object({
        imageId: z.uuid(),
        width: z.number().int().positive().max(10000),
        height: z.number().int().positive().max(10000),
      }),
    )
    .min(1)
    .max(20),
});

export type ConfirmResult = { ok: true; saved: number } | { ok: false; message: string };

/** Paso 2: el servidor no confia en el navegador. Verifica que los objetos existan, su tamano y su tipo real. */
export async function confirmImageUploadsAction(input: unknown): Promise<ConfirmResult> {
  await requirePermission("properties.create");
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Datos no válidos." };
  const { propertyId, images } = parsed.data;

  const { supabase, property } = await loadEditableProperty(propertyId);
  if (!property) return { ok: false, message: "Propiedad no encontrada." };

  const valid: typeof images = [];
  const rejectedKeys: string[] = [];
  for (const image of images) {
    const prefix = imagePrefix(propertyId, image.imageId);
    let good = true;
    for (const variant of IMAGE_VARIANTS) {
      const key = variantKey(prefix, variant);
      const head = await headObject(key);
      if (!head || head.size === 0 || head.size > MAX_VARIANT_BYTES[variant]) {
        good = false;
        break;
      }
      if (!isWebpHeader(await readFirstBytes(key))) {
        good = false;
        break;
      }
    }
    if (good) valid.push(image);
    else rejectedKeys.push(...IMAGE_VARIANTS.map((v) => variantKey(prefix, v)));
  }
  // Lo que no paso la validacion no se queda ocupando espacio.
  await deleteObjects(rejectedKeys);
  if (valid.length === 0) return { ok: false, message: "Las imágenes no son válidas." };

  const { data: last } = await supabase
    .from("property_images")
    .select("position")
    .eq("property_id", propertyId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.position ?? -1) + 1;

  const { error } = await supabase.from("property_images").insert(
    valid.map((image, index) => ({
      id: image.imageId,
      property_id: propertyId,
      storage_key: imagePrefix(propertyId, image.imageId),
      position: start + index,
      width: image.width,
      height: image.height,
    })),
  );
  if (error) {
    await deleteObjects(
      valid.flatMap((i) =>
        IMAGE_VARIANTS.map((v) => variantKey(imagePrefix(propertyId, i.imageId), v)),
      ),
    );
    return {
      ok: false,
      message: error.message?.includes("LIMIT_IMAGES")
        ? `El límite máximo de fotos por propiedad es ${MAX_IMAGES_PER_PROPERTY}.`
        : GENERIC,
    };
  }

  revalidatePath(`/panel/propiedades/${propertyId}`);
  updateTag("properties");
  return { ok: true, saved: valid.length };
}

const idsSchema = z.object({
  propertyId: z.uuid(),
  imageIds: z.array(z.uuid()).min(1).max(MAX_IMAGES_PER_PROPERTY),
});

/** Reordena; la primera imagen de la lista es la portada. */
export async function reorderImagesAction(
  input: unknown,
): Promise<{ ok: boolean; message?: string }> {
  await requirePermission("properties.create");
  const parsed = idsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Datos no válidos." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_property_images", {
    p_property_id: parsed.data.propertyId,
    p_ids: parsed.data.imageIds,
  });
  if (error) return { ok: false, message: "No se pudo reordenar. Recarga la página." };
  revalidatePath(`/panel/propiedades/${parsed.data.propertyId}`);
  updateTag("properties");
  return { ok: true };
}

const deleteSchema = z.object({ propertyId: z.uuid(), imageId: z.uuid() });

export async function deleteImageAction(
  input: unknown,
): Promise<{ ok: boolean; message?: string }> {
  await requirePermission("properties.create");
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Datos no válidos." };
  const { propertyId, imageId } = parsed.data;

  const supabase = await createClient();
  // La RLS decide si puede borrar; si no ve la fila, no se borra nada.
  const { data, error } = await supabase
    .from("property_images")
    .delete()
    .eq("id", imageId)
    .eq("property_id", propertyId)
    .select("storage_key");
  if (error || !data || data.length === 0) return { ok: false, message: GENERIC };

  // Primero la fila, luego los objetos: si falla el borrado queda un huerfano barato, nunca una fila rota.
  const prefix = data[0]!.storage_key;
  await deleteObjects(IMAGE_VARIANTS.map((v) => variantKey(prefix, v)));
  revalidatePath(`/panel/propiedades/${propertyId}`);
  updateTag("properties");
  return { ok: true };
}
