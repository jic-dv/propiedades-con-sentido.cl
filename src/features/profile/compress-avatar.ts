import {
  AVATAR_FORMATS_LABEL,
  AVATAR_MAX_BYTES,
  AVATAR_SIZE_PX,
  checkAvatarFile,
} from "@/lib/storage/avatar";

// Solo navegador. La persona ajusta el encuadre (zoom y posicion) y aqui se dibuja en un cuadrado
// (256 px para avatares, 800 px para la foto del equipo) y se convierte a WebP: el servidor recibe un archivo
// de pocos KB sin importar el formato original.

export type Framing = { zoom: number; x: number; y: number };
export const DEFAULT_FRAMING: Framing = { zoom: 1, x: 0, y: 0 };
export const MAX_ZOOM = 3;

/** Reglas de una imagen cuadrada: lado final, tamano maximo del archivo y limites de la imagen original. */
export type SquareRules = {
  size: number;
  maxBytes: number;
  input?: { maxBytes: number; label: string; minSide?: number; maxSide?: number };
  filename?: string;
};
const AVATAR_RULES: SquareRules = {
  size: AVATAR_SIZE_PX,
  maxBytes: AVATAR_MAX_BYTES,
  filename: "avatar.webp",
};

/** Valida el archivo elegido y lo decodifica (respeta la orientacion EXIF). */
export async function openAvatarFile(
  file: File,
  input?: SquareRules["input"],
): Promise<ImageBitmap> {
  const check = await checkAvatarFile(file, input);
  if (!check.ok) throw new Error(check.message);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`No se pudo leer la imagen. Usa ${AVATAR_FORMATS_LABEL}.`);
  }
  const { width, height } = bitmap;
  const small = Math.min(width, height);
  const big = Math.max(width, height);
  if (input?.minSide && small < input.minSide) {
    bitmap.close();
    throw new Error(
      `La imagen es muy pequeña (${width} × ${height} px). Debe medir al menos ${input.minSide} × ${input.minSide} px.`,
    );
  }
  if (input?.maxSide && big > input.maxSide) {
    bitmap.close();
    throw new Error(
      `La imagen es muy grande. Su lado mayor no puede pasar de ${input.maxSide} px.`,
    );
  }
  return bitmap;
}

/** Mantiene la imagen cubriendo todo el cuadrado: no deja bordes vacios al moverla. */
export function clampFraming(
  bitmap: { width: number; height: number },
  f: Framing,
  size = AVATAR_SIZE_PX,
): Framing {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, f.zoom));
  const scale = (size / Math.min(bitmap.width, bitmap.height)) * zoom;
  const maxX = Math.max(0, (bitmap.width * scale - size) / 2);
  const maxY = Math.max(0, (bitmap.height * scale - size) / 2);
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
  size = AVATAR_SIZE_PX,
) {
  const f = clampFraming(bitmap, framing, size);
  const scale = (size / Math.min(bitmap.width, bitmap.height)) * f.zoom;
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, (size - w) / 2 + f.x, (size - h) / 2 + f.y, w, h);
}

/** Genera el WebP final con el encuadre elegido, bajando la calidad hasta entrar en el limite. */
export async function exportAvatar(
  bitmap: ImageBitmap,
  framing: Framing,
  rules: SquareRules = AVATAR_RULES,
): Promise<File> {
  const canvas = new OffscreenCanvas(rules.size, rules.size);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no puede procesar imágenes.");
  drawAvatar(ctx, bitmap, framing, rules.size);
  for (const quality of [0.85, 0.75, 0.6, 0.45, 0.3]) {
    const blob = await canvas.convertToBlob({ type: "image/webp", quality });
    if (blob.type === "image/webp" && blob.size <= rules.maxBytes) {
      return new File([blob], rules.filename ?? "image.webp", { type: "image/webp" });
    }
  }
  throw new Error("La imagen es demasiado pesada incluso reducida.");
}
