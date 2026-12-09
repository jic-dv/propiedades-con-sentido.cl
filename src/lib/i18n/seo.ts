import type { Metadata } from "next";
import { DEFAULT_LANG, LANG_META, LANGS, langPath, type Lang } from "./config";

/**
 * Canonica y versiones por idioma (hreflang) de una pagina publica. `path` es la ruta en español
 * ("/" o "/propiedades/slug"); cada idioma enlaza con las demas y x-default apunta al español.
 */
export function alternatesFor(lang: Lang, path: string): NonNullable<Metadata["alternates"]> {
  return {
    canonical: langPath(lang, path),
    languages: {
      ...Object.fromEntries(LANGS.map((l) => [LANG_META[l].htmlLang, langPath(l, path)])),
      "x-default": langPath(DEFAULT_LANG, path),
    },
  };
}
