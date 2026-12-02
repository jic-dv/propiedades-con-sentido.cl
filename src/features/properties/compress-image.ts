import { MAX_VARIANT_BYTES, type ImageVariant } from "@/lib/storage/keys";

// Solo navegador. Reduce y convierte a WebP antes de subir: la mayor parte del ahorro de almacenamiento
// y de transferencia ocurre aqui, sin costo de servidor.
const MAX_EDGE: Record<ImageVariant, number> = { large: 1600, thumb: 480 };
const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type CompressedImage = {
  large: Blob;
  thumb: Blob;
  width: number;
  height: number;
};

async function encode(
  bitmap: ImageBitmap,
  variant: ImageVariant,
): Promise<{ blob: Blob; w: number; h: number }> {
  const scale = Math.min(1, MAX_EDGE[variant] / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no puede procesar imágenes.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);

  // Baja la calidad hasta entrar en el limite que el servidor acepta.
  for (const quality of [0.82, 0.72, 0.62, 0.5, 0.4]) {
    const blob = await canvas.convertToBlob({ type: "image/webp", quality });
    if (blob.type === "image/webp" && blob.size <= MAX_VARIANT_BYTES[variant])
      return { blob, w, h };
  }
  throw new Error("La imagen es demasiado pesada incluso comprimida.");
}

export async function compressImage(file: File): Promise<CompressedImage> {
  if (!ACCEPTED_TYPES.includes(file.type))
    throw new Error("Formato no admitido (usa JPG, PNG o WebP).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("El archivo supera los 25 MB.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const large = await encode(bitmap, "large");
    const thumb = await encode(bitmap, "thumb");
    return { large: large.blob, thumb: thumb.blob, width: large.w, height: large.h };
  } finally {
    bitmap.close();
  }
}
