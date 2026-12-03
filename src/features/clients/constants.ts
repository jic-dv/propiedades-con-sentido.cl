export const clientStatuses = [
  "nuevo",
  "contactado",
  "en_proceso",
  "cerrado",
  "descartado",
] as const;
export type ClientStatus = (typeof clientStatuses)[number];

export const CLIENT_STATUS_LABEL: Record<ClientStatus, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  en_proceso: "En proceso",
  cerrado: "Cerrado",
  descartado: "Descartado",
};
export const CLIENT_STATUS_TONE: Record<ClientStatus, "accent" | "warn" | "ok" | "neutral"> = {
  nuevo: "accent",
  contactado: "warn",
  en_proceso: "warn",
  cerrado: "ok",
  descartado: "neutral",
};
export const SOURCE_LABEL = { manual: "Asignado", web: "Formulario web" } as const;
