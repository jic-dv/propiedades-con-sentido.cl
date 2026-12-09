export const operations = [
  "venta",
  "arriendo",
  "arriendo_temporal",
  "arriendo_administracion",
] as const;
export const propertyTypes = [
  "casa",
  "departamento",
  "parcela",
  "oficina",
  "terreno",
  "local_comercial",
  "sepultura",
  "sitio",
  "agricola",
  "estacionamiento",
  "bodega",
] as const;
export const propertyStatuses = [
  "borrador",
  "publicada",
  "pausada",
  "vendida",
  "arrendada",
  "archivada",
] as const;
// En la creacion solo se ofrecen pesos y UF; USD se conserva para propiedades ya guardadas.
export const currencies = ["CLP", "UF"] as const;
export const storedCurrencies = ["CLP", "UF", "USD"] as const;

export type Operation = (typeof operations)[number];
export type PropertyType = (typeof propertyTypes)[number];
export type PropertyStatus = (typeof propertyStatuses)[number];
export type Currency = (typeof storedCurrencies)[number];

export const OPERATION_LABEL: Record<Operation, string> = {
  venta: "Venta",
  arriendo: "Arriendo",
  arriendo_temporal: "Arriendo temporal",
  arriendo_administracion: "Arriendo con administración",
};

/** Arriendo en cualquiera de sus formas (para textos como "Precio de arriendo"). */
export function isRental(op: Operation): boolean {
  return op !== "venta";
}

// Incluye "local" y "campo" (valores antiguos del enum) por si queda alguna fila sin migrar.
export const TYPE_LABEL: Record<PropertyType | "local" | "campo", string> = {
  casa: "Casa",
  departamento: "Departamento",
  parcela: "Parcela",
  oficina: "Oficina",
  terreno: "Terreno",
  local_comercial: "Local comercial",
  sepultura: "Sepultura",
  sitio: "Sitio",
  agricola: "Agrícola",
  estacionamiento: "Estacionamiento",
  bodega: "Bodega",
  local: "Local",
  campo: "Campo",
};

/** Tipos que se venden por superficie de terreno y no por superficie construida. */
export const LAND_TYPES: ReadonlySet<string> = new Set([
  "terreno",
  "parcela",
  "sitio",
  "agricola",
  "campo",
  "sepultura",
]);

export const STATUS_LABEL: Record<PropertyStatus, string> = {
  borrador: "Borrador",
  publicada: "Activa",
  pausada: "Pausada",
  vendida: "Vendida",
  arrendada: "Arrendada",
  archivada: "Archivada",
};
export const STATUS_HELP: Record<PropertyStatus, string> = {
  publicada: "Visible en la web y recibe solicitudes.",
  borrador: "Solo la ve el equipo. Útil mientras la preparas.",
  pausada: "Se oculta de la web por un tiempo.",
  vendida: "Se vendió: sale de la web y queda en el historial.",
  arrendada: "Se arrendó: sale de la web y queda en el historial.",
  archivada: "Fuera de uso. No se muestra en la web.",
};
export const STATUS_TONE: Record<PropertyStatus, "ok" | "warn" | "neutral" | "danger"> = {
  borrador: "neutral",
  publicada: "ok",
  pausada: "warn",
  vendida: "neutral",
  arrendada: "neutral",
  archivada: "neutral",
};

export function formatPrice(price: number, currency: Currency, locale = "es-CL"): string {
  if (currency === "UF") return `UF ${price.toLocaleString(locale, { maximumFractionDigits: 2 })}`;
  if (currency === "USD")
    return `US$ ${price.toLocaleString(locale, { maximumFractionDigits: 2 })}`;
  return `$ ${price.toLocaleString(locale, { maximumFractionDigits: 0 })}`;
}
