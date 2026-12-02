import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ContactForm from "@/features/contact/contact-form";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import JsonLd from "@/features/public/json-ld";
import { getProperty } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";
import { publicImageUrl } from "@/lib/storage/keys";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function load(params: PageProps<"/propiedades/[slug]">["params"]) {
  const { slug } = await params;
  if (!SLUG.test(slug) || slug.length > 120) return null;
  return getProperty(slug);
}

export async function generateMetadata({
  params,
}: PageProps<"/propiedades/[slug]">): Promise<Metadata> {
  const p = await load(params);
  if (!p) return { title: "Propiedad no encontrada", robots: { index: false } };
  const description = (
    p.description || `${TYPE_LABEL[p.type]} en ${OPERATION_LABEL[p.operation].toLowerCase()}`
  )
    .replace(/\s+/g, " ")
    .slice(0, 160);
  return {
    title: p.title,
    description,
    alternates: { canonical: `/propiedades/${p.slug}` },
    openGraph: {
      title: p.title,
      description,
      type: "website",
      locale: "es_CL",
      url: `/propiedades/${p.slug}`,
      images: p.cover
        ? [{ url: publicImageUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, p.cover.prefix, "large") }]
        : [],
    },
  };
}

function Fact({ label, value }: { label: string; value: string | number | null }) {
  if (value === null) return null;
  return (
    <div className="border-line shadow-card rounded-2xl border bg-white p-4">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/propiedades/[slug]">["params"] }) {
  const p = await load(params);
  if (!p) notFound();
  const base = clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL;
  const [main, ...rest] = p.images;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: p.title,
          description: p.description || undefined,
          url: `${clientEnv.NEXT_PUBLIC_SITE_URL}/propiedades/${p.slug}`,
          datePosted: p.published_at ?? undefined,
          image: p.images.slice(0, 5).map((i) => publicImageUrl(base, i.prefix, "large")),
          offers: { "@type": "Offer", price: p.price, priceCurrency: p.currency },
          ...(p.commune ? { contentLocation: { "@type": "Place", name: p.commune } } : {}),
        }}
      />
      <nav aria-label="Ruta" className="text-sm">
        <Link
          href="/#propiedades"
          className="text-accent inline-flex min-h-11 items-center underline-offset-4 hover:underline"
        >
          <LuArrowLeft aria-hidden="true" className="mr-2 size-4" />
          Volver a propiedades
        </Link>
      </nav>
      <header className="flex flex-col gap-1">
        <p className="text-brand-blue-text text-xs font-semibold tracking-[0.2em] uppercase">
          {TYPE_LABEL[p.type]} en {OPERATION_LABEL[p.operation].toLowerCase()}
          {p.commune ? ` · ${p.commune}` : ""}
          {p.region ? `, ${p.region}` : ""}
        </p>
        <h1 className="font-display text-ink text-4xl font-medium text-balance sm:text-5xl">
          {p.title}
        </h1>
        <p className="bg-accent mt-2 w-fit rounded-full px-5 py-1.5 text-xl font-semibold text-white">
          {formatPrice(p.price, p.currency)}
        </p>
      </header>

      {main ? (
        <section aria-label="Imágenes" className="flex flex-col gap-3">
          <PropertyImage
            prefix={main.prefix}
            variant="large"
            alt={`${p.title}, imagen principal`}
            width={main.width}
            height={main.height}
            priority
            className="bg-surface-2 shadow-soft max-h-[34rem] w-full rounded-3xl object-cover"
          />
          {rest.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {rest.map((img, i) => (
                <li key={img.id}>
                  <a
                    href={publicImageUrl(base, img.prefix, "large")}
                    target="_blank"
                    rel="noopener"
                  >
                    <PropertyImage
                      prefix={img.prefix}
                      variant="thumb"
                      alt={`${p.title}, imagen ${i + 2} (se abre en una pestaña nueva)`}
                      width={480}
                      height={320}
                      className="aspect-[3/2] w-full rounded-2xl object-cover transition-opacity hover:opacity-90"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Fact label="Dormitorios" value={p.bedrooms} />
            <Fact label="Baños" value={p.bathrooms} />
            <Fact label="Estacionamientos" value={p.parking_spots} />
            <Fact
              label="Superficie construida"
              value={p.built_area_m2 !== null ? `${p.built_area_m2} m²` : null}
            />
            <Fact
              label="Superficie de terreno"
              value={p.land_area_m2 !== null ? `${p.land_area_m2} m²` : null}
            />
            <Fact
              label="Gastos comunes"
              value={
                p.common_expenses_clp !== null ? formatPrice(p.common_expenses_clp, "CLP") : null
              }
            />
          </dl>
          {p.description ? (
            <section aria-labelledby="descripcion" className="flex flex-col gap-2">
              <h2 id="descripcion" className="font-display text-ink text-2xl font-medium">
                Descripción
              </h2>
              <p className="max-w-prose whitespace-pre-line">{p.description}</p>
            </section>
          ) : null}
          {p.broker ? <p className="text-muted text-sm">Corredor a cargo: {p.broker}</p> : null}
        </div>
        <aside
          aria-labelledby="consulta"
          className="border-line shadow-soft h-fit rounded-3xl border bg-white p-6 lg:sticky lg:top-24"
        >
          <h2 id="consulta" className="font-display text-ink mb-4 text-2xl font-medium">
            Consulta por esta propiedad
          </h2>
          <ContactForm propertyId={p.id} />
        </aside>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/propiedades/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="text-muted">Cargando propiedad...</p>}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
