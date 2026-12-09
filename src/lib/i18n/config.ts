// Idiomas de la web publica. El español vive en la raiz (/) y es el principal; el resto, bajo su prefijo
// (/en, /pt, /fr, /de). El panel y el ingreso no se traducen.

export const LANGS = ["es", "en", "pt", "fr", "de"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "es";

/** Idiomas con prefijo en la URL (todos menos el principal). */
export const PREFIXED_LANGS = LANGS.filter((l) => l !== DEFAULT_LANG);

export const LANG_META: Record<
  Lang,
  { label: string; short: string; htmlLang: string; ogLocale: string; numberLocale: string }
> = {
  es: {
    label: "Español",
    short: "ES",
    htmlLang: "es-CL",
    ogLocale: "es_CL",
    numberLocale: "es-CL",
  },
  en: { label: "English", short: "EN", htmlLang: "en", ogLocale: "en_US", numberLocale: "en-US" },
  pt: { label: "Português", short: "PT", htmlLang: "pt", ogLocale: "pt_BR", numberLocale: "pt-BR" },
  fr: { label: "Français", short: "FR", htmlLang: "fr", ogLocale: "fr_FR", numberLocale: "fr-FR" },
  de: { label: "Deutsch", short: "DE", htmlLang: "de", ogLocale: "de_DE", numberLocale: "de-DE" },
};

export function isLang(value: string | undefined | null): value is Lang {
  return !!value && (LANGS as readonly string[]).includes(value);
}

export function isPrefixedLang(value: string | undefined | null): value is Lang {
  return isLang(value) && value !== DEFAULT_LANG;
}

/**
 * Ruta en un idioma: "/" -> "/en", "/#contacto" -> "/en#contacto", "/propiedades/x" -> "/en/propiedades/x".
 * Las rutas externas (https://...) y las que no son de la web publica (panel, ingreso, legales) no cambian.
 */
const NEUTRAL = /^\/(panel|ingresar|auth|api|terminos|privacidad|images|_next)(\/|$|[?#])/;

export function langPath(lang: Lang, href: string): string {
  if (lang === DEFAULT_LANG) return href;
  if (!href.startsWith("/") || href.startsWith("//") || NEUTRAL.test(href)) return href;
  if (href === "/") return `/${lang}`;
  if (href.startsWith("/#") || href.startsWith("/?")) return `/${lang}${href.slice(1)}`;
  return `/${lang}${href}`;
}

/** Quita el prefijo de idioma de una ruta ("/en/propiedades/x" -> "/propiedades/x"). */
export function stripLang(pathname: string): string {
  const m = pathname.match(/^\/([a-z]{2})(\/.*)?$/);
  if (m && isPrefixedLang(m[1])) return m[2] || "/";
  return pathname;
}
