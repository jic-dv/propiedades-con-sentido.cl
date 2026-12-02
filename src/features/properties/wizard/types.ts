import type { PropertyPayload } from "../payload";
import type { CommuneOption, CustomerOption, RegionOption } from "../queries";

export type Catalogs = {
  regions: RegionOption[];
  communes: CommuneOption[];
  customers: CustomerOption[];
};

export type StepProps<K extends "main" | "characteristics" | "location"> = {
  value: PropertyPayload[K];
  /** Errores por ruta completa ("main.price"). */
  errors: Record<string, string[]>;
  patch: (partial: Partial<PropertyPayload[K]>) => void;
};

export const errorOf = (errors: Record<string, string[]>, path: string) => errors[path]?.[0];
