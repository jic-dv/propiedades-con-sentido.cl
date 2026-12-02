"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import {
  LuLayoutGrid,
  LuList,
  LuLoader,
  LuRotateCcw,
  LuSearchX,
  LuSlidersHorizontal,
} from "react-icons/lu";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  currencies,
  operations,
  propertyTypes,
  type Currency,
  type Operation,
  type PropertyType,
} from "@/features/properties/constants";
import PropertyCard from "./property-card";
import type { PropertySort, PublicProperty } from "./queries";
import { searchPropertiesAction } from "./search-action";

/** Evento que otros componentes (franja del hero) disparan para filtrar por operacion. */
export const OPERATION_EVENT = "pcs:operacion";

type Filters = {
  operation?: Operation;
  type?: PropertyType;
  communeId?: number;
  currency: Currency;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  sort: PropertySort;
};

const EMPTY: Filters = { currency: "CLP", sort: "recientes" };

const SORT_LABEL: Record<PropertySort, string> = {
  recientes: "Más recientes",
  antiguas: "Más antiguas",
  precio_asc: "Menor precio",
  precio_desc: "Mayor precio",
};

const control =
  "border-line focus:border-accent min-h-11 w-full rounded-xl border bg-white px-3 text-sm shadow-sm transition-colors outline-none";

function activeCount(f: Filters) {
  return [f.type, f.communeId, f.minBedrooms, f.minPrice, f.maxPrice].filter((v) => v !== undefined)
    .length;
}

function toNumber(v: string): number | undefined {
  if (v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default function PropertyExplorer({
  initialRows,
  initialTotal,
  communes,
}: {
  initialRows: PublicProperty[];
  initialTotal: number;
  communes: { id: number; name: string }[];
}) {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [rows, setRows] = useState(initialRows);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [panelOpen, setPanelOpen] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const requestId = useRef(0);
  const panelId = useId();
  const firstRender = useRef(true);

  const run = useCallback((next: Filters, nextPage: number, append: boolean) => {
    const id = ++requestId.current;
    startTransition(async () => {
      const res = await searchPropertiesAction({ ...next, page: nextPage });
      if (id !== requestId.current) return; // llego una busqueda mas nueva
      if (!res.ok) {
        setError(true);
        return;
      }
      setError(false);
      setTotal(res.total);
      setPage(nextPage);
      setRows((prev) => (append ? [...prev, ...res.rows] : res.rows));
    });
  }, []);

  // Cada cambio de filtros vuelve a la primera pagina. La primera vez se usan los datos del servidor.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => run(filters, 1, false), 350);
    return () => clearTimeout(t);
  }, [filters, run]);

  // La franja del hero (Venta / Arriendo) filtra esta seccion sin recargar.
  useEffect(() => {
    const onEvent = (e: Event) => {
      const op = (e as CustomEvent<Operation | undefined>).detail;
      setFilters((f) => ({ ...f, operation: op }));
    };
    window.addEventListener(OPERATION_EVENT, onEvent);
    return () => window.removeEventListener(OPERATION_EVENT, onEvent);
  }, []);

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const count = activeCount(filters);
  const hasMore = rows.length < total;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Operación"
          className="border-line shadow-card inline-flex w-fit rounded-full border bg-white p-1"
        >
          {([undefined, ...operations] as (Operation | undefined)[]).map((op) => {
            const active = filters.operation === op;
            return (
              <button
                key={op ?? "todas"}
                type="button"
                aria-pressed={active}
                onClick={() => update({ operation: op })}
                className={`min-h-10 rounded-full px-5 text-sm font-medium transition-all ${
                  active ? "bg-accent text-white shadow-sm" : "text-ink hover:bg-surface-2"
                }`}
              >
                {op ? OPERATION_LABEL[op] : "Todas"}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="orden" className="sr-only">
            Ordenar por
          </label>
          <select
            id="orden"
            value={filters.sort}
            onChange={(e) => update({ sort: e.target.value as PropertySort })}
            className={`${control} w-auto rounded-full pr-8`}
          >
            {(Object.keys(SORT_LABEL) as PropertySort[]).map((s) => (
              <option key={s} value={s}>
                {SORT_LABEL[s]}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-expanded={panelOpen}
            aria-controls={panelId}
            onClick={() => setPanelOpen((o) => !o)}
            className="border-line text-ink hover:border-accent inline-flex min-h-11 items-center gap-2 rounded-full border bg-white px-5 text-sm font-medium shadow-sm transition-colors"
          >
            <LuSlidersHorizontal aria-hidden="true" className="size-4" />
            {panelOpen ? "Ocultar filtros" : "Mostrar filtros"}
            {count > 0 ? (
              <span className="bg-brand-orange flex size-5 items-center justify-center rounded-full text-xs font-semibold text-white">
                {count}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setFilters(EMPTY)}
            className="text-ink hover:border-line inline-flex min-h-11 items-center gap-2 rounded-full border border-transparent px-4 text-sm font-medium transition-colors"
          >
            <LuRotateCcw aria-hidden="true" className="size-4" />
            Limpiar todo
          </button>
        </div>
      </div>

      <div
        id={panelId}
        hidden={!panelOpen}
        className="border-line shadow-card grid gap-4 rounded-[1.75rem] border bg-white p-5 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-tipo" className="text-ink text-sm font-medium">
            Tipo
          </label>
          <select
            id="f-tipo"
            value={filters.type ?? ""}
            onChange={(e) => update({ type: (e.target.value || undefined) as PropertyType })}
            className={control}
          >
            <option value="">Todos</option>
            {propertyTypes.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-comuna" className="text-ink text-sm font-medium">
            Comuna
          </label>
          <select
            id="f-comuna"
            value={filters.communeId ?? ""}
            onChange={(e) => update({ communeId: toNumber(e.target.value) })}
            className={control}
          >
            <option value="">Todas</option>
            {communes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-dorm" className="text-ink text-sm font-medium">
            Dormitorios
          </label>
          <select
            id="f-dorm"
            value={filters.minBedrooms ?? ""}
            onChange={(e) => update({ minBedrooms: toNumber(e.target.value) })}
            className={control}
          >
            <option value="">Cualquiera</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}+
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-moneda" className="text-ink text-sm font-medium">
            Moneda
          </label>
          <select
            id="f-moneda"
            value={filters.currency}
            onChange={(e) => update({ currency: e.target.value as Currency })}
            className={control}
          >
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-desde" className="text-ink text-sm font-medium">
            Precio desde
          </label>
          <input
            id="f-desde"
            type="number"
            min={0}
            inputMode="numeric"
            value={filters.minPrice ?? ""}
            onChange={(e) => update({ minPrice: toNumber(e.target.value) })}
            className={control}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-hasta" className="text-ink text-sm font-medium">
            Precio hasta
          </label>
          <input
            id="f-hasta"
            type="number"
            min={0}
            inputMode="numeric"
            value={filters.maxPrice ?? ""}
            onChange={(e) => update({ maxPrice: toNumber(e.target.value) })}
            className={control}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted flex items-center gap-2 text-sm" aria-live="polite">
          {pending ? <LuLoader aria-hidden="true" className="size-4 animate-spin" /> : null}
          Mostrando {rows.length} de {total} {total === 1 ? "propiedad" : "propiedades"}
        </p>
        <div
          role="group"
          aria-label="Vista"
          className="border-line flex rounded-full border bg-white p-1"
        >
          {(
            [
              ["grid", "Grilla", LuLayoutGrid],
              ["list", "Lista", LuList],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              aria-label={`Vista ${label.toLowerCase()}`}
              onClick={() => setView(v)}
              className={`flex size-9 items-center justify-center rounded-full transition-colors ${
                view === v ? "bg-accent text-white" : "text-ink hover:bg-surface-2"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="bg-danger-soft text-danger rounded-2xl p-4 text-sm">
          No pudimos cargar las propiedades. Inténtalo de nuevo en unos segundos.
        </p>
      ) : null}

      {rows.length === 0 && !pending ? (
        <div className="border-line flex flex-col items-center gap-3 rounded-[1.75rem] border border-dashed bg-white/60 p-12 text-center">
          <LuSearchX aria-hidden="true" className="text-muted size-8" />
          <p className="text-ink font-medium">No encontramos propiedades con esos filtros.</p>
          <button
            type="button"
            onClick={() => setFilters(EMPTY)}
            className="text-accent min-h-11 text-sm font-medium underline-offset-4 hover:underline"
          >
            Ver todas las propiedades
          </button>
        </div>
      ) : (
        <ul
          aria-busy={pending}
          className={`transition-opacity duration-300 ${pending ? "opacity-60" : ""} ${
            view === "list" ? "flex flex-col gap-6" : "grid gap-7 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {rows.map((p) => (
            <PropertyCard key={p.id} property={p} layout={view} />
          ))}
        </ul>
      )}

      {hasMore ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => run(filters, page + 1, true)}
            className="border-accent text-accent hover:bg-accent inline-flex min-h-12 items-center gap-2 rounded-full border bg-white px-8 text-sm font-medium transition-colors hover:text-white disabled:opacity-60"
          >
            {pending ? <LuLoader aria-hidden="true" className="size-4 animate-spin" /> : null}
            Ver más propiedades
          </button>
        </div>
      ) : null}
    </div>
  );
}
