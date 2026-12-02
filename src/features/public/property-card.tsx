import Link from "next/link";
import {
  LuArrowUpRight,
  LuBath,
  LuBedDouble,
  LuCamera,
  LuCar,
  LuKeyRound,
  LuMapPin,
  LuMaximize,
  LuTag,
} from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import { formatArea } from "@/features/properties/features";
import PropertyImage from "@/features/properties/property-image";
import { TYPE_ICON } from "./explorer/icons";
import type { PublicProperty } from "./queries";

const LAND_TYPES = new Set(["terreno", "parcela", "campo"]);

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="bg-surface-2 text-ink/80 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium">
      <span aria-hidden="true" className="text-brand-blue-text">
        {icon}
      </span>
      {children}
    </li>
  );
}

function published(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Santiago",
  });
}

export default function PropertyCard({
  property: p,
  layout = "grid",
}: {
  property: PublicProperty;
  layout?: "grid" | "list";
}) {
  const list = layout === "list";
  const TypeIcon = TYPE_ICON[p.type];
  const OpIcon = p.operation === "arriendo" ? LuKeyRound : LuTag;
  // En terrenos manda la superficie del terreno; en lo construido, la superficie util.
  const mainArea = LAND_TYPES.has(p.type)
    ? (p.land_area_m2 ?? p.built_area_m2)
    : (p.built_area_m2 ?? p.land_area_m2);
  const date = published(p.published_at);
  const place = [p.commune, p.region?.replace(/^Regi[oó]n (de |del )?/i, "")]
    .filter(Boolean)
    .join(", ");

  return (
    <li className="group/card border-line shadow-card hover:shadow-soft relative rounded-[1.75rem] border bg-white transition-all duration-300 hover:-translate-y-1">
      <Link
        href={`/propiedades/${p.slug}`}
        className={`flex h-full rounded-[1.75rem] ${list ? "flex-col sm:flex-row" : "flex-col"}`}
      >
        <div className={`relative p-2.5 ${list ? "sm:w-[21rem] sm:shrink-0" : ""}`}>
          <div className="overflow-hidden rounded-[1.35rem]">
            {p.cover ? (
              <PropertyImage
                prefix={p.cover.prefix}
                variant="thumb"
                alt=""
                width={480}
                height={360}
                className="aspect-[4/3] h-full w-full object-cover transition-transform duration-700 group-hover/card:scale-105"
              />
            ) : (
              <div className="from-surface-2 to-accent-soft text-muted flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-gradient-to-br text-sm">
                <TypeIcon aria-hidden="true" className="size-8 opacity-50" />
                Fotos pronto
              </div>
            )}
          </div>
          <div className="absolute top-5 left-5 flex flex-wrap gap-1.5">
            <span className="bg-accent inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-md">
              <OpIcon aria-hidden="true" className="size-3.5" />
              {OPERATION_LABEL[p.operation]}
            </span>
            <span className="text-ink inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur">
              <TypeIcon aria-hidden="true" className="text-brand-blue-text size-3.5" />
              {TYPE_LABEL[p.type]}
            </span>
          </div>
          {p.photos > 0 ? (
            <span className="absolute bottom-5 left-5 inline-flex items-center gap-1.5 rounded-full bg-[oklch(0.2_0.04_265/0.7)] px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
              <LuCamera aria-hidden="true" className="size-3.5" />
              {p.photos} {p.photos === 1 ? "foto" : "fotos"}
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-3 px-5 pt-3 pb-5">
          <h3 className="font-display text-ink group-hover/card:text-brand-blue-text line-clamp-2 text-[1.3rem] leading-snug font-medium transition-colors">
            {p.title}
          </h3>
          {place ? (
            <p className="text-muted flex items-center gap-1.5 text-sm">
              <LuMapPin aria-hidden="true" className="size-4 shrink-0" />
              {place}
            </p>
          ) : null}
          <ul className="flex flex-wrap gap-1.5" aria-label="Características principales">
            {mainArea ? (
              <Chip icon={<LuMaximize className="size-3.5" />}>{formatArea(mainArea)}</Chip>
            ) : null}
            {p.bedrooms ? (
              <Chip icon={<LuBedDouble className="size-3.5" />}>{p.bedrooms} dorm.</Chip>
            ) : null}
            {p.bathrooms ? (
              <Chip icon={<LuBath className="size-3.5" />}>
                {p.bathrooms} {p.bathrooms === 1 ? "baño" : "baños"}
              </Chip>
            ) : null}
            {p.parking_spots ? (
              <Chip icon={<LuCar className="size-3.5" />}>{p.parking_spots} est.</Chip>
            ) : null}
          </ul>
          {date ? <p className="text-muted text-xs">Publicado el {date}</p> : null}

          <div className="border-line mt-auto flex items-end justify-between gap-3 border-t pt-4">
            <div>
              <p className="text-muted text-xs">Precio</p>
              <p className="font-display text-ink text-2xl leading-tight font-semibold">
                {formatPrice(p.price, p.currency)}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="bg-accent flex size-11 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-transform duration-300 group-hover/card:rotate-45"
            >
              <LuArrowUpRight className="size-5" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
