import { DetailSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  LuArrowLeft,
  LuBath,
  LuBedDouble,
  LuCar,
  LuMail,
  LuMapPin,
  LuPhone,
  LuRuler,
} from "react-icons/lu";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  formatPrice,
  type Currency,
} from "@/features/properties/constants";
import {
  FEATURE_LABEL,
  formatArea,
  readFeatures,
  type FeatureKey,
} from "@/features/properties/features";
import { optionLabel } from "@/features/properties/options";
import PrintButton from "@/features/properties/print-button";
import PropertyImage from "@/features/properties/property-image";
import BrandLogo from "@/features/public/brand-logo";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Ficha de propiedad" };

async function Ficha({
  params,
  searchParams,
}: {
  params: PageProps<"/panel/propiedades/[id]/ficha">["params"];
  searchParams: PageProps<"/panel/propiedades/[id]/ficha">["searchParams"];
}) {
  await requirePermission("properties.create");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const auto = firstParam((await searchParams).imprimir) === "1";

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select(
      "*, commune:communes(name, region:regions(name)), owner:profiles!properties_owner_id_fkey(first_name, last_name, email, phone), property_images(id, storage_key, width, height, position)",
    )
    .eq("id", id.data)
    .is("deleted_at", null)
    .order("position", { referencedTable: "property_images", ascending: true })
    .maybeSingle();
  if (!p) notFound();

  const ch = (p.characteristics ?? {}) as Record<string, unknown>;
  const place = [p.commune?.name, p.commune?.region?.name].filter(Boolean).join(", ");
  const features = readFeatures(p.features).map((k) => FEATURE_LABEL[k as FeatureKey] ?? k);
  const facts: [string, string | null][] = [
    ["Superficie construida", p.built_area_m2 !== null ? formatArea(p.built_area_m2) : null],
    ["Superficie de terreno", p.land_area_m2 !== null ? formatArea(p.land_area_m2) : null],
    ["Orientación", optionLabel.orientation(p.orientation)],
    ["Año de construcción", p.year_built !== null ? String(p.year_built) : null],
    ["Número de pisos", p.floors !== null ? String(p.floors) : null],
    ["Bodegas", p.storage_units !== null ? String(p.storage_units) : null],
    ["Cobertura estacionamiento", optionLabel.parking(String(ch.parking_coverage ?? ""))],
    ["Tipo de cocina", optionLabel.kitchen(String(ch.kitchen_type ?? ""))],
    ["Calefacción", optionLabel.heating(String(ch.heating_type ?? ""))],
    ["Tipo de casa", optionLabel.house(String(ch.house_type ?? ""))],
    [
      "Gastos comunes",
      p.common_expenses_clp !== null ? formatPrice(p.common_expenses_clp, "CLP") : null,
    ],
  ];
  const photos = p.property_images.slice(0, 4);
  const stats = [
    { icon: LuBedDouble, label: "Dormitorios", value: p.bedrooms },
    { icon: LuBath, label: "Baños", value: p.bathrooms },
    { icon: LuCar, label: "Estacionamientos", value: p.parking_spots },
    {
      icon: LuRuler,
      label: "Construida",
      value: p.built_area_m2 !== null ? formatArea(p.built_area_m2) : null,
    },
  ].filter((s) => s.value !== null);

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col gap-6 print:max-w-none print:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/panel/propiedades/${p.id}`}
          className="text-brand-blue-text inline-flex items-center gap-2 text-sm font-medium hover:underline"
        >
          <LuArrowLeft aria-hidden="true" className="size-4" />
          Volver a la propiedad
        </Link>
        <PrintButton auto={auto} />
      </div>

      <header className="border-line flex items-center justify-between gap-4 border-b pb-4">
        <BrandLogo />
        <p className="text-muted text-xs tracking-widest uppercase">Ficha de propiedad</p>
      </header>

      <section className="flex flex-col gap-2">
        <p className="text-brand-blue-text text-xs font-semibold tracking-widest uppercase">
          {OPERATION_LABEL[p.operation]} · {TYPE_LABEL[p.type]}
        </p>
        <h1 className="font-display text-ink text-3xl leading-tight">{p.title}</h1>
        {place ? (
          <p className="text-muted flex items-center gap-2">
            <LuMapPin aria-hidden="true" className="size-4" />
            {place}
          </p>
        ) : null}
        <p className="text-ink text-2xl font-semibold tabular-nums">
          {formatPrice(p.price, p.currency as Currency)}
        </p>
      </section>

      {photos.length > 0 ? (
        <section className="grid grid-cols-2 gap-2">
          {photos.map((i, idx) => (
            <PropertyImage
              key={i.id}
              prefix={i.storage_key}
              variant="large"
              alt=""
              width={i.width}
              height={i.height}
              className={`w-full rounded-2xl object-cover ${idx === 0 ? "col-span-2 aspect-[16/8]" : "aspect-[4/3]"}`}
            />
          ))}
        </section>
      ) : null}

      {stats.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(({ icon: Icon, label, value }) => (
            <li
              key={label}
              className="bg-accent-soft flex items-center gap-3 rounded-2xl p-4 print:border print:border-neutral-300"
            >
              <Icon aria-hidden="true" className="text-accent size-5" />
              <span className="flex flex-col leading-tight">
                <span className="text-ink font-semibold">{value}</span>
                <span className="text-muted text-xs">{label}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {p.description ? (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-ink text-xl">Descripción</h2>
          <p className="text-ink/90 text-sm leading-relaxed whitespace-pre-line">{p.description}</p>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-ink text-xl">Características</h2>
        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div
                key={k}
                className="border-line flex justify-between gap-4 border-b py-1.5 text-sm"
              >
                <dt className="text-muted">{k}</dt>
                <dd className="text-ink font-medium">{v}</dd>
              </div>
            ))}
        </dl>
      </section>

      {features.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-ink text-xl">Amenidades</h2>
          <ul className="flex flex-wrap gap-2">
            {features.map((f) => (
              <li
                key={f}
                className="bg-accent-soft text-ink rounded-full px-3 py-1 text-xs font-medium print:border print:border-neutral-300"
              >
                {f}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {p.owner ? (
        <footer className="bg-accent flex flex-col gap-1 rounded-2xl p-5 text-white print:break-inside-avoid">
          <p className="text-xs tracking-widest text-white/85 uppercase">Tu ejecutivo</p>
          <p className="font-display text-xl">
            {p.owner.first_name} {p.owner.last_name}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-white/90">
            {p.owner.email ? (
              <span className="inline-flex items-center gap-2">
                <LuMail aria-hidden="true" className="size-4" />
                {p.owner.email}
              </span>
            ) : null}
            {p.owner.phone ? (
              <span className="inline-flex items-center gap-2">
                <LuPhone aria-hidden="true" className="size-4" />
                {p.owner.phone}
              </span>
            ) : null}
          </div>
        </footer>
      ) : null}
    </article>
  );
}

export default function Page(props: PageProps<"/panel/propiedades/[id]/ficha">) {
  return (
    <Suspense fallback={<DetailSkeleton label="Preparando ficha" />}>
      <Ficha params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
