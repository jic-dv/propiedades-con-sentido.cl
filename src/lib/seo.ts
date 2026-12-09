import type { Metadata } from "next";

// Datos de marca y SEO compartidos por todas las paginas publicas.

export const SITE_NAME = "Propiedades con Sentido";
export const SITE_LOCALE = "es_CL";
export const SITE_AUTHOR = "Propiedades con Sentido";
export const SITE_FOUNDER = "Marcela Espinoza";
export const SITE_DESCRIPTION =
  "Propiedades con Sentido: corredora de propiedades boutique en Chile. Venta y arriendo de casas y departamentos, administración de arriendos y asesoría para inversionistas, con atención personalizada.";

/**
 * Imagen para compartir (og:image, twitter:image e image_src): la composicion de la portada (logo, titulo, subtitulo
 * y foto) en JPEG de 1200x630 y ~90 KB. Es estatica a proposito: un PNG generado pesaba ~780 KB y WhatsApp o
 * Facebook descartan las imagenes pesadas. Si cambia la portada, hay que reemplazar este archivo.
 */
export const OG_IMAGE = {
  url: "/images/og/propiedades-con-sentido.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Propiedades con Sentido: tu próxima decisión inmobiliaria merece sentido",
};

// Largos que piden Google y los auditores SEO: titulo entre 30 y 65 caracteres, descripcion entre 120 y 320.
export const TITLE_MIN = 30;
export const TITLE_MAX = 65;
export const DESCRIPTION_MIN = 120;
export const DESCRIPTION_MAX = 320;

/** Corta en el ultimo espacio antes del limite y agrega "…" (sin dejar palabras a medias). */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:|·-]+$/, "")}…`;
}

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Titulo completo (sin plantilla) dentro de 30-65 caracteres. Si viene corto (por ejemplo solo el nombre de la
 * marca desde el CMS) se le suma lo que hace la corredora; si viene largo se recorta.
 */
export function seoTitle(title: string, suffix = "Corredora de propiedades en Chile"): string {
  let t = squash(title) || SITE_NAME;
  if (t.length < TITLE_MIN) t = `${t} | ${suffix}`;
  return clip(t, TITLE_MAX);
}

/** Titulo de una pagina interna con la marca al final: "Casa en Ñuñoa | Propiedades con Sentido". */
export function pageTitle(name: string): string {
  const brand = ` | ${SITE_NAME}`;
  return seoTitle(`${clip(squash(name), TITLE_MAX - brand.length)}${brand}`);
}

const DESCRIPTION_FILLER =
  "Casas, departamentos y oficinas en venta y arriendo en Santiago y todo Chile, con atención personalizada.";

/** Descripcion dentro de 120-320 caracteres: si es corta se completa con `filler`, si es larga se recorta. */
export function seoDescription(text: string, filler = DESCRIPTION_FILLER): string {
  let d = squash(text);
  if (d.length < DESCRIPTION_MIN) {
    d = squash(`${d}${d && !/[.!?…]$/.test(d) ? "." : ""} ${filler}`);
    if (d.length < DESCRIPTION_MIN) d = squash(`${d} ${SITE_DESCRIPTION}`);
  }
  return clip(d, DESCRIPTION_MAX);
}

/** Busquedas principales de la marca. Las de cada propiedad se suman con propertyKeywords(). */
export const BASE_KEYWORDS = [
  "propiedades con sentido",
  "propiedades en chile",
  "corredora de propiedades",
  "corredora de propiedades boutique",
  "corredora boutique",
  "propiedades en venta",
  "propiedades en arriendo",
  "arriendo",
  "arriendo de departamentos",
  "arriendo de casas",
  "venta de casas",
  "venta de departamentos",
  "administración de arriendos",
  "arriendo con administración",
  "asesoría inmobiliaria",
  "inversión inmobiliaria",
  "corredora de propiedades santiago",
  "propiedades región metropolitana",
  "gestión inmobiliaria",
  "Marcela Espinoza corredora",
];

type KeywordSource = {
  operation: string;
  type: string;
  commune: string | null;
  region?: string | null;
};

/**
 * Keywords de busqueda a partir de una propiedad: "arriendo departamento las condes", "casa en venta en
 * providencia", "propiedades en ñuñoa"... Con todas las propiedades publicadas, la portada se posiciona por cada
 * combinacion real de operacion, tipo y comuna.
 */
export function propertyKeywords({ operation, type, commune, region }: KeywordSource): string[] {
  const op = operation.toLowerCase();
  const t = type.toLowerCase();
  const out = [`${t} en ${op}`, `${op} ${t}`];
  if (commune) {
    const c = commune.toLowerCase();
    out.push(
      `${op} ${t} ${c}`,
      `${t} en ${op} en ${c}`,
      `${op} en ${c}`,
      `propiedades en ${c}`,
      `corredora de propiedades ${c}`,
    );
  }
  if (region) out.push(`propiedades ${region.toLowerCase()}`);
  return out;
}

/** Une listas de keywords sin repetir, respetando el orden (las primeras pesan mas). */
export function mergeKeywords(...lists: string[][]): string[] {
  return [
    ...new Set(
      lists
        .flat()
        .map((k) => k.trim())
        .filter(Boolean),
    ),
  ];
}

/** Open Graph y Twitter completos: Next no mezcla estos objetos con los del layout, cada pagina los repite. */
export function socialMetadata({
  title,
  description,
  url,
  images = [OG_IMAGE],
  type = "website",
  locale = SITE_LOCALE,
}: {
  title: string;
  description: string;
  url: string;
  /** Idioma de la pagina para Open Graph (es_CL, en_US...). */
  locale?: string;
  images?: { url: string; width?: number; height?: number; alt?: string }[];
  type?: "website" | "article";
}): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { title, description, url, type, locale, siteName: SITE_NAME, images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

/** Codigo ISO 4217 para schema.org: la UF es "CLF" (Google no reconoce "UF"). */
export function isoCurrency(currency: string): string {
  return currency === "UF" ? "CLF" : currency;
}
