import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuBath,
  LuBedDouble,
  LuCalendarDays,
  LuCar,
  LuCheck,
  LuChevronRight,
  LuExternalLink,
  LuFileText,
  LuHouse,
  LuListChecks,
  LuMail,
  LuMapPin,
  LuMaximize,
  LuPhone,
  LuTag,
  LuWarehouse,
  LuWashingMachine,
} from "react-icons/lu";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ContactForm from "@/features/contact/contact-form";
import { convertPrice } from "@/features/properties/conversion";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  formatPrice,
  type Currency,
} from "@/features/properties/constants";
import { FEATURE_GROUPS, formatArea } from "@/features/properties/features";
import { FEATURE_ICON, TYPE_ICON } from "@/features/public/explorer/icons";
import PropertyGallery from "@/features/public/gallery/property-gallery";
import { getIndicators } from "@/features/public/indicators";
import JsonLd from "@/features/public/json-ld";
import { Reveal } from "@/features/public/motion/reveal";
import PropertyMap from "@/features/public/property-map";
import { getProperty, getSection, type PublicPropertyDetail } from "@/features/public/queries";
import ShareButton from "@/features/public/share-button";
import { clientEnv } from "@/lib/env/client";
import { publicImageUrl } from "@/lib/storage/keys";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LAND_TYPES = new Set(["terreno", "parcela", "campo"]);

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

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Santiago",
  });

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CL", {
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
function KeyFact({ icon: Icon, label, value }: { icon: IconType; label: string; value: string }) {
  return (
    <li className="border-line shadow-card group/fact flex items-center gap-3.5 rounded-2xl border bg-white p-3.5">
      <span className="bg-accent-soft text-accent flex size-12 shrink-0 items-center justify-center rounded-xl">
        <Icon aria-hidden="true" className="icon-hover size-6" />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="font-display text-ink text-xl font-medium">{value}</span>
        <span className="text-muted text-xs">{label}</span>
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

function priceParts(price: number, currency: Currency) {
  const n = price.toLocaleString("es-CL", { maximumFractionDigits: currency === "CLP" ? 0 : 2 });
  return { amount: currency === "CLP" ? `$ ${n}` : currency === "USD" ? `US$ ${n}` : n, currency };
}

async function Indicators({
  p,
  phone,
  email,
}: {
  p: PublicPropertyDetail;
  phone: string;
  email: string;
}) {
  // `phone` ya es el del corredor de la propiedad (o, si no tiene, el general de la corredora).
  const rates = await getIndicators();
  const converted = rates ? convertPrice(p.price, p.currency, rates) : null;
  const main = priceParts(p.price, p.currency);
  const phoneDigits = phone.replace(/\D/g, "");
  const whatsapp =
    phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hola, quiero información de "${p.title}".`)}`
      : null;

  const facts: { icon: IconType; label: string; value: string }[] = [
    ...(p.bedrooms !== null
      ? [{ icon: LuBedDouble, label: "Dormitorios", value: String(p.bedrooms) }]
      : []),
    ...(p.bathrooms !== null ? [{ icon: LuBath, label: "Baños", value: String(p.bathrooms) }] : []),
    ...(p.parking_spots !== null
      ? [{ icon: LuCar, label: "Estacionamientos", value: String(p.parking_spots) }]
      : []),
    ...(p.storage_units !== null
      ? [{ icon: LuWarehouse, label: "Bodegas", value: String(p.storage_units) }]
      : []),
    { icon: LuCalendarDays, label: "Creada el", value: shortDate(p.created_at) },
  ];

  return (
    <Reveal>
      <section
        aria-labelledby="indicadores"
        className="border-line shadow-soft overflow-hidden rounded-[2rem] border bg-white"
      >
        <div className="bg-accent relative px-6 py-5 text-white">
          <span
            aria-hidden="true"
            className="bg-brand-blue/30 absolute -top-12 -right-10 size-36 rounded-full blur-2xl"
          />
          <h2
            id="indicadores"
            className="relative text-xs font-semibold tracking-[0.25em] text-white/85 uppercase"
          >
            Indicadores
          </h2>
          <p className="relative mt-3 text-sm text-white/80">
            Precio de {p.operation === "arriendo" ? "arriendo" : "venta"}
          </p>
          <p className="relative mt-1 flex flex-wrap items-baseline gap-x-2.5">
            <span className="font-display text-4xl leading-none font-medium tabular-nums">
              {main.amount}
            </span>
            <span className="rounded-lg bg-white/20 px-2 py-0.5 text-xs font-bold tracking-wider">
              {main.currency}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-5 p-6">
          {converted && rates ? (
            <div className="flex flex-col gap-3">
              <dl className="grid grid-cols-2 gap-3">
                <div className="bg-surface rounded-2xl p-3.5">
                  <dt className="text-muted text-xs">En pesos (CLP)</dt>
                  <dd className="text-ink mt-0.5 font-semibold tabular-nums">
                    {p.currency === "CLP" ? "" : "≈ "}
                    {formatPrice(converted.clp, "CLP")}
                  </dd>
                </div>
                <div className="bg-surface rounded-2xl p-3.5">
                  <dt className="text-muted text-xs">En UF</dt>
                  <dd className="text-ink mt-0.5 font-semibold tabular-nums">
                    {p.currency === "UF" ? "" : "≈ "}
                    {formatPrice(converted.uf, "UF")}
                  </dd>
                </div>
              </dl>
              <p className="text-muted text-xs leading-relaxed">
                Conversión referencial con la UF del {longDate(rates.ufDate)} (
                {formatPrice(rates.uf, "CLP")}). Fuente: mindicador.cl, datos del Banco Central.
              </p>
            </div>
          ) : (
            <p className="text-muted text-xs leading-relaxed">
              La conversión a pesos y UF no está disponible en este momento. El precio publicado es
              el que figura arriba.
            </p>
          )}

          <dl className="grid grid-cols-2 gap-3">
            {facts.map((f) => (
              <MiniIndicator key={f.label} {...f} />
            ))}
          </dl>

          {whatsapp || phoneDigits || email ? (
            <div className="grid gap-2.5">
              {whatsapp ? (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 text-sm font-semibold text-white shadow-md transition-[filter] hover:brightness-110"
                  style={{ backgroundColor: "oklch(0.52 0.14 150)" }}
                >
                  <FaWhatsapp aria-hidden="true" className="icon-hover size-5" />
                  Consultar por WhatsApp
                </a>
              ) : null}
              {phoneDigits ? (
                <a
                  href={`tel:+${phoneDigits}`}
                  className="border-line text-ink hover:border-brand-blue/40 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border bg-white px-5 text-sm font-semibold transition-colors"
                >
                  <LuPhone aria-hidden="true" className="icon-hover size-4" />
                  Llamar
                </a>
              ) : null}
              {email ? (
                <a
                  href={`mailto:${email}?subject=${encodeURIComponent(`Consulta por ${p.title}`)}`}
                  className="border-line text-ink hover:border-brand-blue/40 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border bg-white px-5 text-sm font-semibold transition-colors"
                >
                  <LuMail aria-hidden="true" className="icon-hover size-4" />
                  Enviar correo
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    </Reveal>
  );
}

function Characteristics({ p }: { p: PublicPropertyDetail }) {
  const rows: [string, string | null][] = [
    ["Dirección", p.address],
    ["Rol", p.cadastral_roll],
    ["Superficie construida", p.built_area_m2 !== null ? formatArea(p.built_area_m2) : null],
    ["Superficie de terreno", p.land_area_m2 !== null ? formatArea(p.land_area_m2) : null],
    ["Orientación", p.orientation],
    ["Año de construcción", p.year_built !== null ? String(p.year_built) : null],
    ["Número de pisos", p.floors !== null ? String(p.floors) : null],
  ];
  if (rows.every(([, v]) => !v)) return null;
  return (
    <Reveal>
      <section
        aria-labelledby="caracteristicas-ficha"
        className="border-line shadow-card rounded-[2rem] border bg-white p-6"
      >
        <h2
          id="caracteristicas-ficha"
          className="text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase"
        >
          Características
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

async function Detail({ params }: { params: PageProps<"/propiedades/[slug]">["params"] }) {
  const p = await load(params);
  if (!p) notFound();
  const base = clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL;
  // WhatsApp y llamada van al corredor que publico la propiedad; si su perfil no tiene telefono, al general.
  const contact = await getSection("inicio", "contact");
  const brokerPhone = p.broker_phone ?? contact.content.phone ?? "";
  const TypeIcon = TYPE_ICON[p.type];
  const features = FEATURE_GROUPS.map((g) => ({
    label: g.label,
    items: g.items.filter(([k]) => p.features.includes(k)),
  })).filter((g) => g.items.length > 0);
  const paragraphs = p.description.split(/\n{2,}/).filter((t) => t.trim());
  const place = [p.commune, p.region].filter(Boolean).join(", ");
  const hasMap = p.latitude !== null && p.longitude !== null;
  const mapLink = hasMap
    ? `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`
    : p.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address}, ${place}`)}`
      : null;
  const pin = priceParts(p.price, p.currency);
  const landOnly = LAND_TYPES.has(p.type);

  const keyFacts: { icon: IconType; label: string; value: string }[] = [
    ...(p.bedrooms !== null
      ? [{ icon: LuBedDouble, label: "Dormitorios", value: String(p.bedrooms) }]
      : []),
    ...(p.bathrooms !== null ? [{ icon: LuBath, label: "Baños", value: String(p.bathrooms) }] : []),
    ...(p.features.includes("logia")
      ? [{ icon: LuWashingMachine, label: "Logia", value: "Sí" }]
      : []),
    ...(p.parking_spots !== null
      ? [{ icon: LuCar, label: "Estacionamientos", value: String(p.parking_spots) }]
      : []),
    ...(p.built_area_m2 !== null
      ? [{ icon: LuHouse, label: "Superficie construida", value: formatArea(p.built_area_m2) }]
      : []),
    ...(p.land_area_m2 !== null
      ? [
          {
            icon: LuMaximize,
            label: landOnly ? "Superficie" : "Superficie de terreno",
            value: formatArea(p.land_area_m2),
          },
        ]
      : []),
    ...(p.storage_units !== null
      ? [{ icon: LuWarehouse, label: "Bodegas", value: String(p.storage_units) }]
      : p.features.includes("bodega")
        ? [{ icon: LuWarehouse, label: "Bodega", value: "Sí" }]
        : []),
  ];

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

      <nav aria-label="Ruta de navegación">
        <ol className="border-line shadow-card inline-flex max-w-full items-center gap-1 rounded-full border bg-white p-1.5 text-sm">
          <li>
            <Link
              href="/"
              className="text-ink hover:bg-surface inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 transition-colors"
            >
              <LuHouse aria-hidden="true" className="icon-hover size-4" />
              Inicio
            </Link>
          </li>
          <LuChevronRight aria-hidden="true" className="text-muted size-4 shrink-0" />
          <li>
            <Link
              href="/#propiedades"
              className="text-ink hover:bg-surface inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 transition-colors"
            >
              <TypeIcon aria-hidden="true" className="icon-hover size-4" />
              Propiedades
            </Link>
          </li>
          <LuChevronRight aria-hidden="true" className="text-muted size-4 shrink-0" />
          <li className="min-w-0">
            <span
              aria-current="page"
              className="bg-accent inline-flex min-h-9 max-w-[11rem] items-center truncate rounded-full px-4 font-medium text-white sm:max-w-xs"
            >
              {TYPE_LABEL[p.type]}
              {p.commune ? ` en ${p.commune}` : ""}
            </span>
          </li>
        </ol>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-brand-blue-text flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase">
            <span className="bg-accent inline-flex items-center gap-1.5 rounded-full px-3 py-1 tracking-normal text-white normal-case">
              <LuTag aria-hidden="true" className="size-3.5" />
              {OPERATION_LABEL[p.operation]}
            </span>
            {TYPE_LABEL[p.type]}
          </p>
          <h1 className="font-display text-ink max-w-3xl text-4xl leading-tight font-medium text-balance sm:text-5xl">
            {p.title}
          </h1>
          {place || p.address ? (
            <p className="text-muted flex items-center gap-2 text-lg">
              <LuMapPin aria-hidden="true" className="size-5 shrink-0" />
              {[p.address, place].filter(Boolean).join(", ")}
            </p>
          ) : null}
          {p.published_at ? (
            <p className="text-muted text-xs">Publicado: {shortDate(p.published_at)}</p>
          ) : null}
        </div>
        <ShareButton />
      </header>

      {/* En móvil el precio va antes de todo: el panel de indicadores queda al final de la ficha. */}
      <p className="bg-accent shadow-soft -mt-2 flex w-fit items-baseline gap-2 rounded-2xl px-5 py-2.5 text-white lg:hidden">
        <span className="font-display text-2xl font-medium tabular-nums">{pin.amount}</span>
        <span className="rounded-lg bg-white/20 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wider">
          {pin.currency}
        </span>
      </p>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {p.images.length > 0 ? (
            <PropertyGallery images={p.images} title={p.title} />
          ) : (
            <div className="from-surface-2 to-accent-soft text-muted flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-[2rem] bg-gradient-to-br">
              <TypeIcon aria-hidden="true" className="size-10 opacity-50" />
              Fotos pronto
            </div>
          )}

          {keyFacts.length ? (
            <Reveal>
              <ul
                aria-label="Datos principales"
                className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
              >
                {keyFacts.map((f) => (
                  <KeyFact key={f.label} {...f} />
                ))}
              </ul>
            </Reveal>
          ) : null}

          {paragraphs.length ? (
            <SectionCard id="descripcion" icon={LuFileText} title="Descripción de la propiedad">
              <div className="text-ink/85 flex max-w-prose flex-col gap-4 leading-relaxed">
                {paragraphs.map((t, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {t}
                  </p>
                ))}
              </div>
            </SectionCard>
          ) : null}

          {features.length || p.attributes.length ? (
            <SectionCard id="amenidades" icon={LuListChecks} title="Amenidades y características">
              {features.map((g) => (
                <div key={g.label} className="flex flex-col gap-2.5">
                  <h3 className="text-muted text-xs font-semibold tracking-[0.2em] uppercase">
                    {g.label}
                  </h3>
                  <ul className="grid gap-2.5 sm:grid-cols-2">
                    {g.items.map(([k, label]) => {
                      const Icon = FEATURE_ICON[k];
                      return (
                        <li
                          key={k}
                          className="bg-surface text-ink flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm"
                        >
                          <span className="bg-accent flex size-6 shrink-0 items-center justify-center rounded-full text-white">
                            <LuCheck aria-hidden="true" className="size-3.5" />
                          </span>
                          <span className="flex-1">{label}</span>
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
                    Más datos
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

          {hasMap || p.address ? (
            <SectionCard
              id="ubicacion"
              icon={LuMapPin}
              title="Ubicación en el mapa"
              action={
                mapLink ? (
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white shadow-md transition-[filter] hover:brightness-125"
                  >
                    <LuExternalLink aria-hidden="true" className="icon-hover size-4" />
                    Abrir en Google Maps
                  </a>
                ) : null
              }
            >
              <p className="text-muted text-sm">{[p.address, place].filter(Boolean).join(", ")}</p>
              {hasMap && p.latitude !== null && p.longitude !== null ? (
                <>
                  <PropertyMap
                    lat={p.latitude}
                    lng={p.longitude}
                    card={{
                      title: p.title,
                      place: place || p.address || "",
                      operation: OPERATION_LABEL[p.operation],
                      amount: pin.amount,
                      currency: pin.currency,
                      image: p.cover ? publicImageUrl(base, p.cover.prefix, "thumb") : null,
                    }}
                  />
                  <p className="text-muted text-xs">
                    Mapa de OpenStreetMap: al mostrarlo, ese servicio recibe tu dirección IP.{" "}
                    <a
                      href="https://wiki.osmfoundation.org/wiki/Privacy_Policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4"
                    >
                      Más información
                    </a>
                  </p>
                </>
              ) : null}
            </SectionCard>
          ) : null}

          {p.broker ? <p className="text-muted text-sm">Corredor a cargo: {p.broker}</p> : null}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Suspense fallback={<div className="bg-surface-2 h-80 animate-pulse rounded-[2rem]" />}>
            <Indicators
              p={p}
              phone={brokerPhone}
              email={p.broker_email ?? contact.content.email ?? ""}
            />
          </Suspense>
          <Characteristics p={p} />
          <Reveal>
            <aside
              aria-labelledby="consulta"
              className="border-line shadow-soft rounded-[2rem] border bg-white p-6"
            >
              <h2 id="consulta" className="font-display text-ink mb-4 text-2xl font-medium">
                Consulta por esta propiedad
              </h2>
              <ContactForm propertyId={p.id} />
            </aside>
          </Reveal>
        </div>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/propiedades/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <Suspense fallback={<p className="text-muted">Cargando propiedad...</p>}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}
