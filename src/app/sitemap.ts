import type { MetadataRoute } from "next";
import { IS_LEGAL_DRAFT } from "@/features/legal/version";
import { listPublishedProperties, listSitemapEntries } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";
import { LANGS, langPath } from "@/lib/i18n/config";
import { OG_IMAGE } from "@/lib/seo";
import { publicImageUrl } from "@/lib/storage/keys";

/** Mapa del sitio para Google: portada, cada propiedad publicada (con sus fotos) y los textos legales vigentes. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL;
  const base = clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL;
  const [entries, properties] = await Promise.all([
    listSitemapEntries(),
    listPublishedProperties(),
  ]);
  const bySlug = new Map(properties.map((p) => [p.slug, p]));
  const latest = entries[0]?.updated_at;
  // Cada pagina traducida declara sus equivalentes en los otros idiomas (hreflang).
  const alternates = (path: string) => ({
    languages: Object.fromEntries(LANGS.map((l) => [l, `${site}${langPath(l, path)}`])),
  });

  return [
    ...LANGS.map((lang) => ({
      url: `${site}${langPath(lang, "/")}`,
      ...(latest ? { lastModified: latest } : {}),
      changeFrequency: "daily" as const,
      priority: lang === "es" ? 1 : 0.9,
      images: [`${site}${OG_IMAGE.url}`],
      alternates: alternates("/"),
    })),
    ...entries.flatMap((e) => {
      const p = bySlug.get(e.slug);
      const path = `/propiedades/${e.slug}`;
      return LANGS.map((lang) => ({
        url: `${site}${langPath(lang, path)}`,
        lastModified: e.updated_at,
        changeFrequency: "weekly" as const,
        priority: lang === "es" ? 0.8 : 0.7,
        alternates: alternates(path),
        ...(p?.images.length
          ? { images: p.images.slice(0, 5).map((i) => publicImageUrl(base, i.prefix, "large")) }
          : {}),
      }));
    }),
    // Los borradores legales no se indexan (llevan noindex): no se listan hasta publicar la version final.
    ...(IS_LEGAL_DRAFT
      ? []
      : [
          { url: `${site}/terminos`, changeFrequency: "yearly" as const, priority: 0.2 },
          { url: `${site}/privacidad`, changeFrequency: "yearly" as const, priority: 0.2 },
        ]),
  ];
}
