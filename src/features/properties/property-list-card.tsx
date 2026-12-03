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
  LuUserRound,
} from "react-icons/lu";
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
  commune: { name: string } | null;
  cover: { storage_key: string; width: number | null; height: number | null }[];
  inquiries: { count: number }[];
};

const STATUS_BADGE = {
  ok: "bg-emerald-800 text-white",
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
    if (Math.abs(seconds) >= size) return RTF.format(Math.round(seconds / size), unit);
  }
  return "hace un momento";
}

function Chip({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
  return (
    <li className="bg-surface-2 text-ink inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm">
      <Icon aria-hidden="true" className="text-muted size-4" />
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
  const inquiries = p.inquiries[0]?.count ?? 0;
  const code = p.id.slice(0, 6).toUpperCase();
  return (
    <li className="border-line shadow-card hover:shadow-soft flex flex-col gap-3 rounded-3xl border bg-white p-3 transition-shadow sm:p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="relative block shrink-0 overflow-hidden rounded-2xl sm:w-56"
        >
          {cover ? (
            <PropertyImage
              prefix={cover.storage_key}
              variant="thumb"
              alt=""
              width={cover.width ?? 480}
              height={cover.height ?? 320}
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <span className="bg-surface-2 text-muted grid aspect-[4/3] w-full place-items-center">
              <LuBuilding2 className="size-8" />
            </span>
          )}
          <span
            className={`absolute top-2 right-2 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase shadow ${STATUS_BADGE[STATUS_TONE[p.status]]}`}
          >
            {STATUS_LABEL[p.status]}
          </span>
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={href}
                className="font-display text-ink hover:text-accent line-clamp-2 text-xl leading-snug font-medium"
              >
                {p.title}
              </Link>
              <p className="text-muted text-sm">
                {TYPE_LABEL[p.type]}
                {p.commune?.name ? ` en ${p.commune.name}` : ""}
              </p>
            </div>
            <div className="shrink-0">{actions}</div>
          </div>

          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-muted text-xs font-semibold tracking-wider uppercase">
              {OPERATION_LABEL[p.operation]}
            </span>
            <span className="font-display text-ink text-2xl font-semibold">
              {formatPrice(p.price, p.currency)}
            </span>
          </p>

          <ul className="flex flex-wrap gap-2">
            {p.bedrooms ? <Chip icon={LuBedDouble}>{p.bedrooms} dorm.</Chip> : null}
            {p.bathrooms ? <Chip icon={LuBath}>{p.bathrooms} baños</Chip> : null}
            {p.parking_spots ? <Chip icon={LuCar}>{p.parking_spots} estac.</Chip> : null}
            {built ? <Chip icon={LuMaximize}>{formatArea(built)} cub.</Chip> : null}
            {land ? <Chip icon={LuRuler}>{formatArea(land)} terreno</Chip> : null}
          </ul>

          {p.highlighted ? (
            <span className="bg-accent inline-flex w-fit items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold text-white">
              <LuStar aria-hidden="true" className="size-3" />
              destacada
            </span>
          ) : null}
        </div>
      </div>

      <div className="bg-surface-2 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl px-4 py-2.5 text-sm">
        <span className="font-semibold tabular-nums">#{code}</span>
        <span className="text-muted inline-flex items-center gap-1.5">
          <LuClock aria-hidden="true" className="size-4" />
          Actualizada {ago(p.updated_at)}
        </span>
        {ownerName ? (
          <span className="text-muted inline-flex items-center gap-1.5">
            <LuUserRound aria-hidden="true" className="size-4" />
            {ownerName}
          </span>
        ) : null}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            inquiries ? "bg-amber-100 text-amber-900" : "text-muted bg-white"
          }`}
        >
          <LuMessageSquareText aria-hidden="true" className="size-3.5" />
          {inquiries} {inquiries === 1 ? "consulta" : "consultas"}
        </span>
        <span className="ml-auto flex items-center gap-2">
          <span className="text-muted">Estado</span>
          {status}
        </span>
      </div>
    </li>
  );
}
