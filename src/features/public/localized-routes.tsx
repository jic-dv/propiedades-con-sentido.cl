import type { Metadata } from "next";
import { Suspense } from "react";
import PropertyDetail, { propertyMetadata } from "@/features/public/property-detail";
import { listSitemapEntries } from "@/features/public/queries";
import PublicShell from "@/features/public/public-shell";
import Home, { homeMetadata } from "@/features/public/home";
import type { Lang } from "@/lib/i18n/config";
import { PublicDetailSkeleton } from "@/shared/components/ui/skeleton";

/**
 * Rutas en inglés, portugués, francés y alemán (/en, /pt, /fr, /de). Cada idioma tiene su propia carpeta estática
 * en app/ (y no un segmento dinámico [lang]): así cualquier otra URL desconocida sigue respondiendo 404 real.
 */

export const localizedHomeMetadata = (lang: Lang): Promise<Metadata> => homeMetadata(lang);

export const LocalizedHome = ({ lang }: { lang: Lang }) => <Home lang={lang} />;

export const LocalizedShell = ({ lang, children }: { lang: Lang; children: React.ReactNode }) => (
  <PublicShell lang={lang}>{children}</PublicShell>
);

export async function localizedSlugParams() {
  const entries = await listSitemapEntries();
  return entries.length ? entries.map((e) => ({ slug: e.slug })) : [{ slug: "sin-propiedades" }];
}

export const localizedPropertyMetadata = async (
  lang: Lang,
  params: Promise<{ slug: string }>,
): Promise<Metadata> => propertyMetadata(lang, (await params).slug);

async function Detail({ lang, params }: { lang: Lang; params: Promise<{ slug: string }> }) {
  return <PropertyDetail lang={lang} slug={(await params).slug} />;
}

export function LocalizedPropertyPage({
  lang,
  params,
}: {
  lang: Lang;
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <Suspense fallback={<PublicDetailSkeleton />}>
        <Detail lang={lang} params={params} />
      </Suspense>
    </main>
  );
}
