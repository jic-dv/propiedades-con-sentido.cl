import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/features/contact/contact-form";
import JsonLd from "@/features/public/json-ld";
import PropertyCard from "@/features/public/property-card";
import PublicShell from "@/features/public/public-shell";
import { getSection, listProperties } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";
import { buttonClasses } from "@/shared/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSection("inicio", "seo");
  const title = seo.content.title ?? "Propiedades con Sentido";
  const description = seo.content.description ?? "";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, type: "website", locale: "es_CL", url: "/" },
  };
}

export default async function Page() {
  const [hero, about, contact, featured] = await Promise.all([
    getSection("inicio", "hero"),
    getSection("inicio", "about"),
    getSection("inicio", "contact"),
    listProperties({ page: 1 }),
  ]);
  const cards = featured.rows.slice(0, 6);

  return (
    <PublicShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateAgent",
          name: "Propiedades con Sentido",
          url: clientEnv.NEXT_PUBLIC_SITE_URL,
          ...(contact.visible && contact.content.email ? { email: contact.content.email } : {}),
          ...(contact.visible && contact.content.phone ? { telephone: contact.content.phone } : {}),
        }}
      />
      <main className="flex flex-1 flex-col">
        {hero.visible ? (
          <section className="bg-surface-2 border-line border-b">
            <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-4 py-16 sm:py-24">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                {hero.content.title}
              </h1>
              {hero.content.subtitle ? (
                <p className="text-muted max-w-2xl text-lg">{hero.content.subtitle}</p>
              ) : null}
              {hero.content.cta_label && hero.content.cta_href ? (
                <Link href={hero.content.cta_href} className={buttonClasses("primary", "px-6")}>
                  {hero.content.cta_label}
                </Link>
              ) : null}
            </div>
          </section>
        ) : (
          <h1 className="sr-only">Propiedades con Sentido</h1>
        )}

        {cards.length > 0 ? (
          <section aria-labelledby="destacadas" className="mx-auto w-full max-w-6xl px-4 py-12">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 id="destacadas" className="text-2xl font-semibold">
                Propiedades recientes
              </h2>
              <Link href="/propiedades" className="text-sm underline">
                Ver todas
              </Link>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </ul>
          </section>
        ) : null}

        {about.visible ? (
          <section aria-labelledby="nosotros" className="mx-auto w-full max-w-6xl px-4 py-12">
            <h2 id="nosotros" className="mb-4 text-2xl font-semibold">
              {about.content.title}
            </h2>
            <p className="max-w-3xl whitespace-pre-line">{about.content.body}</p>
          </section>
        ) : null}

        {contact.visible ? (
          <section
            id="contacto"
            aria-labelledby="contacto-titulo"
            className="bg-surface-2 border-line border-t"
          >
            <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-2">
              <div className="flex flex-col gap-3">
                <h2 id="contacto-titulo" className="text-2xl font-semibold">
                  {contact.content.title}
                </h2>
                {contact.content.body ? <p>{contact.content.body}</p> : null}
                <ul className="flex flex-col gap-1 text-sm">
                  {contact.content.email ? <li>{contact.content.email}</li> : null}
                  {contact.content.phone ? <li>{contact.content.phone}</li> : null}
                  {contact.content.address ? <li>{contact.content.address}</li> : null}
                </ul>
              </div>
              <ContactForm />
            </div>
          </section>
        ) : null}
      </main>
    </PublicShell>
  );
}
