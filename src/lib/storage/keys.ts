// Claves de objetos y limites de imagenes. Sin dependencias de servidor: se usa tambien en el navegador.

export const IMAGE_VARIANTS = ["large", "thumb"] as const;
export type ImageVariant = (typeof IMAGE_VARIANTS)[number];

// Limite duro por archivo. El navegador comprime a mucho menos; esto es la red de seguridad del servidor.
export const MAX_VARIANT_BYTES: Record<ImageVariant, number> = {
  large: 900 * 1024,
  thumb: 120 * 1024,
};

// Limite del plan: 30 fotos por propiedad (tambien lo exige la base de datos).
export const MAX_IMAGES_PER_PROPERTY = 30;

// Cabeceras que el navegador debe enviar en el PUT: estan firmadas, cualquier diferencia se rechaza.
export const UPLOAD_HEADERS = {
  "Content-Type": "image/webp",
  "Cache-Control": "public, max-age=31536000, immutable",
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

// Prefijo guardado en property_images.storage_key: properties/{propertyId}/{imageId}
export function imagePrefix(propertyId: string, imageId: string): string {
  if (!isUuid(propertyId) || !isUuid(imageId)) throw new Error("Identificador invalido");
  return `properties/${propertyId}/${imageId}`;
}

// Clave del objeto de una variante: {prefijo}/{variante}.webp
export function variantKey(prefix: string, variant: ImageVariant): string {
  return `${prefix}/${variant}.webp`;
}

export function variantKeys(prefix: string): string[] {
  return IMAGE_VARIANTS.map((v) => variantKey(prefix, v));
}

// URL publica de una variante. `base` viene de NEXT_PUBLIC_IMAGES_BASE_URL, sin barra final.
export function publicImageUrl(base: string, prefix: string, variant: ImageVariant): string {
  return `${base}/${variantKey(prefix, variant)}`;
}

// Un archivo WebP empieza con "RIFF" + 4 bytes de tamano + "WEBP".
export function isWebpHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
}
