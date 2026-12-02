import Link from "next/link";
import { LuArrowUpRight, LuBath, LuBedDouble, LuMapPin, LuMaximize } from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import type { PublicProperty } from "./queries";

function Fact({
  icon,
  children,
  label,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <li className="text-ink/75 flex items-center gap-1.5 text-sm" aria-label={label}>
      <span aria-hidden="true" className="text-brand-blue-text">
        {icon}
      </span>
      {children}
    </li>
  );
}

export default function PropertyCard({
  property: p,
  layout = "grid",
}: {
  property: PublicProperty;
  layout?: "grid" | "list";
}) {
  const list = layout === "list";
  return (
    <li className="group/card border-line shadow-card hover:shadow-soft relative overflow-hidden rounded-[1.75rem] border bg-white transition-all duration-300 hover:-translate-y-1">
      <Link
        href={`/propiedades/${p.slug}`}
        className={`flex h-full ${list ? "flex-col sm:flex-row" : "flex-col"}`}
      >
        <div className={`relative p-2.5 ${list ? "sm:w-[22rem] sm:shrink-0" : ""}`}>
          <div className="overflow-hidden rounded-[1.35rem]">
            {p.cover ? (
              <PropertyImage
                prefix={p.cover.prefix}
                variant="thumb"
                alt=""
                width={480}
                height={320}
                className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover/card:scale-105"
              />
            ) : (
              <div className="from-surface-2 to-accent-soft text-muted flex aspect-[4/3] items-center justify-center bg-gradient-to-br text-sm">
                Sin imágenes
              </div>
            )}
          </div>
          <span className="text-ink absolute top-5 left-5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur">
            {TYPE_LABEL[p.type]}
          </span>
          <span className="bg-accent absolute top-5 right-5 rounded-full px-3.5 py-1 text-sm font-semibold text-white shadow-md">
            {formatPrice(p.price, p.currency)}
          </span>
          <span className="text-ink absolute bottom-5 left-5 rounded-full bg-white/90 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.15em] uppercase shadow-sm backdrop-blur">
            {OPERATION_LABEL[p.operation]}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 px-5 pt-3 pb-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-ink group-hover/card:text-brand-blue-text text-[1.35rem] leading-snug font-medium transition-colors">
              {p.title}
            </h3>
            <span
              aria-hidden="true"
              className="border-line text-ink group-hover/card:bg-accent mt-1 flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors group-hover/card:text-white"
            >
              <LuArrowUpRight className="size-4" />
            </span>
          </div>
          {p.commune ? (
            <p className="text-muted flex items-center gap-1.5 text-sm">
              <LuMapPin aria-hidden="true" className="size-4 shrink-0" />
              {p.commune}
            </p>
          ) : null}
          {p.description ? (
            <p className="text-muted line-clamp-2 text-sm leading-relaxed">{p.description}</p>
          ) : null}
          <ul className="border-line mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t pt-4">
            {p.bedrooms !== null ? (
              <Fact label={`${p.bedrooms} dormitorios`} icon={<LuBedDouble className="size-4" />}>
                {p.bedrooms} dorm.
              </Fact>
            ) : null}
            {p.bathrooms !== null ? (
              <Fact label={`${p.bathrooms} baños`} icon={<LuBath className="size-4" />}>
                {p.bathrooms} baños
              </Fact>
            ) : null}
            {p.built_area_m2 !== null ? (
              <Fact
                label={`${p.built_area_m2} metros cuadrados`}
                icon={<LuMaximize className="size-4" />}
              >
                {p.built_area_m2} m²
              </Fact>
            ) : null}
          </ul>
        </div>
      </Link>
    </li>
  );
}
