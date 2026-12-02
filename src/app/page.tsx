import type { Metadata } from "next";
import Link from "next/link";
import BrandLogo from "@/features/public/brand-logo";
import ContactForm from "@/features/contact/contact-form";
import JsonLd from "@/features/public/json-ld";
import PropertyCard from "@/features/public/property-card";
import PublicShell from "@/features/public/public-shell";
import { getSection, listProperties } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";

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

const eyebrow = "text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase";
const dots = [
  "bg-brand-blue",
  "bg-brand-orange",
  "bg-brand-green",
  "bg-brand-pink",
  "bg-brand-blue",
] as const;

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

const SERVICE_ICONS = [
  // etiqueta, llave, portapapeles, grafico, personas
  <path
    key="a"
    d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01"
  />,
  <path
    key="b"
    d="M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3"
  />,
  <path
    key="c"
    d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6v4H9zM9 14l2 2 4-4"
  />,
  <path key="d" d="M23 6l-9.5 9.5-5-5L1 18M17 6h6v6" />,
  <path
    key="e"
    d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"
  />,
];

/** El texto del titulo se parte en la primera coma: la segunda parte va en cursiva con subrayado de color. */
function HeroTitle({ text }: { text: string }) {
  const i = text.indexOf(", ");
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i + 1)}{" "}
      <em className="text-ink relative block font-normal italic">
        {text.slice(i + 2)}
        <span
          aria-hidden="true"
          className="from-brand-orange absolute -bottom-2 left-0 h-[3px] w-2/3 rounded-full bg-gradient-to-r to-transparent"
        />
      </em>
    </>
  );
}

export default async function Page() {
  const [hero, services, about, values, contact, featured] = await Promise.all([
    getSection("inicio", "hero"),
    getSection("inicio", "services"),
    getSection("inicio", "about"),
    getSection("inicio", "values"),
    getSection("inicio", "contact"),
    listProperties({ page: 1 }),
  ]);
  const cards = featured.rows.slice(0, 6);
  const valueItems = (values.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const bio = (about.content.body ?? "").split(/\n{2,}/).filter(Boolean);

  return (
    <PublicShell home>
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
          <section className="via-surface to-surface-2 relative isolate overflow-hidden bg-gradient-to-br from-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/hero.webp"
              alt=""
              width={730}
              height={800}
              fetchPriority="high"
              className="absolute inset-y-0 right-0 -z-10 hidden h-full w-[58%] [mask-image:linear-gradient(to_right,transparent,transparent_8%,black_50%)] object-cover object-left lg:block"
            />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:py-16 lg:min-h-[640px] lg:justify-center">
              <div className="flex max-w-xl flex-col gap-3">
                <BrandLogo size="lg" />
                <div className="flex items-center gap-4" aria-hidden="true">
                  <span className="bg-ink/30 h-px w-10" />
                  <span className="text-ink text-xs font-medium tracking-[0.3em] uppercase sm:text-sm">
                    Corredora boutique
                  </span>
                  <span className="bg-ink/30 h-px flex-1" />
                </div>
                <p className="sr-only">Corredora boutique</p>
              </div>
              <div className="flex max-w-2xl flex-col gap-5">
                <h1 className="font-display text-ink text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl">
                  <HeroTitle text={hero.content.title ?? ""} />
                </h1>
                {hero.content.subtitle ? (
                  <p className="text-ink/80 max-w-xl text-lg leading-relaxed">
                    {hero.content.subtitle}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-3 pt-2">
                  {hero.content.cta_label && hero.content.cta_href ? (
                    <Link
                      href={hero.content.cta_href}
                      className="bg-accent shadow-soft inline-flex min-h-12 items-center gap-2 rounded-full px-7 text-base font-medium text-white transition-all hover:brightness-125"
                    >
                      {hero.content.cta_label}
                      <Arrow />
                    </Link>
                  ) : null}
                  {hero.content.secondary_label && hero.content.secondary_href ? (
                    <Link
                      href={hero.content.secondary_href}
                      className="border-accent text-accent inline-flex min-h-12 items-center gap-2 rounded-full border bg-white/80 px-7 text-base font-medium backdrop-blur transition-colors hover:bg-white"
                    >
                      {hero.content.secondary_label}
                      <Arrow />
                    </Link>
                  ) : null}
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero/hero.webp"
                alt=""
                width={730}
                height={800}
                className="shadow-soft aspect-[4/3] w-full rounded-3xl object-cover lg:hidden"
              />
            </div>
            <nav
              aria-label="Operaciones"
              className="border-line relative border-t bg-white/80 backdrop-blur"
            >
              <ul className="mx-auto flex w-full max-w-6xl items-stretch justify-center divide-x divide-[var(--color-line)] px-4">
                {[
                  { label: "Venta", href: "/propiedades?operacion=venta" },
                  { label: "Arriendo", href: "/propiedades?operacion=arriendo" },
                  { label: "Administración", href: "/administracion" },
                  { label: "Inversión", href: "/inversiones" },
                ].map((o) => (
                  <li key={o.label} className="flex-1 text-center">
                    <Link
                      href={o.href}
                      className="text-ink hover:text-brand-blue-text inline-flex min-h-14 w-full items-center justify-center text-[0.65rem] font-medium tracking-[0.1em] uppercase transition-colors sm:text-base sm:tracking-[0.3em]"
                    >
                      {o.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </section>
        ) : (
          <h1 className="sr-only">Propiedades con Sentido</h1>
        )}

        {services.visible ? (
          <section
            id="servicios"
            aria-labelledby="servicios-titulo"
            className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16"
          >
            <div className="mb-10 flex max-w-2xl flex-col gap-3">
              <p className={eyebrow}>Servicios</p>
              <h2
                id="servicios-titulo"
                className="font-display text-ink text-3xl font-medium sm:text-4xl"
              >
                {services.content.title}
              </h2>
              {services.content.intro ? (
                <p className="text-muted text-lg">{services.content.intro}</p>
              ) : null}
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
              {[1, 2, 3, 4, 5].map((n) => (
                <li
                  key={n}
                  className={`${n <= 3 ? "lg:col-span-2" : "lg:col-span-3"} border-line shadow-card hover:shadow-soft flex flex-col gap-3 rounded-3xl border bg-white p-6 transition-shadow`}
                >
                  <span className="bg-accent-soft text-accent flex size-12 items-center justify-center rounded-2xl">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {SERVICE_ICONS[n - 1]}
                    </svg>
                  </span>
                  <h3 className="text-ink text-lg font-semibold">
                    {services.content[`s${n}_title`]}
                  </h3>
                  <p className="text-muted">{services.content[`s${n}_text`]}</p>
                  {n === 3 || n === 4 ? (
                    <Link
                      href={n === 3 ? "/administracion" : "/inversiones"}
                      className="text-accent inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
                    >
                      Conocer más
                      <Arrow />
                    </Link>
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`${dots[n - 1]} mt-auto h-1 w-10 rounded-full`}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {cards.length > 0 ? (
          <section aria-labelledby="destacadas" className="bg-surface-2 border-line border-y">
            <div className="mx-auto w-full max-w-6xl px-4 py-16">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <p className={eyebrow}>Propiedades</p>
                  <h2
                    id="destacadas"
                    className="font-display text-ink text-3xl font-medium sm:text-4xl"
                  >
                    Propiedades destacadas
                  </h2>
                </div>
                <Link
                  href="/propiedades"
                  className="text-accent inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline"
                >
                  Ver todas
                  <Arrow />
                </Link>
              </div>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {about.visible ? (
          <section
            id="nosotros"
            aria-labelledby="nosotros-titulo"
            className="mx-auto grid w-full max-w-6xl scroll-mt-20 items-center gap-12 px-4 py-20 md:grid-cols-[0.9fr_1.1fr]"
          >
            <div className="relative mx-auto w-full max-w-sm">
              <span
                aria-hidden="true"
                className="bg-brand-orange/20 absolute -top-4 -left-4 size-3/4 rounded-[2rem]"
              />
              <span
                aria-hidden="true"
                className="bg-brand-blue/15 absolute -right-4 -bottom-4 size-3/4 rounded-[2rem]"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/corredora/marcela-espinoza.webp"
                alt={about.content.name ?? "Directora de la corredora"}
                width={1086}
                height={1448}
                loading="lazy"
                className="shadow-soft relative aspect-[4/5] w-full rounded-[2rem] object-cover object-top"
              />
            </div>
            <div className="flex flex-col gap-5">
              <p className={eyebrow}>Nosotros</p>
              <h2
                id="nosotros-titulo"
                className="font-display text-ink text-3xl leading-tight font-medium text-balance sm:text-4xl"
              >
                {about.content.title}
              </h2>
              <div>
                <p className="text-ink text-xl font-semibold">{about.content.name}</p>
                <p className="text-brand-blue-text font-medium">{about.content.role}</p>
              </div>
              <div className="text-ink/80 flex flex-col gap-3 text-lg leading-relaxed">
                {bio.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
              </div>
              {values.visible && valueItems.length > 0 ? (
                <div className="border-line mt-2 border-t pt-5">
                  <h3 className="text-muted mb-3 text-sm font-semibold tracking-[0.2em] uppercase">
                    {values.content.title}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {valueItems.map((v, i) => (
                      <li
                        key={v}
                        className="border-line text-ink flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm"
                      >
                        <span
                          aria-hidden="true"
                          className={`${dots[i % dots.length]} size-2 rounded-full`}
                        />
                        {v}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {contact.visible ? (
          <section
            id="contacto"
            aria-labelledby="contacto-titulo"
            className="from-surface-2 to-accent-soft/60 border-line scroll-mt-20 border-t bg-gradient-to-b"
          >
            <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:grid-cols-2">
              <div className="flex flex-col gap-4">
                <p className={eyebrow}>Contacto</p>
                <h2
                  id="contacto-titulo"
                  className="font-display text-ink text-3xl font-medium sm:text-4xl"
                >
                  {contact.content.title}
                </h2>
                {contact.content.body ? (
                  <p className="text-ink/80 text-lg">{contact.content.body}</p>
                ) : null}
                <ul className="flex flex-col gap-1 text-base">
                  {contact.content.email ? <li>{contact.content.email}</li> : null}
                  {contact.content.phone ? <li>{contact.content.phone}</li> : null}
                  {contact.content.address ? <li>{contact.content.address}</li> : null}
                </ul>
              </div>
              <div className="border-line shadow-soft rounded-3xl border bg-white p-6 sm:p-8">
                <ContactForm />
              </div>
            </div>
          </section>
        ) : null}
      </main>
    </PublicShell>
  );
}
