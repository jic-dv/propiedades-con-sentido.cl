// Reglas del avatar de usuario. Sin dependencias de servidor: se usa tambien en el navegador.

/** Formatos que se aceptan al elegir el archivo. Ninguno mas. */
export const AVATAR_ACCEPT = ".png,.jpg,.jpeg,.webp,.avif";
export const AVATAR_FORMATS_LABEL = "PNG, JPG, JPEG, WEBP o AVIF";
/** Tope del archivo original que elige la persona (un avatar no necesita mas). */
export const AVATAR_MAX_INPUT_BYTES = 2 * 1024 * 1024;
export const AVATAR_MAX_INPUT_LABEL = "2 MB";
/** Lado del cuadrado final y tope del archivo que llega al servidor (WebP ya reducido). */
export const AVATAR_SIZE_PX = 256;
export const AVATAR_MAX_BYTES = 150 * 1024;

export const AVATAR_HINT = `Formatos: ${AVATAR_FORMATS_LABEL}. Máximo ${AVATAR_MAX_INPUT_LABEL}.`;

export type AvatarFormat = "png" | "jpeg" | "webp" | "avif";

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.slice(from, to));

/** Detecta el formato real por su cabecera (no por la extension, que se puede falsear). */
export function detectAvatarFormat(bytes: Uint8Array): AvatarFormat | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "jpeg";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP")
    return "webp";
  // AVIF: caja "ftyp" con la marca "avif" o "avis".
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp") {
    const brand = ascii(bytes, 8, 12);
    if (brand === "avif" || brand === "avis") return "avif";
  }
  return null;
}

const NAME = /\.(png|jpe?g|webp|avif)$/i;

export type AvatarCheck = { ok: true } | { ok: false; message: string };

/** Valida el archivo elegido antes de procesarlo: extension, tamano y formato real. */
export async function checkAvatarFile(
  file: {
    name: string;
    size: number;
    slice: (start: number, end: number) => { arrayBuffer: () => Promise<ArrayBuffer> };
  },
  limit: { maxBytes: number; label: string } = {
    maxBytes: AVATAR_MAX_INPUT_BYTES,
    label: AVATAR_MAX_INPUT_LABEL,
  },
): Promise<AvatarCheck> {
  if (!NAME.test(file.name)) {
    return { ok: false, message: `Formato no admitido. Usa ${AVATAR_FORMATS_LABEL}.` };
  }
  if (file.size > limit.maxBytes) {
    return { ok: false, message: `La imagen supera los ${limit.label}.` };
  }
  if (file.size === 0) return { ok: false, message: "El archivo está vacío." };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!detectAvatarFormat(head)) {
    return { ok: false, message: `El archivo no es una imagen ${AVATAR_FORMATS_LABEL}.` };
  }
  return { ok: true };
}

/** Clave del objeto: un nombre nuevo por cada subida evita servir una imagen vieja desde cache. */
export function avatarKey(userId: string, imageId: string): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(userId) || !uuid.test(imageId)) throw new Error("Identificador invalido");
  return `avatars/${userId}/${imageId}.webp`;
}

export function avatarUrl(base: string, key: string | null | undefined): string | null {
  return key ? `${base}/${key}` : null;
}

/** Iniciales (hasta dos) para mostrar cuando no hay imagen. */
export function initialsOf(firstName: string, lastName?: string | null): string {
  return `${firstName.trim().charAt(0)}${(lastName ?? "").trim().charAt(0)}`.toUpperCase();
}
