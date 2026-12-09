import "server-only";
import { DEFAULT_LANG, type Lang } from "@/lib/i18n/config";
import { translateContent } from "@/lib/i18n/content";
import { getT } from "@/lib/i18n/server";
import { getSection, type SectionContent } from "./queries";

/**
 * Seccion del CMS en el idioma pedido. El contenido se guarda en español; en otro idioma se traducen los
 * textos que tienen traduccion (enlaces, correos y telefonos no). Un texto editado en el CMS sin traduccion
 * se muestra en español.
 */
export async function getSectionT(
  lang: Lang,
  pageKey: string,
  sectionKey: string,
): Promise<SectionContent> {
  const section = await getSection(pageKey, sectionKey);
  if (lang === DEFAULT_LANG) return section;
  return { ...section, content: translateContent(getT(lang), section.content) };
}
