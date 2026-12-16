import { Skeleton } from "@/shared/components/ui/skeleton";
import ContactDialog from "@/features/contact/contact-dialog";
import WhatsappDialog from "@/features/contact/whatsapp-dialog";
import VisitDialog from "@/features/visits/visit-dialog";
import {
  LAND_TYPES,
  OPERATION_LABEL,
  TYPE_LABEL,
  formatPrice,
  isRental,
  type Currency,
} from "@/features/properties/constants";
import { convertPrice } from "@/features/properties/conversion";
import { FEATURE_GROUPS, formatArea } from "@/features/properties/features";
import { FEATURE_FALLBACK_ICON, FEATURE_ICON, TYPE_ICON } from "@/features/public/explorer/icons";
import PropertyGallery from "@/features/public/gallery/property-gallery";
import { getIndicators } from "@/features/public/indicators";
import JsonLd from "@/features/public/json-ld";
import { Reveal } from "@/features/public/motion/reveal";
import { areaSummary } from "@/features/properties/areas";
import PropertyMap from "@/features/public/property-map";
import { getProperty, type PublicPropertyDetail } from "@/features/public/queries";
import ShareButton from "@/features/public/share-button";
import { clientEnv } from "@/lib/env/client";
import { alternatesFor } from "@/lib/i18n/seo";
import { langPath, LANG_META, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { getSectionT } from "./localized";
import {
  BASE_KEYWORDS,
  isoCurrency,
  mergeKeywords,
  pageTitle,
  propertyKeywords,
  seoDescription,
  SITE_NAME,
  socialMetadata,
} from "@/lib/seo";
import { publicImageUrl } from "@/lib/storage/keys";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import type { IconType } from "react-icons";
import {
  LuBath,
  LuBedDouble,
  LuCalendarDays,
  LuCar,
  LuCheck,
  LuChevronRight,
  LuCrown,
  LuUsers,
  LuExternalLink,
  LuFileText,
  LuHouse,
  LuListChecks,
  LuMapPin,
  LuMaximize,
  LuRuler,
  LuSun,
  LuTag,
  LuWarehouse,
  LuWashingMachine,
} from "react-icons/lu";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function load(slug: string) {
  if (!SLUG.test(slug) || slug.length > 120) return null;
  return getProperty(slug);
}

/** Metadatos de la ficha en un idioma (titulo, descripcion, canonica y hreflang). */
export async function propertyMetadata(lang: Lang, slug: string): Promise<Metadata> {
  const t = getT(lang);
  const p = await load(slug);
  if (!p) return { title: t("Propiedad no encontrada"), robots: { index: false, follow: true } };
  const type = t(TYPE_LABEL[p.type]);
  const operation = t(OPERATION_LABEL[p.operation]);
  const where = p.commune ? ` ${t("en")} ${p.commune}` : "";
  // Resumen buscable cuando no hay descripcion: "Casa en venta en Las Condes · 3 dormitorios · 2 baños".
  const facts = [
    `${type} ${t("en")} ${operation.toLowerCase()}${where}`,
    p.bedrooms ? `${p.bedrooms} ${t("dormitorios")}` : null,
    p.bathrooms ? `${p.bathrooms} ${t("baños")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const description = seoDescription(
    p.description ? `${facts}. ${p.description}` : facts,
    t(
      "Agenda una visita con {site}, corredora de propiedades boutique en Chile, con atención personalizada.",
      { site: SITE_NAME },
    ),
  );
  const title = pageTitle(p.title);
  const url = langPath(lang, `/propiedades/${p.slug}`);
  const images = p.cover
    ? [
        {
          url: publicImageUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, p.cover.prefix, "large"),
          alt: `${p.title}: ${type.toLowerCase()} ${t("en")} ${operation.toLowerCase()}${where}`,
        },
      ]
    : undefined;
  return {
    title: { absolute: title },
    description,
    keywords: mergeKeywords(
      propertyKeywords({ operation, type, commune: p.commune }),
      [p.title.toLowerCase()],
      BASE_KEYWORDS.slice(0, 6),
    ),
    alternates: alternatesFor(lang, `/propiedades/${p.slug}`),
    ...socialMetadata({
      title,
      description,
      url,
      images,
      type: "article",
      locale: LANG_META[lang].ogLocale,
    }),
  };
}

const longDate = (iso: string, locale: string) =>
  new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Santiago",
  });

const shortDate = (iso: string, locale: string) =>
  new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Santiago",
  });

function SectionCard({
  id,
  icon: Icon,
  title,
  action,
  children,
}: {
  id: string;
  icon: IconType;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Reveal>
      <section
        aria-labelledby={id}
        className="border-line shadow-card flex flex-col gap-5 rounded-[2rem] border bg-white p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id={id}
            className="font-display text-ink flex items-center gap-3 text-2xl font-medium"
          >
            <span className="bg-accent-soft text-accent flex size-11 items-center justify-center rounded-2xl">
              <Icon aria-hidden="true" className="icon-hover size-5" />
            </span>
            {title}
          </h2>
          {action}
        </div>
        {children}
      </section>
    </Reveal>
  );
}

/** Dato principal de la propiedad: icono, valor grande y etiqueta. */
function KeyFact({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: IconType;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <li
      title={hint}
      className="border-line shadow-card group/fact flex min-w-0 items-center gap-2.5 rounded-2xl border bg-white p-3 uppercase sm:gap-3 sm:p-3.5"
    >
      <span className="bg-brand-blue/10 text-brand-blue flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-12">
        <Icon aria-hidden="true" className="icon-hover size-5 sm:size-6" />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="font-display text-ink truncate text-lg font-medium sm:text-xl">
          {value}
        </span>
        <span className="text-muted text-[0.7rem] leading-tight font-medium tracking-wide break-words sm:text-[0.8rem]">
          {label}
        </span>
      </span>
    </li>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-sm">
      <dt className="text-muted shrink-0">{label}</dt>
      <dd className="text-ink text-right font-medium">{value}</dd>
    </div>
  );
}

function MiniIndicator({
  icon: Icon,
  label,
  value,
}: {
  icon: IconType;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-surface flex flex-col gap-0.5 rounded-2xl p-3">
      <dt className="text-muted flex items-center gap-1.5 text-[0.7rem]">
        <Icon aria-hidden="true" className="icon-hover text-brand-blue-text size-4 shrink-0" />
        {label}
      </dt>
      <dd className="text-ink text-sm font-semibold">{value}</dd>
    </div>
  );
}

function priceParts(price: number, currency: Currency, locale: string) {
  const n = price.toLocaleString(locale, { maximumFractionDigits: currency === "CLP" ? 0 : 2 });
  return { amount: currency === "CLP" ? `$ ${n}` : currency === "USD" ? `US$ ${n}` : n, currency };
}

async function Indicators({
  p,
  phone,
  lang,
}: {
  p: PublicPropertyDetail;
  phone: string;
  lang: Lang;
}) {
  const t = getT(lang);
  const locale = LANG_META[lang].numberLocale;
  // Solo hay dos canales de contacto: el formulario (llega a la bandeja del ejecutivo) y su telefono.
  // `phone` ya es el del ejecutivo de la propiedad (o, si no tiene, el general de la corredora).
  const rates = await getIndicators();
  const converted = rates ? convertPrice(p.price, p.currency, rates) : null;
  const main = priceParts(p.price, p.currency, locale);
  const phoneDigits = phone.replace(/\D/g, "");
  const canWhatsapp = phoneDigits.length >= 8;

  const facts: { icon: IconType; label: string; value: string }[] = [
    ...(p.bedrooms !== null
      ? [{ icon: LuBedDouble, label: t("Dormitorios"), value: String(p.bedrooms) }]
      : []),
    ...(p.bathrooms !== null
      ? [{ icon: LuBath, label: t("Baños"), value: String(p.bathrooms) }]
      : []),
    ...(p.parking_spots !== null
      ? [{ icon: LuCar, label: t("Estac."), value: String(p.parking_spots) }]
      : []),
    ...(p.storage_units !== null
      ? [{ icon: LuWarehouse, label: t("Bodegas"), value: String(p.storage_units) }]
      : []),
    { icon: LuCalendarDays, label: t("Creada el"), value: shortDate(p.created_at, locale) },
  ];

  return (
    <Reveal>
      <section
        aria-labelledby="indicadores"
        className="border-line shadow-soft overflow-hidden rounded-[2rem] border bg-white"
      >
        <div className="bg-brand-blue-text relative px-5 py-5 text-white sm:px-6">
          <span
            aria-hidden="true"
            className="bg-brand-blue/30 absolute -top-12 -right-10 size-36 rounded-full blur-2xl"
          />
          {p.exclusive ? (
            <p className="bg-pcs-orange relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wider text-white uppercase shadow-md">
              <LuCrown aria-hidden="true" className="size-3.5" />
              {t("Con exclusividad")}
            </p>
          ) : null}
          {p.cowork ? (
            <p className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-3 py-1 text-xs font-bold tracking-wider text-white uppercase shadow-md">
              <LuUsers aria-hidden="true" className="size-3.5" />
              {t("Cowork")}
            </p>
          ) : null}
          <p className="relative mt-3 text-sm text-white/90">
            {isRental(p.operation) ? t("Precio de arriendo") : t("Precio de venta")}
          </p>
          <p className="relative mt-1 flex flex-wrap items-baseline gap-x-2.5">
            <span className="font-display text-4xl leading-none font-medium tabular-nums">
              {main.amount}
            </span>
            <span className="rounded-lg bg-black/15 px-2 py-0.5 text-xs font-bold tracking-wider">
              {main.currency}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-5 p-4 sm:p-6">
          {/* Montos en una sola lista: una línea por concepto, etiqueta a la izquierda y monto a la derecha. */}
          {p.common_expenses !== null || (converted && rates) ? (
            <dl className="bg-surface divide-line flex flex-col divide-y rounded-2xl px-3.5">
              {p.common_expenses !== null ? (
                <div className="flex items-baseline justify-between gap-2 py-2.5">
                  <dt className="text-muted shrink-0 text-xs">{t("Gastos comunes")}</dt>
                  <dd className="text-ink min-w-0 text-right text-[0.8125rem] font-semibold whitespace-nowrap tabular-nums sm:text-sm">
                    {formatPrice(p.common_expenses, p.common_expenses_currency, locale)}
                    <span className="text-muted font-normal"> {t("/ mes")}</span>
                  </dd>
                </div>
              ) : null}
              {converted && rates ? (
                <>
                  <div className="flex items-baseline justify-between gap-2 py-2.5">
                    <dt className="text-muted shrink-0 text-xs">{t("En pesos")}</dt>
                    <dd className="text-ink min-w-0 text-right text-[0.8125rem] font-semibold whitespace-nowrap tabular-nums sm:text-sm">
                      {p.currency === "CLP" ? "" : "≈ "}
                      {formatPrice(converted.clp, "CLP", locale)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 py-2.5">
                    <dt className="text-muted shrink-0 text-xs">{t("En UF")}</dt>
                    <dd className="text-ink min-w-0 text-right text-[0.8125rem] font-semibold whitespace-nowrap tabular-nums sm:text-sm">
                      {p.currency === "UF" ? "" : "≈ "}
                      {formatPrice(converted.uf, "UF", locale)}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          ) : null}
          {converted && rates ? (
            <div className="-mt-2 flex flex-col gap-3">
              <p className="text-muted text-xs leading-relaxed">
                {t(
                  "Conversión referencial con la UF del {date} ({value}). Fuente: mindicador.cl, datos del Banco Central.",
                  {
                    date: longDate(rates.ufDate, locale),
                    value: formatPrice(rates.uf, "CLP", locale),
                  },
                )}
              </p>
            </div>
          ) : (
            <p className="text-muted text-xs leading-relaxed">
              {t(
                "La conversión a pesos y UF no está disponible en este momento. El precio publicado es el que figura arriba.",
              )}
            </p>
          )}

          <dl className="grid grid-cols-2 gap-3">
            {facts.map((f) => (
              <MiniIndicator key={f.label} {...f} />
            ))}
          </dl>

          <div className="grid gap-2.5">
            {canWhatsapp ? <WhatsappDialog propertyId={p.id} broker={p.broker} /> : null}
            <ContactDialog propertyId={p.id} broker={p.broker} />
            <VisitDialog propertyId={p.id} />
          </div>
        </div>
      </section>
    </Reveal>
  );
}

function Characteristics({
  p,
  headingId,
  lang,
}: {
  p: PublicPropertyDetail;
  headingId: string;
  lang: Lang;
}) {
  const t = getT(lang);
  const rows: [string, string | null][] = [
    [t("Comuna"), p.commune],
    [t("Operación"), t(OPERATION_LABEL[p.operation])],
    [t("Exclusividad"), p.exclusive ? t("Con exclusividad") : null],
    [t("Cowork"), p.cowork ? t("Apto para cowork") : null],
    ...p.details.map(([label, value]) => [t(label), t(value)] as [string, string]),
  ];
  if (rows.every(([, v]) => !v)) return null;
  return (
    <Reveal>
      <section
        aria-labelledby={headingId}
        className="border-line shadow-card rounded-[2rem] border bg-white p-6"
      >
        <h2
          id={headingId}
          className="text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase"
        >
          {t("Características")}
        </h2>
        <dl className="divide-line mt-2 divide-y">
          {rows.map(([label, value]) => (
            <Row key={label} label={label} value={value} />
          ))}
        </dl>
      </section>
    </Reveal>
  );
}

/** Ficha de una propiedad publicada, en el idioma pedido. */
export default async function PropertyDetail({ lang, slug }: { lang: Lang; slug: string }) {
  const t = getT(lang);
  const locale = LANG_META[lang].numberLocale;
  const path = (href: string) => langPath(lang, href);
  const p = await load(slug);
  if (!p) notFound();
  const base = clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL;
  // WhatsApp y llamada van al ejecutivo que publico la propiedad; si su perfil no tiene telefono, al general.
  const contact = await getSectionT(lang, "inicio", "contact");
  const brokerPhone = p.broker_phone ?? contact.content.phone ?? "";
  const TypeIcon = TYPE_ICON[p.type];
  const features = FEATURE_GROUPS.map((g) => ({
    label: g.label,
    items: g.items.filter(([k]) => p.features.includes(k)),
  })).filter((g) => g.items.length > 0);
  const paragraphs = p.description.split(/\n{2,}/).filter((para) => para.trim());
  const place = [p.commune, p.region].filter(Boolean).join(", ");
  const hasMap = p.latitude !== null && p.longitude !== null;
  const mapLink = hasMap
    ? `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`
    : null;
  const pin = priceParts(p.price, p.currency, locale);
  const landOnly = LAND_TYPES.has(p.type);

  const areas = areaSummary(p.type, p.useful_area_m2, p.terrace_m2);
  const keyFacts: { icon: IconType; label: string; value: string; hint?: string }[] = [
    ...(p.bedrooms !== null
      ? [{ icon: LuBedDouble, label: t("Dorm."), value: String(p.bedrooms) }]
      : []),
    ...(p.bathrooms !== null
      ? [{ icon: LuBath, label: t("Baños"), value: String(p.bathrooms) }]
      : []),
    ...(p.features.includes("logia")
      ? [{ icon: LuWashingMachine, label: t("Logia"), value: t("Sí") }]
      : []),
    ...(p.parking_spots !== null
      ? [{ icon: LuCar, label: t("Estac."), value: String(p.parking_spots) }]
      : []),
    ...(p.built_area_m2 !== null
      ? [
          {
            icon: LuHouse,
            label: t("Construida"),
            value: formatArea(p.built_area_m2, p.area_units.built),
          },
        ]
      : []),
    ...(areas.useful !== null && p.type === "departamento"
      ? [{ icon: LuRuler, label: t("Útil"), value: formatArea(areas.useful, "m2") }]
      : []),
    // Con metros se indican; si solo se marco la amenidad, "Sí" (como la logia).
    ...(areas.terrace !== null || p.features.includes("terraza")
      ? [
          {
            icon: LuSun,
            label: t("Terraza"),
            value: areas.terrace !== null ? formatArea(areas.terrace, "m2") : t("Sí"),
          },
        ]
      : []),
    ...(areas.total !== null
      ? [
          {
            icon: LuMaximize,
            label: t("Total útil"),
            value: formatArea(areas.total, "m2"),
            hint: t("Superficie útil + terraza"),
          },
        ]
      : []),
    ...(p.land_area_m2 !== null
      ? [
          {
            icon: LuMaximize,
            label: landOnly ? t("Superficie") : t("Terreno"),
            value: formatArea(p.land_area_m2, p.area_units.land),
          },
        ]
      : []),
    ...(p.storage_units !== null
      ? [{ icon: LuWarehouse, label: t("Bodegas"), value: String(p.storage_units) }]
      : p.features.includes("bodega")
        ? [{ icon: LuWarehouse, label: t("Bodega"), value: t("Sí") }]
        : []),
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          inLanguage: LANG_META[lang].htmlLang,
          name: p.title,
          description: p.description || undefined,
          url: `${clientEnv.NEXT_PUBLIC_SITE_URL}${path(`/propiedades/${p.slug}`)}`,
          datePosted: p.published_at ?? undefined,
          image: p.images.slice(0, 5).map((i) => publicImageUrl(base, i.prefix, "large")),
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: isoCurrency(p.currency),
            businessFunction: isRental(p.operation)
              ? "http://purl.org/goodrelations/v1#LeaseOut"
              : "http://purl.org/goodrelations/v1#Sell",
            availability: "https://schema.org/InStock",
            seller: { "@type": "RealEstateAgent", name: "Propiedades con Sentido" },
          },
          ...(p.commune
            ? {
                contentLocation: {
                  "@type": "Place",
                  name: p.commune,
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: p.commune,
                    addressCountry: "CL",
                  },
                },
              }
            : {}),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: t("Inicio"),
              item: `${clientEnv.NEXT_PUBLIC_SITE_URL}${path("/")}`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: t("Propiedades"),
              item: `${clientEnv.NEXT_PUBLIC_SITE_URL}${path("/#propiedades")}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: p.title,
              item: `${clientEnv.NEXT_PUBLIC_SITE_URL}${path(`/propiedades/${p.slug}`)}`,
            },
          ],
        }}
      />

      {/* Ruta compacta: iconos de navegación y, a la derecha, compartir (siempre a mano). */}
      <div className="flex items-center justify-between gap-3">
        <nav aria-label={t("Ruta de navegación")} className="min-w-0">
          <ol className="border-line shadow-card inline-flex max-w-full items-center gap-0.5 rounded-full border bg-white p-1 text-sm">
            <li>
              <Link
                href={path("/")}
                title={t("Inicio")}
                className="text-ink hover:bg-surface inline-flex size-9 items-center justify-center rounded-full transition-colors"
              >
                <LuHouse aria-hidden="true" className="icon-hover size-4" />
                <span className="sr-only">{t("Inicio")}</span>
              </Link>
            </li>
            <LuChevronRight aria-hidden="true" className="text-muted size-3.5 shrink-0" />
            <li>
              <Link
                href={path("/#propiedades")}
                title={t("Propiedades")}
                className="text-ink hover:bg-surface inline-flex size-9 items-center justify-center rounded-full transition-colors"
              >
                <TypeIcon aria-hidden="true" className="icon-hover size-4" />
                <span className="sr-only">{t("Propiedades")}</span>
              </Link>
            </li>
            <LuChevronRight aria-hidden="true" className="text-muted size-3.5 shrink-0" />
            <li className="min-w-0">
              <span
                aria-current="page"
                className="bg-brand-blue-text block min-h-9 max-w-[10rem] truncate rounded-full px-3.5 text-xs leading-9 font-medium text-white sm:max-w-xs sm:text-sm"
              >
                {t(TYPE_LABEL[p.type])}
                {p.commune ? ` ${t("en")} ${p.commune}` : ""}
              </span>
            </li>
          </ol>
        </nav>
        <ShareButton />
      </div>

      <header className="flex w-full min-w-0 flex-col gap-2">
        <p className="text-brand-blue-text flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase">
          <span className="bg-brand-blue-text inline-flex items-center gap-1.5 rounded-full px-3 py-1 tracking-normal text-white normal-case">
            <LuTag aria-hidden="true" className="size-3.5" />
            {t(OPERATION_LABEL[p.operation])}
          </span>
          {p.exclusive ? (
            <span className="bg-pcs-orange inline-flex items-center gap-1.5 rounded-full px-3 py-1 tracking-normal text-white normal-case shadow-sm">
              <LuCrown aria-hidden="true" className="size-3.5" />
              {t("Con exclusividad")}
            </span>
          ) : null}
          {p.cowork ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-3 py-1 tracking-normal text-white normal-case shadow-sm">
              <LuUsers aria-hidden="true" className="size-3.5" />
              {t("Cowork")}
            </span>
          ) : null}
          {t(TYPE_LABEL[p.type])}
        </p>
        <h1 className="font-display text-ink w-full text-3xl leading-tight font-medium break-words sm:text-4xl lg:text-5xl">
          {p.title}
        </h1>
        {place ? (
          <p className="text-muted flex w-full items-start gap-2 text-base sm:text-lg">
            <LuMapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span className="min-w-0 break-words">{place}</span>
          </p>
        ) : null}
        {p.published_at ? (
          <p className="text-muted text-xs">
            {t("Publicado")}: {shortDate(p.published_at, locale)}
          </p>
        ) : null}
      </header>

      {/* En móvil: fotos, luego el panel de precio y contacto (lo primero que busca el cliente) y después la ficha.
          En escritorio el panel va en la columna derecha, a lo alto de las dos filas. */}
      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          {p.images.length > 0 ? (
            <PropertyGallery images={p.images} title={p.title} />
          ) : (
            <div className="from-surface-2 to-accent-soft text-muted flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-[2rem] bg-gradient-to-br">
              <TypeIcon aria-hidden="true" className="size-10 opacity-50" />
              {t("Fotos pronto")}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Suspense fallback={<Skeleton className="h-80 rounded-[2rem]" />}>
            <Indicators p={p} phone={brokerPhone} lang={lang} />
          </Suspense>
          <div className="hidden lg:block">
            <Characteristics p={p} headingId="caracteristicas-ficha" lang={lang} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-2">
          {keyFacts.length ? (
            <Reveal>
              <ul
                aria-label={t("Datos principales")}
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
              >
                {keyFacts.map((f) => (
                  <KeyFact key={f.label} {...f} />
                ))}
              </ul>
            </Reveal>
          ) : null}

          {paragraphs.length ? (
            <SectionCard
              id="descripcion"
              icon={LuFileText}
              title={t("Descripción de la propiedad")}
            >
              <div className="text-ink/85 flex max-w-prose flex-col gap-4 leading-relaxed">
                {paragraphs.map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </SectionCard>
          ) : null}

          {features.length || p.attributes.length ? (
            <SectionCard
              id="amenidades"
              icon={LuListChecks}
              title={t("Amenidades y características")}
            >
              {features.map((g) => (
                <div key={g.label} className="flex flex-col gap-2.5">
                  <h3 className="text-muted text-xs font-semibold tracking-[0.2em] uppercase">
                    {t(g.label)}
                  </h3>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {g.items.map(([k, label]) => {
                      const Icon = FEATURE_ICON[k] ?? FEATURE_FALLBACK_ICON;
                      return (
                        <li
                          key={k}
                          className="bg-surface text-ink flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm"
                        >
                          <span className="bg-brand-blue-text flex size-6 shrink-0 items-center justify-center rounded-full text-white">
                            <LuCheck aria-hidden="true" className="size-3.5" />
                          </span>
                          <span className="flex-1">{t(label)}</span>
                          <Icon aria-hidden="true" className="text-brand-blue-text size-4" />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {p.attributes.length ? (
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-muted text-xs font-semibold tracking-[0.2em] uppercase">
                    {t("Más datos")}
                  </h3>
                  <dl className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {p.attributes.map((a, i) => (
                      <div key={i} className="border-line rounded-2xl border bg-white px-3.5 py-3">
                        <dt className="text-muted text-xs">{a.label}</dt>
                        <dd className="text-ink mt-0.5 text-sm font-medium">{a.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </SectionCard>
          ) : null}

          {hasMap ? (
            <SectionCard
              id="ubicacion"
              icon={LuMapPin}
              title={t("Ubicación en el mapa")}
              action={
                mapLink ? (
                  <a
                    href={mapLink}
                    title={t("Ver ubicación en el mapa")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-brand-blue-text hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white shadow-md transition-[filter]"
                  >
                    <LuExternalLink aria-hidden="true" className="icon-hover size-4" />
                    {t("Abrir en Google Maps")}
                  </a>
                ) : null
              }
            >
              <p className="text-muted text-sm">{place}</p>
              {hasMap && p.latitude !== null && p.longitude !== null ? (
                <>
                  <PropertyMap
                    lat={p.latitude}
                    lng={p.longitude}
                    card={{
                      title: p.title,
                      place,
                      operation: t(OPERATION_LABEL[p.operation]),
                      amount: pin.amount,
                      currency: pin.currency,
                      image: p.cover ? publicImageUrl(base, p.cover.prefix, "thumb") : null,
                    }}
                  />
                </>
              ) : null}
            </SectionCard>
          ) : null}

          <div className="lg:hidden">
            <Characteristics p={p} headingId="caracteristicas-ficha-movil" lang={lang} />
          </div>

          {p.broker ? (
            <p className="text-muted text-sm">
              {t("Ejecutivo a cargo")}: {p.broker}
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
