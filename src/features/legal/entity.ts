// Datos del responsable del tratamiento. PENDIENTE: completar con los datos reales antes de publicar.
// Los valores entre < > se muestran tal cual en los textos mientras no se completen.
export const LEGAL_ENTITY = {
  name: "<RAZON_SOCIAL>",
  rut: "<RUT>",
  address: "<DOMICILIO>",
  city: "<CIUDAD>",
  privacyEmail: "<CORREO_DE_PRIVACIDAD>",
  retention: "<PLAZO_DE_CONSERVACION>",
  responseDays: "<PLAZO_DE_RESPUESTA>",
} as const;

export function hasPlaceholders(): boolean {
  return Object.values(LEGAL_ENTITY).some((v) => v.startsWith("<"));
}
