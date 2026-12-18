"use client";

import { areaSummary } from "@/features/properties/areas";
import {
  LAND_TYPES,
  OPERATION_LABEL,
  isRental,
  TYPE_LABEL,
  type Currency,
} from "@/features/properties/constants";
import { formatArea } from "@/features/properties/features";
import { storageLabel } from "@/features/properties/storage";
import Link from "next/link";
import {
  LuArrowUpRight,
  LuBath,
  LuBedDouble,
  LuCar,
  LuKeyRound,
  LuMapPin,
  LuMaximize,
  LuSun,
  LuTag,
  LuWarehouse,
} from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";
import { TYPE_ICON } from "./explorer/icons";
import CardCarousel from "./gallery/card-carousel";
import { RevealItem } from "./motion/reveal";
import type { PublicProperty } from "./queries";

/** Monto sin moneda: la moneda va aparte (CLP, UF, USD) para que nunca quede ambigua. */
function priceAmount(price: number, currency: Currency, locale: string): string {
  const n = price.toLocaleString(locale, { maximumFractionDigits: currency === "CLP" ? 0 : 2 });
  return currency === "CLP" ? `$ ${n}` : currency === "USD" ? `US$ ${n}` : n;
}

function Chip({
  icon,
  children,
  title,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <li
      title={title}
      className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700"
    >
      <span aria-hidden="true" className="text-gray-500">
        {icon}
      </span>
      {children}
    </li>
  );
}

function published(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Santiago",
  });
}

export default function PropertyCard({
  property: p,
  layout = "grid",
  delay = 0,
}: {
  property: PublicProperty;
  layout?: "grid" | "list";
  delay?: number;
}) {
  const { t, path, numberLocale } = useI18n();
  const list = layout === "list";
  const TypeIcon = TYPE_ICON[p.type];
  const OpIcon = isRental(p.operation) ? LuKeyRound : LuTag;
  // En terrenos manda la superficie del terreno; en lo construido, la superficie util.
  const mainArea = LAND_TYPES.has(p.type)
    ? (p.land_area_m2 ?? p.built_area_m2)
    : (p.built_area_m2 ?? p.land_area_m2);
  const areas = areaSummary(p.type, p.useful_area_m2, p.terrace_m2);
  const storage = storageLabel(p.features.includes("bodega"), p.storage_units);
  const date = published(p.published_at, numberLocale);
  const place = [p.commune, p.region?.replace(/^Regi[oó]n (de |del )?/i, "")]
    .filter(Boolean)
    .join(", ");

  const href = path(`/propiedades/${p.slug}`);

  return (
    <RevealItem
      delay={delay}
      y={32}
      className="group/card border-line shadow-card hover:shadow-soft has-[h3_a:focus-visible]:outline-accent relative isolate rounded-[1.75rem] border bg-white transition-[box-shadow,translate] duration-300 hover:-translate-y-1 has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2"
    >
      <div className={`flex h-full ${list ? "flex-col sm:flex-row" : "flex-col"}`}>
        <div className={`relative p-2.5 ${list ? "sm:w-[15.5rem] sm:shrink-0 lg:w-[17rem]" : ""}`}>
          {p.images.length > 0 ? (
            <CardCarousel
              images={p.images}
              photos={p.photos}
              title={p.title}
              href={href}
              squarish={list}
            />
          ) : (
            <div
              className={`from-surface-2 to-accent-soft flex ${list ? "aspect-[4/3] sm:aspect-square" : "aspect-[4/3]"} border-brand-blue flex-col items-center justify-center gap-2 rounded-[1.35rem] border-2 bg-gradient-to-br text-sm text-gray-600`}
            >
              <TypeIcon aria-hidden="true" className="size-8 opacity-50" />
              {t("Fotos pronto")}
            </div>
          )}
          <span className="bg-brand-blue-text pointer-events-none absolute top-5 left-5 z-30 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white shadow-md">
            <OpIcon aria-hidden="true" className="size-3.5" />
            {t(OPERATION_LABEL[p.operation])}
          </span>
          {/* Precio sobre la imagen: siempre visible, con la moneda explicita (CLP, UF o USD). */}
          <span
            className={`bg-brand-blue-text shadow-soft pointer-events-none absolute z-30 inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-white ring-2 ring-white/80 ${
              list ? "top-14 left-4 sm:top-[3.6rem]" : "top-4 right-4"
            }`}
          >
            <span className="sr-only">{t("Precio:")}</span>
            <span className="font-display inline-flex items-center text-lg leading-none font-semibold tabular-nums sm:text-xl">
              {priceAmount(p.price, p.currency, numberLocale)}
            </span>
            <span className="inline-flex items-center rounded-lg bg-black/20 px-1.5 py-1 text-xs leading-none font-bold tracking-wider">
              {p.currency}
            </span>
          </span>
          <span className="pointer-events-none absolute bottom-5 left-5 z-30 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-sm font-semibold text-gray-800 shadow-sm backdrop-blur">
            <TypeIcon aria-hidden="true" className="size-4 text-gray-500" />
            {t(TYPE_LABEL[p.type])}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-3 px-5 pt-3 pb-5">
          <h3 className="font-display line-clamp-2 text-2xl leading-snug font-medium text-gray-900 transition-colors group-hover/card:text-gray-600">
            {/* Enlace "estirado": toda la tarjeta es clicable sin anidar botones del carrusel dentro de un enlace. */}
            <Link
              href={href}
              title={p.title}
              className="rounded-lg outline-none after:absolute after:inset-0 after:z-10 after:rounded-[1.75rem]"
            >
              {p.title}
            </Link>
          </h3>
          {place ? (
            <p className="flex items-center gap-1.5 text-base text-gray-600">
              <LuMapPin aria-hidden="true" className="size-4 shrink-0" />
              {place}
            </p>
          ) : null}
          <ul className="flex flex-wrap gap-1.5" aria-label={t("Características principales")}>
            {areas.total !== null ? (
              <Chip
                icon={<LuMaximize className="size-3.5" />}
                title={t("Superficie útil + terraza")}
              >
                {formatArea(areas.total, "m2")} {t("útiles")}
              </Chip>
            ) : mainArea ? (
              <Chip icon={<LuMaximize className="size-3.5" />}>{formatArea(mainArea)}</Chip>
            ) : null}
            {areas.terrace !== null || p.features.includes("terraza") ? (
              <Chip icon={<LuSun className="size-3.5" />}>
                {areas.terrace !== null
                  ? `${formatArea(areas.terrace, "m2")} ${t("terraza")}`
                  : t("Terraza")}
              </Chip>
            ) : null}
            {storage ? (
              <Chip icon={<LuWarehouse className="size-3.5" />}>
                {storage.count === null ? "" : `${storage.count} `}
                {t(storage.plural ? "Bodegas" : "Bodega")}
              </Chip>
            ) : null}
            {p.bedrooms ? (
              <Chip icon={<LuBedDouble className="size-3.5" />}>
                {p.bedrooms} {t("dorm.")}
              </Chip>
            ) : null}
            {p.bathrooms ? (
              <Chip icon={<LuBath className="size-3.5" />}>
                {p.bathrooms} {p.bathrooms === 1 ? t("baño") : t("baños")}
              </Chip>
            ) : null}
            {p.parking_spots ? (
              <Chip icon={<LuCar className="size-3.5" />}>
                {p.parking_spots} {t("est.")}
              </Chip>
            ) : null}
          </ul>
          <div className="border-line mt-auto flex items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm text-gray-500">
              {date ? t("Publicado el {date}", { date }) : ""}
            </p>
            <span aria-hidden="true" className="flex items-center gap-2 text-sm font-medium">
              <span className="bg-brand-blue-text flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-transform duration-300 group-hover/card:rotate-45">
                <LuArrowUpRight className="size-5" />
              </span>
            </span>
          </div>
        </div>
      </div>
    </RevealItem>
  );
}
