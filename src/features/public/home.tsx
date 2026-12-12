import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { IconType } from "react-icons";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuClipboardCheck,
  LuHandshake,
  LuHammer,
  LuKey,
  LuMail,
  LuMapPin,
  LuPaintRoller,
  LuQuote,
  LuSparkles,
  LuTag,
  LuTrendingUp,
} from "react-icons/lu";
import ContactForm from "@/features/contact/contact-form";
import BrandLogo, { BrandMark } from "@/features/public/brand-logo";
import JsonLd from "@/features/public/json-ld";
import { Reveal, RevealItem } from "@/features/public/motion/reveal";
import OperationStrip from "@/features/public/operation-strip";
import PropertyExplorer from "@/features/public/property-explorer";
import TeamSection from "@/features/team/team-section";
import PublicShell from "@/features/public/public-shell";
import { listPublishedProperties } from "@/features/public/queries";
import MarketVision from "@/features/public/market-vision";
import Specialties from "@/features/public/specialty";
import Testimonials from "@/features/public/testimonials";
import ValueProposition from "@/features/public/value-proposition";
import { clientEnv } from "@/lib/env/client";
import { langPath, LANG_META, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { getSectionT } from "./localized";
import { OPERATION_LABEL, TYPE_LABEL } from "@/features/properties/constants";
import { alternatesFor } from "@/lib/i18n/seo";
import {
  BASE_KEYWORDS,
  mergeKeywords,
  OG_IMAGE,
  propertyKeywords,
  seoDescription,
  seoTitle,
  SITE_DESCRIPTION,
  SITE_FOUNDER,
  SITE_NAME,
  socialMetadata,
} from "@/lib/seo";

export async function homeMetadata(lang: Lang): Promise<Metadata> {
  const t = getT(lang);
  const [seo, properties] = await Promise.all([
    getSectionT(lang, "inicio", "seo"),
    listPublishedProperties(),
  ]);
  // Dentro de los largos recomendados aunque en el CMS quede un texto corto: 30-65 y 120-320 caracteres.
  const title = seoTitle(seo.content.title || SITE_NAME);
  const description = seoDescription(seo.content.description || SITE_DESCRIPTION);
  // Las keywords crecen solas con cada propiedad publicada: operacion, tipo y comuna reales del catalogo.
  const keywords = mergeKeywords(
    BASE_KEYWORDS,
    properties.flatMap((p) =>
      propertyKeywords({
        operation: t(OPERATION_LABEL[p.operation]),
        type: t(TYPE_LABEL[p.type]),
        commune: p.commune,
        region: p.region,
      }),
    ),
  ).slice(0, 80);
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: alternatesFor(lang, "/"),
    ...socialMetadata({
      title,
      description,
      url: langPath(lang, "/"),
      locale: LANG_META[lang].ogLocale,
    }),
  };
}

const DOTS = [
  "bg-brand-blue",
  "bg-brand-orange",
  "bg-brand-green",
  "bg-brand-pink",
  "bg-brand-blue",
  "bg-brand-orange",
  "bg-brand-green",
  "bg-brand-pink",
] as const;

const SERVICES: { icon: IconType; href?: string }[] = [
  { icon: LuTag },
  { icon: LuKey },
  { icon: LuClipboardCheck, href: "/#administracion" },
  { icon: LuTrendingUp, href: "/#inversiones" },
  { icon: LuHandshake },
  { icon: LuSparkles },
  { icon: LuPaintRoller },
  { icon: LuHammer },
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

/** El titulo se parte en "|" (o en la primera coma): la segunda parte va en otra linea, en cursiva y con trazo de color. */
function HeroTitle({ text }: { text: string }) {
  const bar = text.indexOf("|");
  const i = bar !== -1 ? bar : text.indexOf(", ");
  if (i === -1) return <>{text}</>;
  const head = bar !== -1 ? text.slice(0, i).trim() : text.slice(0, i + 1);
  const tail = bar !== -1 ? text.slice(i + 1).trim() : text.slice(i + 2);
  return (
    <>
      {head} {bar !== -1 ? <br /> : null}
      <em className="text-ink relative inline-block font-normal italic">
        {tail}
        {/* Trazo a mano alzada: fino en las puntas, mas grueso al centro, como en la pieza de marca. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 22"
          preserveAspectRatio="none"
          className="absolute -bottom-3 left-0 h-[0.32em] w-[88%] overflow-visible"
        >
          <defs>
            <linearGradient id="hero-swoosh" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="var(--color-brand-orange)" stopOpacity="0.55" />
              <stop offset="0.45" stopColor="var(--color-brand-orange)" />
              <stop offset="1" stopColor="var(--color-brand-orange)" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <path
            d="M2 19 C 70 9, 170 5, 318 3 C 175 9, 80 14, 2 19 Z"
            fill="url(#hero-swoosh)"
            stroke="url(#hero-swoosh)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </em>
    </>
  );
}

export default async function Home({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const path = (href: string) => langPath(lang, href);
  const [hero, propertiesSection, services, about, values, contact, properties] = await Promise.all(
    [
      getSectionT(lang, "inicio", "hero"),
      getSectionT(lang, "inicio", "properties"),
      getSectionT(lang, "inicio", "services"),
      getSectionT(lang, "inicio", "about"),
      getSectionT(lang, "inicio", "values"),
      getSectionT(lang, "inicio", "contact"),
      listPublishedProperties(),
    ],
  );
  const valueItems = (values.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const [bioLead, ...bioRest] = (about.content.body ?? "").split(/\n{2,}/).filter(Boolean);
  // Canales directos: WhatsApp con el telefono del CMS y correo con copia.
  const phoneDigits = (contact.content.phone ?? "").replace(/\D/g, "");
  const whatsapp =
    phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(t("Hola, les escribo desde la web de Propiedades con Sentido."))}`
      : null;
  const mailto = contact.content.email
    ? `mailto:${contact.content.email}?${new URLSearchParams({
        ...(contact.content.email_cc ? { cc: contact.content.email_cc } : {}),
        subject: t("Consulta desde la web"),
      })
        .toString()
        .replace(/\+/g, "%20")}`
    : null;

  const site = clientEnv.NEXT_PUBLIC_SITE_URL;

  return (
    <PublicShell home lang={lang}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "RealEstateAgent",
              "@id": `${site}/#organizacion`,
              name: SITE_NAME,
              alternateName: "Propiedades con Sentido Gestión Inmobiliaria",
              description: t(SITE_DESCRIPTION),
              slogan: t("Tu próxima decisión inmobiliaria merece sentido."),
              url: `${site}${path("/")}`,
              logo: `${site}/images/logo/logo-pcs.png`,
              image: `${site}${OG_IMAGE.url}`,
              foundingDate: "2012",
              founder: { "@type": "Person", name: SITE_FOUNDER },
              areaServed: { "@type": "Country", name: "Chile" },
              address: {
                "@type": "PostalAddress",
                addressCountry: "CL",
                addressRegion: "Región Metropolitana",
                ...(contact.content.address ? { streetAddress: contact.content.address } : {}),
              },
              knowsAbout: [
                t("Venta de propiedades"),
                t("Arriendo de propiedades"),
                t("Administración de arriendos"),
                t("Asesoría para inversionistas inmobiliarios"),
              ],
              ...(contact.visible && contact.content.email ? { email: contact.content.email } : {}),
              ...(contact.visible && contact.content.phone
                ? {
                    telephone: contact.content.phone,
                    contactPoint: {
                      "@type": "ContactPoint",
                      telephone: contact.content.phone,
                      contactType: "customer service",
                      areaServed: "CL",
                      availableLanguage: ["es", "en", "pt", "fr", "de"],
                    },
                  }
                : {}),
            },
            {
              "@type": "WebSite",
              "@id": `${site}/#sitio`,
              url: `${site}${path("/")}`,
              name: SITE_NAME,
              inLanguage: LANG_META[lang].htmlLang,
              publisher: { "@id": `${site}/#organizacion` },
            },
            ...(properties.length
              ? [
                  {
                    "@type": "ItemList",
                    name: t("Propiedades publicadas"),
                    numberOfItems: properties.length,
                    itemListElement: properties.slice(0, 30).map((p, i) => ({
                      "@type": "ListItem",
                      position: i + 1,
                      url: `${site}${path(`/propiedades/${p.slug}`)}`,
                      name: p.title,
                    })),
                  },
                ]
              : []),
          ],
        }}
      />
      <main className="flex flex-1 flex-col">
        {/* PORTADA */}
        {hero.visible ? (
          <section className="via-surface to-surface-2 relative isolate overflow-hidden bg-gradient-to-br from-white">
            {/* En movil la foto queda detras de un velo claro: basta una version mas liviana (560 px), que carga antes
                y adelanta el LCP. Desde lg se usa la original. */}
            <picture>
              <source
                media="(max-width: 1023px)"
                srcSet="/images/hero/hero-mobile.webp"
                width={560}
                height={614}
              />
              <img
                src="/images/hero/hero.webp"
                alt={t(
                  "Living luminoso de un departamento en Santiago con vista a la cordillera de los Andes",
                )}
                title={t("Propiedades con Sentido, corredora de propiedades en Chile")}
                width={730}
                height={800}
                fetchPriority="high"
                className="absolute inset-0 -z-20 h-full w-full object-cover object-[60%_center] lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[58%] lg:[mask-image:linear-gradient(to_right,transparent,transparent_6%,black_48%)] lg:object-left"
              />
            </picture>
            {/* En móvil la foto es el fondo de toda la portada: un velo claro arriba deja leer el título y
                se abre hacia abajo para que la imagen siga presente detrás de los botones. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-b from-white/92 via-white/78 to-white/45 lg:hidden"
            />
            <span
              aria-hidden="true"
              className="bg-brand-blue/10 absolute -top-32 -left-32 -z-10 size-96 rounded-full blur-3xl"
            />
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:py-16 lg:min-h-[680px] lg:grid-cols-[1.4fr_0.9fr] lg:items-center">
              <div className="flex flex-col gap-8">
                <div className="hero-rise flex max-w-xl flex-col gap-3">
                  <BrandLogo size="lg" tagline={t("Corredora boutique")} />
                  <p className="sr-only">{t("Corredora boutique")}</p>
                </div>
                <div className="flex max-w-2xl flex-col gap-6">
                  <div className="hero-rise" style={{ animationDelay: "0.1s" }}>
                    <h1 className="font-display text-ink text-[2.6rem] leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl lg:text-[3.8rem]">
                      <HeroTitle text={hero.content.title ?? ""} />
                    </h1>
                  </div>
                  {hero.content.subtitle ? (
                    <div className="hero-rise" style={{ animationDelay: "0.2s" }}>
                      <p className="text-ink/80 max-w-xl text-lg leading-relaxed text-pretty sm:whitespace-pre-line">
                        {hero.content.subtitle}
                      </p>
                    </div>
                  ) : null}
                  <div
                    className="hero-rise flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap"
                    style={{ animationDelay: "0.3s" }}
                  >
                    {hero.content.cta_label && hero.content.cta_href ? (
                      <Link
                        href={path(hero.content.cta_href)}
                        title={hero.content.cta_label}
                        className="bg-brand-blue-text shadow-soft group hover:bg-accent inline-flex min-h-13 w-full items-center justify-center gap-3 rounded-full px-5 py-2 text-center text-base font-medium text-white transition-all sm:w-auto sm:justify-start sm:pr-2 sm:pl-7 sm:text-left"
                      >
                        {hero.content.cta_label}
                        {/* En móvil el botón ocupa todo el ancho y el texto va centrado: la flecha aparece desde sm. */}
                        <span className="text-accent hidden size-9 shrink-0 items-center justify-center rounded-full bg-white transition-transform group-hover:translate-x-0.5 sm:flex">
                          <LuArrowRight aria-hidden="true" className="size-4" />
                        </span>
                      </Link>
                    ) : null}
                    {hero.content.secondary_label && hero.content.secondary_href ? (
                      <Link
                        href={path(hero.content.secondary_href)}
                        title={hero.content.secondary_label}
                        className="border-brand-blue/25 text-accent hover:border-brand-blue/45 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full border bg-white/80 px-7 text-base font-medium shadow-[0_6px_20px_-12px_oklch(0.27_0.08_248.5/0.35)] backdrop-blur transition-all hover:bg-white sm:w-auto"
                      >
                        {hero.content.secondary_label}
                        <LuArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
            <div className="hero-rise" style={{ animationDelay: "0.4s" }}>
              <OperationStrip />
            </div>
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
              <Reveal scale={0.8} y={10}>
                <LuQuote aria-hidden="true" className="text-brand-orange size-9" />
              </Reveal>
              {values.content.statement ? (
                <Reveal delay={0.1}>
                  <p className="font-display text-ink text-3xl leading-snug text-balance sm:text-[2.6rem]">
                    {values.content.statement}
                  </p>
                </Reveal>
              ) : null}
              {valueItems.length > 0 ? (
                <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                  {valueItems.map((v, i) => (
                    <RevealItem
                      key={v}
                      delay={0.25 + i * 0.08}
                      y={12}
                      className="text-ink flex items-center gap-2.5 text-xs font-semibold tracking-[0.3em] uppercase"
                    >
                      <span
                        aria-hidden="true"
                        className={`${DOTS[i % DOTS.length]} size-2 rotate-45 rounded-[2px]`}
                      />
                      {v}
                    </RevealItem>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* PROPIEDADES */}
        <section
          id="propiedades"
          aria-labelledby="propiedades-titulo"
          className="relative overflow-hidden bg-white"
        >
          <span
            aria-hidden="true"
            className="bg-brand-green/10 absolute top-20 -right-40 size-96 rounded-full blur-3xl"
          />
          <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20">
            {propertiesSection.visible ? (
              <Reveal className="flex flex-col gap-4">
                <Eyebrow>{propertiesSection.content.eyebrow}</Eyebrow>
                <h2
                  id="propiedades-titulo"
                  className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
                >
                  {propertiesSection.content.title}{" "}
                  {propertiesSection.content.highlight ? (
                    <em className="italic">{propertiesSection.content.highlight}</em>
                  ) : null}
                </h2>
                {propertiesSection.content.intro ? (
                  <p className="text-ink/75 max-w-2xl text-lg">{propertiesSection.content.intro}</p>
                ) : null}
              </Reveal>
            ) : null}
            <PropertyExplorer properties={properties} />
          </div>
        </section>

        {/* SERVICIOS */}
        {services.visible ? (
          <section
            id="servicios"
            aria-labelledby="servicios-titulo"
            className="bg-surface border-line border-t"
          >
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-12 px-4 py-20 lg:grid-cols-[0.85fr_1.15fr]">
              <Reveal
                className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start"
                x={-24}
                y={0}
              >
                <Eyebrow>{t("Servicios")}</Eyebrow>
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
                  href={path("/#contacto")}
                  title={t("Conversemos sobre tu propiedad")}
                  className="text-accent group inline-flex min-h-11 w-fit items-center gap-2 font-medium"
                >
                  <span className="underline-offset-4 group-hover:underline">
                    {t("Conversemos sobre tu caso")}
                  </span>
                  <LuArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Reveal>
              <ol className="flex flex-col gap-4">
                {SERVICES.map(({ icon: Icon, href }, i) => ({ Icon, href, i, n: i + 1 }))
                  .filter(({ n }) => services.content[`s${n}_title`]?.trim())
                  .map(({ Icon, href, i, n }, pos) => {
                    return (
                      <RevealItem
                        key={n}
                        delay={pos * 0.08}
                        className="group border-line shadow-card hover:shadow-soft relative flex gap-4 rounded-[1.75rem] border bg-white p-5 transition-[box-shadow,translate] duration-300 hover:-translate-y-0.5 sm:gap-5 sm:p-7"
                      >
                        <span
                          aria-hidden="true"
                          className="font-display text-ink/55 group-hover:text-brand-blue-text w-10 shrink-0 text-3xl leading-none transition-colors"
                        >
                          {String(pos + 1).padStart(2, "0")}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          <h3 className="text-ink flex items-center gap-3 pr-6 text-base font-semibold sm:text-lg">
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
                              href={path(href)}
                              title={t("{title}: ver en detalle", {
                                title: services.content[`s${n}_title`] ?? "",
                              })}
                              className="text-accent inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
                            >
                              {t("Ver en detalle")}
                              <LuArrowUpRight aria-hidden="true" className="size-4" />
                            </Link>
                          ) : null}
                        </div>
                        <span
                          aria-hidden="true"
                          className={`${DOTS[i]} absolute top-7 right-7 size-2.5 rotate-45 rounded-[2px]`}
                        />
                      </RevealItem>
                    );
                  })}
              </ol>
            </div>
          </section>
        ) : null}

        {/* SERVICIOS DESTACADOS */}
        <div className="bg-surface border-line border-b">
          <div className="mx-auto w-full max-w-6xl px-4 pb-20">
            <Specialties lang={lang} />
          </div>
        </div>

        {/* PROPUESTA DE VALOR */}
        <ValueProposition lang={lang} />

        {/* NOSOTROS */}
        {about.visible ? (
          <section
            id="nosotros"
            aria-labelledby="nosotros-titulo"
            className="bg-surface-2 border-line border-y"
          >
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-14 px-4 py-20 md:grid-cols-[0.95fr_1.05fr]">
              <Reveal className="relative mx-auto w-full max-w-sm" x={-28} y={0}>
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
                  alt={about.content.name ?? t("Directora de la corredora")}
                  title={about.content.name ?? t("Directora de la corredora")}
                  width={1086}
                  height={1448}
                  loading="lazy"
                  className="shadow-soft relative aspect-[4/5] w-full rounded-[2.25rem] object-cover object-top"
                />
              </Reveal>
              <div className="flex min-w-0 flex-col gap-6">
                <Reveal>
                  <Eyebrow>{t("Nosotros")}</Eyebrow>
                </Reveal>
                <Reveal delay={0.08}>
                  <h2
                    id="nosotros-titulo"
                    className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
                  >
                    {about.content.title}
                  </h2>
                </Reveal>
                {bioLead ? (
                  <Reveal delay={0.16}>
                    <p className="font-display text-ink border-brand-orange border-l-2 pl-5 text-2xl leading-snug italic">
                      {bioLead}
                    </p>
                  </Reveal>
                ) : null}
                {bioRest.map((t, i) => (
                  <Reveal key={i} delay={0.22 + i * 0.06}>
                    <p className="text-ink/80 text-lg leading-relaxed">{t}</p>
                  </Reveal>
                ))}
                <Reveal
                  className="border-line flex flex-wrap items-center gap-x-6 gap-y-4 border-t pt-5"
                  delay={0.3}
                >
                  <div>
                    <p className="font-display text-ink text-2xl italic">{about.content.name}</p>
                    <p className="text-brand-blue-text text-sm font-medium">
                      {about.content.role ? t(about.content.role) : null}
                    </p>
                  </div>
                  <Link
                    href={path("/#contacto")}
                    title={t("Conversemos sobre tu propiedad")}
                    className="bg-brand-blue-text hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-medium text-white shadow-sm transition-all sm:ml-auto"
                  >
                    {t("Conversemos")}
                    <LuArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </Reveal>
              </div>
            </div>
          </section>
        ) : null}

        {/* VISIÓN DE MERCADO */}
        <MarketVision lang={lang} />

        {/* NUESTRO EQUIPO */}
        <Suspense fallback={null}>
          <TeamSection lang={lang} />
        </Suspense>

        {/* TESTIMONIOS */}
        <Testimonials lang={lang} />

        {/* CONTACTO */}
        {contact.visible ? (
          <section
            id="contacto"
            aria-labelledby="contacto-titulo"
            className="to-accent-soft/70 relative overflow-hidden bg-gradient-to-b from-white"
          >
            <span
              aria-hidden="true"
              className="bg-brand-pink/10 absolute -bottom-40 -left-40 size-96 rounded-full blur-3xl"
            />
            <span
              aria-hidden="true"
              className="bg-brand-blue/10 absolute -top-32 right-0 size-96 rounded-full blur-3xl"
            />
            <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 gap-12 px-4 py-16 sm:py-20 lg:grid-cols-[0.85fr_1.15fr]">
              <div className="flex min-w-0 flex-col gap-6">
                <Reveal>
                  <Eyebrow>{t("Contacto")}</Eyebrow>
                </Reveal>
                <Reveal delay={0.08}>
                  <h2
                    id="contacto-titulo"
                    className="font-display text-ink text-3xl leading-tight font-medium sm:text-5xl"
                  >
                    {contact.content.title}
                  </h2>
                </Reveal>
                {contact.content.body ? (
                  <Reveal delay={0.14}>
                    <p className="text-ink/80 text-lg leading-relaxed">{contact.content.body}</p>
                  </Reveal>
                ) : null}

                <ul className="flex flex-col gap-3" aria-label={t("Canales directos")}>
                  {whatsapp ? (
                    <RevealItem delay={0.2} y={18}>
                      <a
                        href={whatsapp}
                        title={t("Escríbenos por WhatsApp")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group border-line shadow-card hover:shadow-soft flex items-center gap-4 rounded-[1.5rem] border bg-white p-4 transition-all hover:-translate-y-0.5"
                      >
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.13_150)]">
                          <FaWhatsapp aria-hidden="true" className="size-6" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-ink font-semibold">
                            {t("Escríbenos por WhatsApp")}
                          </span>
                          <span className="text-muted text-sm">{contact.content.phone}</span>
                        </span>
                        <LuArrowUpRight
                          aria-hidden="true"
                          className="text-muted group-hover:text-ink size-5 transition-transform group-hover:rotate-45"
                        />
                        <span className="sr-only">{t("(se abre en una pestaña nueva)")}</span>
                      </a>
                    </RevealItem>
                  ) : null}
                  {mailto ? (
                    <RevealItem delay={0.28} y={18}>
                      <a
                        href={mailto}
                        title={t("Escríbenos por correo")}
                        className="group border-line shadow-card hover:shadow-soft flex items-center gap-4 rounded-[1.5rem] border bg-white p-4 transition-all hover:-translate-y-0.5"
                      >
                        <span className="bg-accent-soft text-accent flex size-12 shrink-0 items-center justify-center rounded-2xl">
                          <LuMail aria-hidden="true" className="size-6" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-ink font-semibold">{t("Envíanos un correo")}</span>
                          <span className="text-muted truncate text-sm">
                            {contact.content.email}
                          </span>
                        </span>
                        <LuArrowUpRight
                          aria-hidden="true"
                          className="text-muted group-hover:text-ink size-5 transition-transform group-hover:rotate-45"
                        />
                      </a>
                    </RevealItem>
                  ) : null}
                  {contact.content.address ? (
                    <li className="text-ink flex items-center gap-3 px-2">
                      <LuMapPin aria-hidden="true" className="text-brand-blue-text size-4" />
                      {contact.content.address}
                    </li>
                  ) : null}
                </ul>

                {about.visible && about.content.name ? (
                  <Reveal className="flex items-center gap-4 pt-2" delay={0.34}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/corredora/marcela-espinoza.webp"
                      alt={about.content.name}
                      title={about.content.name}
                      width={56}
                      height={56}
                      loading="lazy"
                      className="ring-brand-orange/40 size-14 rounded-full object-cover object-top ring-2 ring-offset-2"
                    />
                    <div>
                      <p className="font-display text-ink text-lg italic">{about.content.name}</p>
                      <p className="text-muted text-sm">{t("Te responde personalmente")}</p>
                    </div>
                  </Reveal>
                ) : null}
              </div>

              <Reveal
                className="border-line shadow-soft relative min-w-0 overflow-hidden rounded-[1.5rem] border bg-white sm:rounded-[2rem]"
                x={28}
                y={0}
                delay={0.15}
              >
                <div
                  aria-hidden="true"
                  className="from-brand-blue via-brand-orange via-brand-green to-brand-pink h-1.5 bg-gradient-to-r"
                />
                <BrandMark className="pointer-events-none absolute -right-10 -bottom-10 size-48 opacity-[0.06]" />
                <div className="relative flex flex-col gap-6 p-5 sm:p-9">
                  <div className="flex flex-col gap-1">
                    <p className="font-display text-ink text-2xl sm:text-3xl">
                      {contact.content.form_title}
                    </p>
                    <p className="text-muted">{contact.content.form_text}</p>
                  </div>
                  <ContactForm />
                </div>
              </Reveal>
            </div>
          </section>
        ) : null}
      </main>
    </PublicShell>
  );
}
