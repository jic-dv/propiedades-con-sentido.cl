import type { Metadata } from "next";
import { Suspense } from "react";
import PropertyDetail, { propertyMetadata } from "@/features/public/property-detail";
import { listSitemapEntries } from "@/features/public/queries";
import { PublicDetailSkeleton } from "@/shared/components/ui/skeleton";

/**
 * Las fichas publicadas se generan en el build y se sirven estaticas desde la CDN; las nuevas se generan en la
 * primera visita y quedan en cache. Con Cache Components hace falta al menos un valor: si no hay propiedades
 * publicadas se usa uno que no existe (responde 404).
 */
export async function generateStaticParams() {
  const entries = await listSitemapEntries();
  return entries.length ? entries.map((e) => ({ slug: e.slug })) : [{ slug: "sin-propiedades" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/propiedades/[slug]">): Promise<Metadata> {
  return propertyMetadata("es", (await params).slug);
}

async function Detail({ params }: { params: PageProps<"/propiedades/[slug]">["params"] }) {
  return <PropertyDetail lang="es" slug={(await params).slug} />;
}

export default function Page({ params }: PageProps<"/propiedades/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <Suspense fallback={<PublicDetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
