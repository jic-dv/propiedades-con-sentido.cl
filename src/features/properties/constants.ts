export const operations = ["venta", "arriendo"] as const;
export const propertyTypes = [
  "casa",
  "departamento",
  "terreno",
  "parcela",
  "campo",
  "oficina",
  "local",
  "bodega",
  "estacionamiento",
] as const;
export const propertyStatuses = [
  "borrador",
  "publicada",
  "pausada",
  "vendida",
  "arrendada",
  "archivada",
] as const;
export const currencies = ["CLP", "UF", "USD"] as const;

export type Operation = (typeof operations)[number];
export type PropertyType = (typeof propertyTypes)[number];
export type PropertyStatus = (typeof propertyStatuses)[number];
export type Currency = (typeof currencies)[number];

export const OPERATION_LABEL: Record<Operation, string> = { venta: "Venta", arriendo: "Arriendo" };
export const TYPE_LABEL: Record<PropertyType, string> = {
  casa: "Casa",
  departamento: "Departamento",
  terreno: "Terreno",
  parcela: "Parcela",
  campo: "Campo",
  oficina: "Oficina",
  local: "Local",
  bodega: "Bodega",
  estacionamiento: "Estacionamiento",
};
export const STATUS_LABEL: Record<PropertyStatus, string> = {
  borrador: "Borrador",
  publicada: "Publicada",
  pausada: "Pausada",
  vendida: "Vendida",
  arrendada: "Arrendada",
  archivada: "Archivada",
};
export const STATUS_TONE: Record<PropertyStatus, "ok" | "warn" | "neutral" | "danger"> = {
  borrador: "neutral",
  publicada: "ok",
  pausada: "warn",
  vendida: "neutral",
  arrendada: "neutral",
  archivada: "neutral",
};

export function formatPrice(price: number, currency: Currency): string {
  if (currency === "UF") return `UF ${price.toLocaleString("es-CL", { maximumFractionDigits: 2 })}`;
  if (currency === "USD")
    return `US$ ${price.toLocaleString("es-CL", { maximumFractionDigits: 2 })}`;
  return `$ ${price.toLocaleString("es-CL", { maximumFractionDigits: 0 })}`;
}
