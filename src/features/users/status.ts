import type { BadgeTone } from "@/shared/components/ui/badge";

export const STATUS_LABEL = {
  pending: "Pendiente",
  active: "Activo",
  disabled: "Deshabilitado",
} as const;

export const STATUS_TONE: Record<keyof typeof STATUS_LABEL, BadgeTone> = {
  pending: "warn",
  active: "ok",
  disabled: "danger",
};

// La cuenta nace activa y con el correo confirmado: ya no se filtra por pendientes.
export const statusFilterValues = ["active", "disabled"] as const;
