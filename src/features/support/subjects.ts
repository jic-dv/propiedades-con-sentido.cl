// Asuntos de una solicitud de soporte: se elige uno de la lista, no se escribe.
export const SUPPORT_SUBJECTS = [
  "Aumentar el límite de propiedades",
  "Aumentar el límite de fotos",
  "Problema para ingresar a mi cuenta",
  "Error al crear o editar una propiedad",
  "Problema con las fotos o archivos",
  "Cambio de rol o permisos",
  "Dudas sobre cómo usar el sistema",
  "Sugerencia o mejora",
  "Otro tema",
] as const;

export type SupportSubject = (typeof SUPPORT_SUBJECTS)[number];

/** Máximo de caracteres del detalle y de las respuestas de soporte. */
export const SUPPORT_MAX_CHARS = 500;
