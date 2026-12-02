import Link from "next/link";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import type { PublicProperty } from "./queries";

const icon = "size-4 shrink-0";

function Fact({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <li className="text-muted flex items-center gap-1.5 text-sm" aria-label={label}>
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
    <li className="border-line shadow-card hover:shadow-soft overflow-hidden rounded-3xl border bg-white transition-shadow">
      <Link
        href={`/propiedades/${p.slug}`}
        className={`group flex h-full ${list ? "flex-col sm:flex-row" : "flex-col"}`}
      >
        <div className={`relative p-2 ${list ? "sm:w-80 sm:shrink-0" : ""}`}>
          {p.cover ? (
            <PropertyImage
              prefix={p.cover.prefix}
              variant="thumb"
              alt=""
              width={480}
              height={320}
              className="aspect-[3/2] w-full rounded-2xl object-cover transition-transform duration-500 group-hover:scale-[1.01]"
            />
          ) : (
            <div className="bg-surface-2 text-muted flex aspect-[3/2] items-center justify-center rounded-2xl text-sm">
              Sin imágenes
            </div>
          )}
          <span className="text-ink absolute top-5 left-5 rounded-full bg-white/95 px-3 py-1 text-xs font-medium shadow-sm">
            {TYPE_LABEL[p.type]} · {OPERATION_LABEL[p.operation]}
          </span>
          <span className="bg-accent absolute top-5 right-5 rounded-full px-3 py-1 text-sm font-semibold text-white shadow-sm">
            {formatPrice(p.price, p.currency)}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5 pt-3">
          <h3 className="font-display text-ink group-hover:text-brand-blue-text text-xl font-medium">
            {p.title}
          </h3>
          {p.commune ? (
            <p className="text-muted flex items-center gap-1.5 text-sm">
              <svg
                viewBox="0 0 24 24"
                className={icon}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {p.commune}
            </p>
          ) : null}
          {p.description ? (
            <p className="text-muted line-clamp-2 text-sm">{p.description}</p>
          ) : null}
          <ul className="border-line mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t pt-3">
            {p.bedrooms !== null ? (
              <Fact label={`${p.bedrooms} dormitorios`}>
                <svg
                  viewBox="0 0 24 24"
                  className={icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
                  <circle cx="7" cy="11" r="1.5" />
                </svg>
                {p.bedrooms} dorm.
              </Fact>
            ) : null}
            {p.bathrooms !== null ? (
              <Fact label={`${p.bathrooms} baños`}>
                <svg
                  viewBox="0 0 24 24"
                  className={icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V6a2 2 0 0 1 3.5-1.3M6 19l-1 2M18 19l1 2" />
                </svg>
                {p.bathrooms} baños
              </Fact>
            ) : null}
            {p.built_area_m2 !== null ? (
              <Fact label={`${p.built_area_m2} metros cuadrados`}>
                <svg
                  viewBox="0 0 24 24"
                  className={icon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
                {p.built_area_m2} m²
              </Fact>
            ) : null}
          </ul>
        </div>
      </Link>
    </li>
  );
}
