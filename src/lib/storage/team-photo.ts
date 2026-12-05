// Foto del equipo: cuadrada, para la tarjeta cuadrada de "Nuestro equipo". Sin dependencias de servidor.
import { AVATAR_FORMATS_LABEL } from "./avatar";

/** Lado del cuadrado final: la tarjeta mide hasta ~370 px, 800 px se ve nitido en pantallas de alta densidad. */
export const TEAM_PHOTO_SIZE_PX = 800;
/** La imagen original debe tener al menos este lado menor; si no, se ve borrosa al ampliarla. */
export const TEAM_PHOTO_MIN_PX = 480;
/** Y no más de este lado mayor (evita archivos enormes que ralentizan el navegador). */
export const TEAM_PHOTO_MAX_PX = 6000;
/** Tope del archivo original elegido. */
export const TEAM_PHOTO_MAX_INPUT_BYTES = 6 * 1024 * 1024;
export const TEAM_PHOTO_MAX_INPUT_LABEL = "6 MB";
/** Tope del WebP reducido que llega al servidor. */
export const TEAM_PHOTO_MAX_BYTES = 300 * 1024;

export const TEAM_PHOTO_HINT = `Formatos: ${AVATAR_FORMATS_LABEL}. Mínimo ${TEAM_PHOTO_MIN_PX} × ${TEAM_PHOTO_MIN_PX} px, máximo ${TEAM_PHOTO_MAX_PX} px y ${TEAM_PHOTO_MAX_INPUT_LABEL}. Se recorta en cuadrado.`;

export function teamPhotoKey(userId: string, imageId: string): string {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(userId) || !uuid.test(imageId)) throw new Error("Identificador invalido");
  return `team/${userId}/${imageId}.webp`;
}
