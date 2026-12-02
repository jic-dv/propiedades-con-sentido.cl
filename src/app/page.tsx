import type { Metadata } from "next";
import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuClipboardCheck,
  LuHandshake,
  LuKey,
  LuMail,
  LuMapPin,
  LuPhone,
  LuQuote,
  LuTag,
  LuTrendingUp,
} from "react-icons/lu";
import ContactForm from "@/features/contact/contact-form";
import BrandLogo from "@/features/public/brand-logo";
import JsonLd from "@/features/public/json-ld";
import OperationStrip from "@/features/public/operation-strip";
import PropertyExplorer from "@/features/public/property-explorer";
import PublicShell from "@/features/public/public-shell";
import { getSection, listCommunes, listProperties } from "@/features/public/queries";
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

const DOTS = [
  "bg-brand-blue",
  "bg-brand-orange",
  "bg-brand-green",
  "bg-brand-pink",
  "bg-brand-blue",
] as const;

const SERVICES: { icon: IconType; href?: string }[] = [
  { icon: LuTag },
  { icon: LuKey },
  { icon: LuClipboardCheck, href: "/administracion" },
  { icon: LuTrendingUp, href: "/inversiones" },
  { icon: LuHandshake },
];

/** Antetitulo de seccion: linea corta en color de marca y texto espaciado. */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-brand-blue-text flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase">
      <span aria-hidden="true" className="bg-brand-orange h-px w-8" />
      {children}
    </p>
  );
}

/** El titulo se parte en la primera coma: la segunda parte va en cursiva con subrayado de color. */
function HeroTitle({ text }: { text: string }) {
  const i = text.indexOf(", ");
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i + 1)}{" "}
      <em className="text-ink relative inline-block font-normal italic">
        {text.slice(i + 2)}
        <span
          aria-hidden="true"
          className="from-brand-orange absolute -bottom-1 left-0 h-[3px] w-3/4 rounded-full bg-gradient-to-r to-transparent"
        />
      </em>
    </>
  );
}

const contactIcon =
  "text-accent flex size-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm";

export default async function Page() {
  const [hero, services, about, values, contact, firstPage, communes] = await Promise.all([
    getSection("inicio", "hero"),
    getSection("inicio", "services"),
    getSection("inicio", "about"),
    getSection("inicio", "values"),
    getSection("inicio", "contact"),
    listProperties({ page: 1 }),
    listCommunes(),
  ]);
  const valueItems = (values.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const [bioLead, ...bioRest] = (about.content.body ?? "").split(/\n{2,}/).filter(Boolean);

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
        {/* PORTADA */}
        {hero.visible ? (
          <section className="via-surface to-surface-2 relative isolate overflow-hidden bg-gradient-to-br from-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/hero.webp"
              alt=""
              width={730}
              height={800}
              fetchPriority="high"
              className="absolute inset-y-0 right-0 -z-10 hidden h-full w-[58%] [mask-image:linear-gradient(to_right,transparent,transparent_6%,black_48%)] object-cover object-left lg:block"
            />
            <span
              aria-hidden="true"
              className="bg-brand-blue/10 absolute -top-32 -left-32 -z-10 size-96 rounded-full blur-3xl"
            />
            <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:py-16 lg:min-h-[680px] lg:grid-cols-[1.4fr_0.9fr] lg:items-center">
              <div className="flex flex-col gap-8">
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
                <div className="flex max-w-2xl flex-col gap-6">
                  <h1 className="font-display text-ink text-[2.6rem] leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl lg:text-[3.8rem]">
                    <HeroTitle text={hero.content.title ?? ""} />
                  </h1>
                  {hero.content.subtitle ? (
                    <p className="text-ink/80 max-w-xl text-lg leading-relaxed">
                      {hero.content.subtitle}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3 pt-1">
                    {hero.content.cta_label && hero.content.cta_href ? (
                      <Link
                        href={hero.content.cta_href}
                        className="bg-accent shadow-soft group inline-flex min-h-13 items-center gap-3 rounded-full py-2 pr-2 pl-7 text-base font-medium text-white transition-all hover:brightness-125"
                      >
                        {hero.content.cta_label}
                        <span className="text-accent flex size-9 items-center justify-center rounded-full bg-white transition-transform group-hover:translate-x-0.5">
                          <LuArrowRight aria-hidden="true" className="size-4" />
                        </span>
                      </Link>
                    ) : null}
                    {hero.content.secondary_label && hero.content.secondary_href ? (
                      <Link
                        href={hero.content.secondary_href}
                        className="border-accent/70 text-accent inline-flex min-h-13 items-center gap-2 rounded-full border bg-white/80 px-7 text-base font-medium backdrop-blur transition-colors hover:bg-white"
                      >
                        {hero.content.secondary_label}
                        <LuArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="relative hidden h-full lg:block">
                <div className="border-line/60 shadow-soft absolute bottom-10 left-6 flex items-center gap-4 rounded-3xl border bg-white/85 px-5 py-4 backdrop-blur-md">
                  <span className="font-display text-brand-blue-text text-5xl leading-none">
                    13+
                  </span>
                  <span className="text-ink text-sm leading-tight font-medium">
                    años de experiencia
                    <br />
                    en corretaje inmobiliario
                  </span>
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero/hero.webp"
                alt=""
                width={730}
                height={800}
                className="shadow-soft aspect-[4/3] w-full rounded-[2rem] object-cover lg:hidden"
              />
            </div>
            <OperationStrip />
          </section>
        ) : (
          <h1 className="sr-only">Propiedades con Sentido</h1>
        )}

        {/* MANIFIESTO Y VALORES */}
        {values.visible ? (
          <section aria-labelledby="valores" className="bg-white">
            <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-4 py-20 text-center sm:py-24">
              <h2 id="valores" className="sr-only">
                {values.content.title}
              </h2>
              <LuQuote aria-hidden="true" className="text-brand-orange size-9" />
              {values.content.statement ? (
                <p className="font-display text-ink text-3xl leading-snug text-balance sm:text-[2.6rem]">
                  {values.content.statement}
                </p>
              ) : null}
              {valueItems.length > 0 ? (
                <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                  {valueItems.map((v, i) => (
                    <li
                      key={v}
                      className="text-ink flex items-center gap-2.5 text-xs font-semibold tracking-[0.3em] uppercase"
                    >
                      <span
                        aria-hidden="true"
                        className={`${DOTS[i % DOTS.length]} size-2 rotate-45 rounded-[2px]`}
                      />
                      {v}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* SERVICIOS */}
        {services.visible ? (
          <section
            id="servicios"
            aria-labelledby="servicios-titulo"
            className="bg-surface border-line scroll-mt-20 border-y"
          >
            <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-20 lg:grid-cols-[0.85fr_1.15fr]">
              <div className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
                <Eyebrow>Servicios</Eyebrow>
                <h2
                  id="servicios-titulo"
                  className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
                >
                  {services.content.title}
                </h2>
                {services.content.intro ? (
                  <p className="text-ink/75 max-w-md text-lg leading-relaxed">
                    {services.content.intro}
                  </p>
                ) : null}
                <Link
                  href="/#contacto"
                  className="text-accent group inline-flex min-h-11 w-fit items-center gap-2 font-medium"
                >
                  <span className="underline-offset-4 group-hover:underline">
                    Conversemos sobre tu caso
                  </span>
                  <LuArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <ol className="flex flex-col gap-4">
                {SERVICES.map(({ icon: Icon, href }, i) => {
                  const n = i + 1;
                  return (
                    <li
                      key={n}
                      className="group border-line shadow-card hover:shadow-soft relative flex gap-5 rounded-[1.75rem] border bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 sm:p-7"
                    >
                      <span
                        aria-hidden="true"
                        className="font-display text-ink/55 group-hover:text-brand-blue-text w-10 shrink-0 text-3xl leading-none transition-colors"
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                      <div className="flex flex-1 flex-col gap-2">
                        <h3 className="text-ink flex items-center gap-3 pr-6 text-lg font-semibold">
                          <span className="bg-accent-soft text-accent flex size-10 shrink-0 items-center justify-center rounded-xl">
                            <Icon aria-hidden="true" className="size-5" />
                          </span>
                          {services.content[`s${n}_title`]}
                        </h3>
                        <p className="text-muted leading-relaxed">
                          {services.content[`s${n}_text`]}
                        </p>
                        {href ? (
                          <Link
                            href={href}
                            className="text-accent inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
                          >
                            Conocer más
                            <LuArrowUpRight aria-hidden="true" className="size-4" />
                          </Link>
                        ) : null}
                      </div>
                      <span
                        aria-hidden="true"
                        className={`${DOTS[i]} absolute top-7 right-7 size-2.5 rotate-45 rounded-[2px]`}
                      />
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        ) : null}

        {/* PROPIEDADES */}
        <section
          id="propiedades"
          aria-labelledby="propiedades-titulo"
          className="relative scroll-mt-20 overflow-hidden bg-white"
        >
          <span
            aria-hidden="true"
            className="bg-brand-green/10 absolute top-20 -right-40 size-96 rounded-full blur-3xl"
          />
          <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20">
            <div className="flex flex-col gap-4">
              <Eyebrow>Propiedades</Eyebrow>
              <h2
                id="propiedades-titulo"
                className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
              >
                Encuentra tu <em className="italic">próxima propiedad</em>
              </h2>
              <p className="text-ink/75 max-w-2xl text-lg">
                Propiedades en venta y arriendo seleccionadas por nuestro equipo. Filtra por
                operación, tipo, comuna, precio y dormitorios.
              </p>
            </div>
            <PropertyExplorer
              initialRows={firstPage.rows}
              initialTotal={firstPage.total}
              communes={communes}
            />
          </div>
        </section>

        {/* NOSOTROS */}
        {about.visible ? (
          <section
            id="nosotros"
            aria-labelledby="nosotros-titulo"
            className="bg-surface-2 border-line scroll-mt-20 border-y"
          >
            <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-20 md:grid-cols-[0.95fr_1.05fr]">
              <div className="relative mx-auto w-full max-w-sm">
                <span
                  aria-hidden="true"
                  className="border-brand-blue/40 absolute -top-5 -left-5 h-full w-full rounded-[2.25rem] border"
                />
                <span
                  aria-hidden="true"
                  className="bg-brand-orange/15 absolute -right-5 -bottom-5 size-2/3 rounded-[2.25rem]"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/corredora/marcela-espinoza.webp"
                  alt={about.content.name ?? "Directora de la corredora"}
                  width={1086}
                  height={1448}
                  loading="lazy"
                  className="shadow-soft relative aspect-[4/5] w-full rounded-[2.25rem] object-cover object-top"
                />
              </div>
              <div className="flex flex-col gap-6">
                <Eyebrow>Nosotros</Eyebrow>
                <h2
                  id="nosotros-titulo"
                  className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
                >
                  {about.content.title}
                </h2>
                {bioLead ? (
                  <p className="font-display text-ink border-brand-orange border-l-2 pl-5 text-2xl leading-snug italic">
                    {bioLead}
                  </p>
                ) : null}
                {bioRest.map((t, i) => (
                  <p key={i} className="text-ink/80 text-lg leading-relaxed">
                    {t}
                  </p>
                ))}
                <div className="border-line flex flex-wrap items-center gap-x-6 gap-y-4 border-t pt-5">
                  <div>
                    <p className="font-display text-ink text-2xl italic">{about.content.name}</p>
                    <p className="text-brand-blue-text text-sm font-medium">{about.content.role}</p>
                  </div>
                  <Link
                    href="/#contacto"
                    className="bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-medium text-white shadow-sm transition-all hover:brightness-125 sm:ml-auto"
                  >
                    Conversemos
                    <LuArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* CONTACTO */}
        {contact.visible ? (
          <section
            id="contacto"
            aria-labelledby="contacto-titulo"
            className="to-accent-soft/70 relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-white"
          >
            <span
              aria-hidden="true"
              className="bg-brand-pink/10 absolute -bottom-40 -left-40 size-96 rounded-full blur-3xl"
            />
            <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 py-20 md:grid-cols-[0.9fr_1.1fr]">
              <div className="flex flex-col gap-5">
                <Eyebrow>Contacto</Eyebrow>
                <h2
                  id="contacto-titulo"
                  className="font-display text-ink text-4xl leading-tight font-medium sm:text-5xl"
                >
                  {contact.content.title}
                </h2>
                {contact.content.body ? (
                  <p className="text-ink/80 text-lg leading-relaxed">{contact.content.body}</p>
                ) : null}
                <ul className="flex flex-col gap-3">
                  {contact.content.email ? (
                    <li className="text-ink flex items-center gap-3">
                      <span className={contactIcon}>
                        <LuMail aria-hidden="true" className="size-4" />
                      </span>
                      {contact.content.email}
                    </li>
                  ) : null}
                  {contact.content.phone ? (
                    <li className="text-ink flex items-center gap-3">
                      <span className={contactIcon}>
                        <LuPhone aria-hidden="true" className="size-4" />
                      </span>
                      {contact.content.phone}
                    </li>
                  ) : null}
                  {contact.content.address ? (
                    <li className="text-ink flex items-center gap-3">
                      <span className={contactIcon}>
                        <LuMapPin aria-hidden="true" className="size-4" />
                      </span>
                      {contact.content.address}
                    </li>
                  ) : null}
                </ul>
              </div>
              <div className="border-line shadow-soft rounded-[2rem] border bg-white p-6 sm:p-9">
                <ContactForm />
              </div>
            </div>
          </section>
        ) : null}
      </main>
    </PublicShell>
  );
}
