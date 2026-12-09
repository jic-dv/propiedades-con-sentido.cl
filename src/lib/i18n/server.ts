import "server-only";
import { DEFAULT_LANG, type Lang } from "./config";
import { de } from "./messages/de";
import { en } from "./messages/en";
import { fr } from "./messages/fr";
import { pt } from "./messages/pt";
import { createT, type Messages, type T } from "./translate";

const MESSAGES: Record<Lang, Messages> = { es: {}, en, pt, fr, de };

/** Traducciones de un idioma (vacio en español: el texto original es la clave). */
export function getMessages(lang: Lang): Messages {
  return MESSAGES[lang] ?? MESSAGES[DEFAULT_LANG];
}

export function getT(lang: Lang): T {
  return createT(getMessages(lang));
}
