import type { BadgeTone } from "@/shared/components/ui/badge";

export const TICKET_STATUS_LABEL = {
  abierto: "Abierto",
  en_curso: "En curso",
  resuelto: "Resuelto",
  cerrado: "Cerrado",
} as const;

export const TICKET_STATUS_TONE: Record<keyof typeof TICKET_STATUS_LABEL, BadgeTone> = {
  abierto: "warn",
  en_curso: "accent",
  resuelto: "ok",
  cerrado: "neutral",
};

export const ticketStatuses = ["abierto", "en_curso", "resuelto", "cerrado"] as const;
