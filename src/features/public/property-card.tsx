import Link from "next/link";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import type { PublicProperty } from "./queries";

export default function PropertyCard({ property: p }: { property: PublicProperty }) {
  const facts = [
    p.bedrooms !== null ? `${p.bedrooms} dorm.` : null,
    p.bathrooms !== null ? `${p.bathrooms} baños` : null,
    p.built_area_m2 !== null ? `${p.built_area_m2} m²` : null,
  ].filter(Boolean);

  return (
    <li className="border-line shadow-card overflow-hidden rounded-xl border bg-white">
      <Link href={`/propiedades/${p.slug}`} className="group block">
        {p.cover ? (
          <PropertyImage
            prefix={p.cover.prefix}
            variant="thumb"
            alt=""
            width={480}
            height={320}
            className="aspect-[3/2] w-full object-cover"
          />
        ) : (
          <div className="bg-surface-2 text-muted flex aspect-[3/2] items-center justify-center text-sm">
            Sin imágenes
          </div>
        )}
        <div className="flex flex-col gap-1 p-4">
          <p className="text-muted text-xs tracking-wide uppercase">
            {TYPE_LABEL[p.type]} en {OPERATION_LABEL[p.operation].toLowerCase()}
            {p.commune ? ` · ${p.commune}` : ""}
          </p>
          <h3 className="font-medium group-hover:underline">{p.title}</h3>
          <p className="text-lg font-semibold">{formatPrice(p.price, p.currency)}</p>
          {facts.length ? <p className="text-muted text-sm">{facts.join(" · ")}</p> : null}
        </div>
      </Link>
    </li>
  );
}
