import type { MetadataRoute } from "next";
import { listSitemapEntries } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL;
  const entries = await listSitemapEntries();
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/propiedades`, changeFrequency: "daily", priority: 0.9 },
    ...entries.map((e) => ({
      url: `${site}/propiedades/${e.slug}`,
      lastModified: e.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
