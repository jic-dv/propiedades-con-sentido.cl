import {
  AVATAR_FORMATS_LABEL,
  AVATAR_MAX_BYTES,
  AVATAR_SIZE_PX,
  checkAvatarFile,
} from "@/lib/storage/avatar";

// Solo navegador. La persona ajusta el encuadre (zoom y posicion) y aqui se dibuja en un cuadrado de
// 256 px y se convierte a WebP: el servidor recibe un archivo de pocos KB sin importar el formato original.

export type Framing = { zoom: number; x: number; y: number };
export const DEFAULT_FRAMING: Framing = { zoom: 1, x: 0, y: 0 };
export const MAX_ZOOM = 3;

/** Valida el archivo elegido y lo decodifica (respeta la orientacion EXIF). */
export async function openAvatarFile(file: File): Promise<ImageBitmap> {
  const check = await checkAvatarFile(file);
  if (!check.ok) throw new Error(check.message);
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`No se pudo leer la imagen. Usa ${AVATAR_FORMATS_LABEL}.`);
  }
}

/** Mantiene la imagen cubriendo todo el cuadrado: no deja bordes vacios al moverla. */
export function clampFraming(bitmap: { width: number; height: number }, f: Framing): Framing {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, f.zoom));
  const scale = (AVATAR_SIZE_PX / Math.min(bitmap.width, bitmap.height)) * zoom;
  const maxX = Math.max(0, (bitmap.width * scale - AVATAR_SIZE_PX) / 2);
  const maxY = Math.max(0, (bitmap.height * scale - AVATAR_SIZE_PX) / 2);
  return {
    zoom,
    x: Math.min(maxX, Math.max(-maxX, f.x)),
    y: Math.min(maxY, Math.max(-maxY, f.y)),
  };
}

export function drawAvatar(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  bitmap: ImageBitmap,
  framing: Framing,
) {
  const f = clampFraming(bitmap, framing);
  const scale = (AVATAR_SIZE_PX / Math.min(bitmap.width, bitmap.height)) * f.zoom;
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  ctx.clearRect(0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (AVATAR_SIZE_PX - w) / 2 + f.x, (AVATAR_SIZE_PX - h) / 2 + f.y, w, h);
}

/** Genera el WebP final con el encuadre elegido, bajando la calidad hasta entrar en el limite. */
export async function exportAvatar(bitmap: ImageBitmap, framing: Framing): Promise<File> {
  const canvas = new OffscreenCanvas(AVATAR_SIZE_PX, AVATAR_SIZE_PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no puede procesar imágenes.");
  drawAvatar(ctx, bitmap, framing);
  for (const quality of [0.85, 0.75, 0.6, 0.45]) {
    const blob = await canvas.convertToBlob({ type: "image/webp", quality });
    if (blob.type === "image/webp" && blob.size <= AVATAR_MAX_BYTES) {
      return new File([blob], "avatar.webp", { type: "image/webp" });
    }
  }
  throw new Error("La imagen es demasiado pesada incluso reducida.");
}
