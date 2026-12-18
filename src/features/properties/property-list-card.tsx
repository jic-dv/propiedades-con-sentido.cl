import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  LuBath,
  LuBedDouble,
  LuBuilding2,
  LuCar,
  LuClock,
  LuMaximize,
  LuMessageSquareText,
  LuRuler,
  LuStar,
  LuSun,
  LuUserRound,
  LuWarehouse,
} from "react-icons/lu";
import { areaSummaryOf } from "./areas";
import { storageLabel } from "./storage";
import { formatArea } from "./features";
import {
  OPERATION_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  TYPE_LABEL,
  formatPrice,
  type Currency,
  type Operation,
  type PropertyStatus,
  type PropertyType,
} from "./constants";
import PropertyImage from "./property-image";

export type PropertyListItem = {
  id: string;
  title: string;
  status: PropertyStatus;
  operation: Operation;
  type: PropertyType;
  price: number;
  currency: Currency;
  updated_at: string;
  highlighted: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  parking_spots: number | null;
  built_area_m2: number | string | null;
  land_area_m2: number | string | null;
  storage_units: number | null;
  characteristics: unknown;
  features: unknown;
  commune: { name: string } | null;
  cover: { storage_key: string; width: number | null; height: number | null }[];
  inquiries: { count: number }[];
};

/** "Bodega", "1 Bodega" o "5 Bodegas". */
const storageText = ({ count, plural }: NonNullable<ReturnType<typeof storageLabel>>) =>
  `${count === null ? "" : `${count} `}${plural ? "Bodegas" : "Bodega"}`;

const hasFeature = (features: unknown, key: string) =>
  features !== null &&
  typeof features === "object" &&
  (features as Record<string, unknown>)[key] === true;

const STATUS_BADGE = {
  ok: "bg-pcs-green text-white",
  warn: "bg-amber-800 text-white",
  danger: "bg-red-700 text-white",
  neutral: "bg-slate-700 text-white",
} as const;

const RTF = new Intl.RelativeTimeFormat("es-CL", { numeric: "auto" });

/** "hace 3 dias", "ayer", "hace 2 horas": fuera del componente porque depende del reloj. */
function ago(iso: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) {
      const n = Math.round(seconds / size);
      // Intl dice "anteayer"; se prefiere "antes de ayer".
      return unit === "day" && n === -2 ? "antes de ayer" : RTF.format(n, unit);
    }
  }
  return "hace un momento";
}

function Chip({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1.5 text-base text-gray-700">
      <Icon aria-hidden="true" className="size-4 text-gray-500" />
      {children}
    </li>
  );
}

const num = (v: number | string | null) => (v === null ? null : Number(v));

/** Tarjeta de propiedad para el listado del CRM: foto con estado, precio, caracteristicas y datos de gestion. */
export default function PropertyListCard({
  p,
  href,
  ownerName,
  actions,
  status,
}: {
  p: PropertyListItem;
  href: string;
  ownerName: string | null;
  actions: ReactNode;
  /** Control para cambiar el estado (o su etiqueta si no se puede editar). */
  status: ReactNode;
}) {
  const cover = p.cover[0];
  const built = num(p.built_area_m2);
  const land = num(p.land_area_m2);
  const areas = areaSummaryOf(p.type, p.characteristics);
  const hasTerrace = Boolean(areas.terrace) || hasFeature(p.features, "terraza");
  const storage = storageLabel(hasFeature(p.features, "bodega"), p.storage_units);
  const inquiries = p.inquiries[0]?.count ?? 0;
  const code = p.id.slice(0, 6).toUpperCase();
  return (
    <li className="border-line shadow-card hover:shadow-soft flex flex-col gap-3 rounded-3xl border bg-white p-3 transition-shadow sm:p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="relative block shrink-0 self-start overflow-hidden rounded-2xl border-2 border-[var(--sb-bg,var(--color-pcs-pink))] sm:w-52"
        >
          {cover ? (
            <PropertyImage
              prefix={cover.storage_key}
              variant="thumb"
              alt=""
              width={cover.width ?? 480}
              height={cover.height ?? 320}
              className="aspect-[4/3] w-full object-cover sm:aspect-square"
            />
          ) : (
            <span className="grid aspect-[4/3] w-full place-items-center bg-gray-100 text-gray-500 sm:aspect-square">
              <LuBuilding2 className="size-8" />
            </span>
          )}
          <span
            className={`absolute top-2 right-2 rounded-full px-3 py-1 text-sm font-bold tracking-wide uppercase shadow ${STATUS_BADGE[STATUS_TONE[p.status]]}`}
          >
            {STATUS_LABEL[p.status]}
          </span>
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={href}
                className="font-display line-clamp-2 text-2xl leading-snug font-medium text-gray-900 hover:text-gray-600"
              >
                {p.title}
              </Link>
              <p className="text-base text-gray-600">
                {TYPE_LABEL[p.type]}
                {p.commune?.name ? ` en ${p.commune.name}` : ""}
              </p>
            </div>
            <div className="shrink-0">{actions}</div>
          </div>

          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-sm font-semibold tracking-wider text-gray-500 uppercase">
              {OPERATION_LABEL[p.operation]}
            </span>
            <span className="font-display text-3xl font-semibold text-gray-900">
              {formatPrice(p.price, p.currency)}
            </span>
          </p>

          <ul className="flex flex-wrap gap-2">
            {p.bedrooms ? <Chip icon={LuBedDouble}>{p.bedrooms} dorm.</Chip> : null}
            {p.bathrooms ? <Chip icon={LuBath}>{p.bathrooms} baños</Chip> : null}
            {p.parking_spots ? <Chip icon={LuCar}>{p.parking_spots} estac.</Chip> : null}
            {built ? (
              <Chip icon={LuMaximize}>
                {formatArea(built)} {p.type === "departamento" ? "útiles" : "cub."}
              </Chip>
            ) : null}
            {hasTerrace ? (
              <Chip icon={LuSun}>
                {areas.terrace ? `${formatArea(areas.terrace, "m2")} terraza` : "Terraza"}
              </Chip>
            ) : null}
            {areas.total ? (
              <Chip icon={LuRuler}>{formatArea(areas.total, "m2")} totales</Chip>
            ) : null}
            {storage ? <Chip icon={LuWarehouse}>{storageText(storage)}</Chip> : null}
            {land ? <Chip icon={LuRuler}>{formatArea(land)} terreno</Chip> : null}
          </ul>

          {p.highlighted ? (
            <span className="bg-brand-blue inline-flex w-fit items-center gap-1 rounded-md px-2.5 py-1 text-sm font-bold text-white">
              <LuStar aria-hidden="true" className="size-3" />
              destacada
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-gray-100 px-4 py-2.5 text-base">
        <span className="font-semibold text-gray-800 tabular-nums">#{code}</span>
        <span className="inline-flex items-center gap-1.5 text-gray-600">
          <LuClock aria-hidden="true" className="size-4" />
          Actualizada {ago(p.updated_at)}
        </span>
        {ownerName ? (
          <span className="inline-flex items-center gap-1.5 text-gray-600">
            <LuUserRound aria-hidden="true" className="size-4" />
            {ownerName}
          </span>
        ) : null}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold ${
            inquiries ? "bg-amber-100 text-amber-900" : "bg-white text-gray-600"
          }`}
        >
          <LuMessageSquareText aria-hidden="true" className="size-3.5" />
          {inquiries} {inquiries === 1 ? "consulta" : "consultas"}
        </span>
        <span className="ml-auto flex items-center gap-2">
          <span className="text-gray-600">Estado</span>
          {status}
        </span>
      </div>
    </li>
  );
}

/** Tarjeta vertical para la vista en grilla: foto grande con degradado, precio sobre la imagen y datos clave. */
export function PropertyGridCard({
  p,
  href,
  ownerName,
  actions,
  status,
}: {
  p: PropertyListItem;
  href: string;
  ownerName: string | null;
  actions: ReactNode;
  status: ReactNode;
}) {
  const cover = p.cover[0];
  const built = num(p.built_area_m2);
  const land = num(p.land_area_m2);
  const areas = areaSummaryOf(p.type, p.characteristics);
  const hasTerrace = Boolean(areas.terrace) || hasFeature(p.features, "terraza");
  const storage = storageLabel(hasFeature(p.features, "bodega"), p.storage_units);
  const inquiries = p.inquiries[0]?.count ?? 0;
  return (
    <li className="border-line shadow-card group/card flex flex-col overflow-hidden rounded-3xl border bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative">
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="block overflow-hidden border-b-2 border-[var(--sb-bg,var(--color-pcs-pink))]"
        >
          {cover ? (
            <PropertyImage
              prefix={cover.storage_key}
              variant="thumb"
              alt=""
              width={cover.width ?? 480}
              height={cover.height ?? 320}
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
            />
          ) : (
            <span className="bg-surface-2 text-muted grid aspect-[4/3] w-full place-items-center">
              <LuBuilding2 className="size-10" />
            </span>
          )}
        </Link>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent"
        />
        <span
          className={`absolute top-3 left-3 rounded-full px-3 py-1 text-sm font-bold tracking-wide uppercase shadow ${STATUS_BADGE[STATUS_TONE[p.status]]}`}
        >
          {STATUS_LABEL[p.status]}
        </span>
        {p.highlighted ? (
          <span className="bg-brand-blue absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold text-white shadow">
            <LuStar aria-hidden="true" className="size-3" />
            destacada
          </span>
        ) : null}
        <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
              {OPERATION_LABEL[p.operation]}
            </p>
            <p className="font-display text-2xl leading-none font-semibold">
              {formatPrice(p.price, p.currency)}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              inquiries ? "bg-amber-100 text-amber-900" : "bg-white/90 text-slate-700"
            }`}
          >
            <LuMessageSquareText aria-hidden="true" className="size-3.5" />
            {inquiries}
            <span className="sr-only">{inquiries === 1 ? " consulta" : " consultas"}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Link
            href={href}
            className="font-display line-clamp-2 text-xl leading-snug font-medium text-gray-900 hover:text-gray-600"
          >
            {p.title}
          </Link>
          <p className="text-base text-gray-600">
            {TYPE_LABEL[p.type]}
            {p.commune?.name ? ` en ${p.commune.name}` : ""}
          </p>
        </div>

        <ul className="flex flex-wrap gap-1.5">
          {p.bedrooms ? <Chip icon={LuBedDouble}>{p.bedrooms}</Chip> : null}
          {p.bathrooms ? <Chip icon={LuBath}>{p.bathrooms}</Chip> : null}
          {p.parking_spots ? <Chip icon={LuCar}>{p.parking_spots}</Chip> : null}
          {built ? <Chip icon={LuMaximize}>{formatArea(built)}</Chip> : null}
          {hasTerrace ? (
            <Chip icon={LuSun}>
              {areas.terrace ? `${formatArea(areas.terrace, "m2")} terraza` : "Terraza"}
            </Chip>
          ) : null}
          {areas.total ? <Chip icon={LuRuler}>{formatArea(areas.total, "m2")} totales</Chip> : null}
          {storage ? <Chip icon={LuWarehouse}>{storageText(storage)}</Chip> : null}
          {land ? <Chip icon={LuRuler}>{formatArea(land)}</Chip> : null}
        </ul>

        <div className="border-line mt-auto flex flex-col gap-3 border-t pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
            <span className="font-semibold text-gray-800 tabular-nums">
              #{p.id.slice(0, 6).toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1">
              <LuClock aria-hidden="true" className="size-3.5" />
              {ago(p.updated_at)}
            </span>
            {ownerName ? (
              <span className="inline-flex items-center gap-1">
                <LuUserRound aria-hidden="true" className="size-3.5" />
                {ownerName}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {status}
            {actions}
          </div>
        </div>
      </div>
    </li>
  );
}
