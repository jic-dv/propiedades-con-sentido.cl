"use client";

import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useEffect, useId, useMemo, useState } from "react";
import type { IconType } from "react-icons";
import {
  LuArrowDownUp,
  LuBath,
  LuBedDouble,
  LuCar,
  LuChevronDown,
  LuCoins,
  LuHouse,
  LuLayoutGrid,
  LuList,
  LuMapPin,
  LuMaximize,
  LuRotateCcw,
  LuSearch,
  LuSearchX,
  LuSlidersHorizontal,
  LuSparkles,
  LuTrees,
  LuX,
} from "react-icons/lu";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  currencies,
  formatPrice,
  operations,
  propertyTypes,
  type Operation,
} from "@/features/properties/constants";
import { FEATURE_LABEL, formatArea, type FeatureKey } from "@/features/properties/features";
import {
  EMPTY_FILTERS,
  SORTS,
  activeCount,
  applyFilters,
  countBy,
  countFeatures,
  type Filters,
  type Sort,
} from "./explorer/filter";
import { FEATURE_FALLBACK_ICON, FEATURE_ICON, TYPE_ICON } from "./explorer/icons";
import NumberField from "@/shared/components/ui/number-field";
import { inputClass } from "@/shared/components/ui/input-class";
import Listbox from "@/shared/components/ui/listbox";
import PaginationControls from "@/shared/components/ui/pagination-controls";
import Segmented from "@/shared/components/ui/segmented";
import { useI18n } from "@/lib/i18n/client";
import { Reveal } from "./motion/reveal";
import PropertyCard from "./property-card";
import type { PublicProperty } from "./queries";

/** Evento que otros componentes (franja del hero) disparan para filtrar por operacion. */
export const OPERATION_EVENT = "pcs:operacion";

/** Por defecto se ven 6: las destacadas primero y luego las ultimas publicadas. */
const PAGE_SIZES = [6, 12, 24] as const;
const DEFAULT_PAGE = 6;
const FEATURES_PREVIEW = 6;

const field = `${inputClass} text-sm`;

function Chip({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon?: IconType;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-all ${
        active
          ? "bg-brand-blue-text border-brand-blue text-white shadow-md"
          : count === 0
            ? "border-line text-muted hover:border-brand-blue/40 bg-white"
            : "border-line text-ink hover:border-brand-blue/40 bg-white"
      }`}
    >
      {Icon ? (
        <Icon
          aria-hidden="true"
          className={`icon-hover size-4 ${active ? "text-white" : "text-brand-blue-text"}`}
        />
      ) : null}
      {label}
      {count !== undefined ? (
        <span
          className={`rounded-full px-1.5 text-xs tabular-nums ${
            active ? "bg-black/20" : "bg-surface-2 text-muted"
          }`}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

function Pills({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (v?: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={label} className="grid grid-cols-5 gap-1.5">
      {[undefined, 1, 2, 3, 4].map((n) => {
        const active = value === n;
        return (
          <button
            key={n ?? "todos"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(n)}
            className={`min-h-10 rounded-full border text-sm font-medium transition-colors ${
              active
                ? "bg-brand-blue-text border-brand-blue text-white"
                : "border-line text-ink hover:border-brand-blue/40 bg-white"
            }`}
          >
            {n === undefined ? t("Todo") : `${n}+`}
          </button>
        );
      })}
    </div>
  );
}

function Group({
  icon: Icon,
  title,
  open = false,
  children,
}: {
  icon: IconType;
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(open);
  const panelId = useId();
  return (
    <div className="border-line border-b py-4 last:border-b-0">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((v) => !v)}
        className="text-ink flex min-h-8 w-full items-center gap-2.5 text-left text-sm font-semibold"
      >
        <Icon aria-hidden="true" className="icon-hover text-brand-blue-text size-4" />
        <span className="flex-1">{title}</span>
        <LuChevronDown
          aria-hidden="true"
          className={`text-muted size-4 transition-transform duration-300 ease-out ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.22, ease: "easeOut" },
            }}
            // Margen negativo y relleno para que el halo de foco de los campos no se recorte.
            className="-mx-1 overflow-hidden px-1"
          >
            <div className="pt-3 pb-1">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Range({
  idPrefix,
  min,
  max,
  onChange,
  suffix,
  decimals = 0,
}: {
  idPrefix: string;
  min?: number;
  max?: number;
  onChange: (min?: number, max?: number) => void;
  suffix: string;
  /** Decimales permitidos al escribir (UF y hectareas admiten 2). */
  decimals?: number;
}) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={`${idPrefix}-min`} className="text-muted text-xs">
          {t("Desde")} ({suffix})
        </label>
        <NumberField
          id={`${idPrefix}-min`}
          value={min}
          decimals={decimals}
          onChange={(v) => onChange(v, max)}
          className={field}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={`${idPrefix}-max`} className="text-muted text-xs">
          {t("Hasta")} ({suffix})
        </label>
        <NumberField
          id={`${idPrefix}-max`}
          value={max}
          decimals={decimals}
          onChange={(v) => onChange(min, v)}
          className={field}
        />
      </div>
    </div>
  );
}

export default function PropertyExplorer({ properties }: { properties: PublicProperty[] }) {
  const { t, numberLocale } = useI18n();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [paging, setPaging] = useState({ key: "", page: 1, size: DEFAULT_PAGE });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [allFeatures, setAllFeatures] = useState(false);
  const [landUnit, setLandUnit] = useState<"m2" | "ha">("m2");
  const sidebarId = useId();

  // El texto libre se aplica con prioridad baja: escribir nunca se traba aunque haya muchas tarjetas.
  const q = useDeferredValue(filters.q);
  const effective = useMemo(() => ({ ...filters, q }), [filters, q]);
  const results = useMemo(() => applyFilters(properties, effective), [properties, effective]);

  const key = JSON.stringify(effective);
  // Al cambiar filtros u orden se vuelve a la primera pagina; el tamano elegido se conserva.
  const size = paging.size;
  const pageCount = Math.max(1, Math.ceil(results.length / size));
  const page = Math.min(paging.key === key ? paging.page : 1, pageCount);
  const pageItems = results.slice((page - 1) * size, page * size);

  const opCounts = useMemo(
    () => countBy(properties, effective, "operation", (p) => p.operation),
    [properties, effective],
  );
  const typeCounts = useMemo(
    () => countBy(properties, effective, "type", (p) => p.type),
    [properties, effective],
  );
  const communeCounts = useMemo(
    () => countBy(properties, effective, "commune", (p) => p.commune),
    [properties, effective],
  );
  const featureCounts = useMemo(
    () => countFeatures(properties, effective),
    [properties, effective],
  );

  // Opciones disponibles segun lo publicado (no se ofrece filtrar por algo que no existe).
  const typesAvailable = propertyTypes.filter((ty) => properties.some((p) => p.type === ty));
  const zones = useMemo(() => {
    const byRegion = new Map<string, Set<string>>();
    for (const p of properties) {
      if (!p.commune) continue;
      const region = p.region ?? "Otras";
      byRegion.set(region, (byRegion.get(region) ?? new Set()).add(p.commune));
    }
    return [...byRegion.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "es"))
      .map(([region, set]) => [region, [...set].sort((a, b) => a.localeCompare(b, "es"))] as const);
  }, [properties]);
  const featuresAvailable = useMemo(() => {
    const all = new Map<FeatureKey, number>();
    for (const p of properties) for (const k of p.features) all.set(k, (all.get(k) ?? 0) + 1);
    return [...all.keys()].sort(
      (a, b) =>
        (featureCounts.get(b) ?? 0) - (featureCounts.get(a) ?? 0) ||
        t(FEATURE_LABEL[a]).localeCompare(t(FEATURE_LABEL[b]), numberLocale),
    );
  }, [properties, featureCounts, t, numberLocale]);
  const featuresShown = allFeatures
    ? featuresAvailable
    : featuresAvailable.slice(0, FEATURES_PREVIEW);

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const reset = () => setFilters((f) => ({ ...EMPTY_FILTERS, sort: f.sort }));
  const toggleFeature = (k: FeatureKey) =>
    setFilters((f) => ({
      ...f,
      features: f.features.includes(k) ? f.features.filter((x) => x !== k) : [...f.features, k],
    }));

  // La franja del hero (Venta / Arriendo) filtra esta seccion sin recargar.
  useEffect(() => {
    const onEvent = (e: Event) => {
      const op = (e as CustomEvent<Operation | undefined>).detail;
      setFilters((f) => ({ ...f, operation: op }));
    };
    window.addEventListener(OPERATION_EVENT, onEvent);
    return () => window.removeEventListener(OPERATION_EVENT, onEvent);
  }, []);

  const count = activeCount(filters);
  const ha = landUnit === "ha";
  const toLandUi = (m2?: number) => (m2 === undefined ? undefined : ha ? m2 / 10_000 : m2);
  const fromLandUi = (v?: number) => (v === undefined ? undefined : ha ? v * 10_000 : v);
  const priceLabel = (v: number) => formatPrice(v, filters.currency, numberLocale);

  // Filtros aplicados como fichas que se quitan de a una.
  const applied: { label: string; clear: () => void }[] = [];
  if (filters.q.trim())
    applied.push({ label: `"${filters.q.trim()}"`, clear: () => update({ q: "" }) });
  if (filters.operation)
    applied.push({
      label: t(OPERATION_LABEL[filters.operation]),
      clear: () => update({ operation: undefined }),
    });
  if (filters.type)
    applied.push({ label: t(TYPE_LABEL[filters.type]), clear: () => update({ type: undefined }) });
  if (filters.commune)
    applied.push({ label: filters.commune, clear: () => update({ commune: undefined }) });
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined)
    applied.push({
      label: [
        filters.minPrice !== undefined ? `${t("desde")} ${priceLabel(filters.minPrice)}` : "",
        filters.maxPrice !== undefined ? `${t("hasta")} ${priceLabel(filters.maxPrice)}` : "",
      ]
        .filter(Boolean)
        .join(" "),
      clear: () => update({ minPrice: undefined, maxPrice: undefined }),
    });
  for (const [k, label] of [
    ["bedrooms", "dorm."],
    ["bathrooms", "baños"],
    ["parking", "est."],
  ] as const) {
    const v = filters[k];
    if (v !== undefined)
      applied.push({ label: `${v}+ ${t(label)}`, clear: () => update({ [k]: undefined }) });
  }
  if (filters.builtMin !== undefined || filters.builtMax !== undefined)
    applied.push({
      label: `${t("Construida")} ${filters.builtMin ?? 0}-${filters.builtMax ?? "..."} m²`,
      clear: () => update({ builtMin: undefined, builtMax: undefined }),
    });
  if (filters.landMin !== undefined || filters.landMax !== undefined)
    applied.push({
      label: `${t("Terreno")} ${filters.landMin !== undefined ? formatArea(filters.landMin) : "0"} - ${
        filters.landMax !== undefined ? formatArea(filters.landMax) : "..."
      }`,
      clear: () => update({ landMin: undefined, landMax: undefined }),
    });
  for (const k of filters.features)
    applied.push({ label: t(FEATURE_LABEL[k]), clear: () => toggleFeature(k) });

  return (
    <div className="flex flex-col gap-8">
      {/* Buscador principal */}
      <Reveal className="relative z-20">
        <div className="border-line shadow-card relative flex flex-col gap-5 rounded-[2rem] border bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="lg:w-56 lg:shrink-0">
              <p className="font-display text-ink text-2xl leading-tight">
                {t("Busca tu propiedad")}
              </p>
              <p className="text-muted text-sm" aria-live="polite">
                <span className="text-ink font-semibold tabular-nums">{results.length}</span>{" "}
                {results.length === 1 ? t("propiedad encontrada") : t("propiedades encontradas")}
              </p>
            </div>
            <div className="relative flex-1">
              <label htmlFor="buscar-propiedades" className="sr-only">
                {t("Buscar propiedades")}
              </label>
              <LuSearch
                aria-hidden="true"
                className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
              />
              <input
                id="buscar-propiedades"
                type="search"
                value={filters.q}
                onChange={(e) => update({ q: e.target.value.slice(0, 120) })}
                placeholder={t("Comuna, piscina, 3 dormitorios...")}
                autoComplete="off"
                className={`${inputClass} bg-surface/60 min-h-12 rounded-full! pr-4 pl-12 text-sm focus:bg-white`}
              />
            </div>
            <div
              role="group"
              aria-label={t("Vista")}
              className="border-line bg-surface flex w-fit rounded-full border p-1"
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
                  onClick={() => setView(v)}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                    view === v
                      ? "bg-brand-blue-text text-white shadow-sm"
                      : "text-ink hover:bg-white"
                  }`}
                >
                  <Icon aria-hidden="true" className="icon-hover size-4" />
                  {t(label)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div role="group" aria-label={t("Operación")} className="flex flex-wrap gap-2">
              <Chip
                active={!filters.operation}
                onClick={() => update({ operation: undefined })}
                icon={LuSparkles}
                label={t("Todas")}
                count={[...opCounts.values()].reduce((a, b) => a + b, 0)}
              />
              {operations.map((op) => (
                <Chip
                  key={op}
                  active={filters.operation === op}
                  onClick={() => update({ operation: filters.operation === op ? undefined : op })}
                  label={t(OPERATION_LABEL[op])}
                  count={opCounts.get(op) ?? 0}
                />
              ))}
            </div>
            {/* En pantallas medianas y pequenas: una fila por selector, cada uno al 100 %. */}
            <div className="grid grid-cols-1 gap-2 md:flex">
              <Listbox
                label={t("Zona")}
                icon={LuMapPin}
                value={filters.commune ?? ""}
                onChange={(v) => update({ commune: v || undefined })}
                align="right"
                className="w-full min-w-0 md:w-56"
                options={[
                  { value: "", label: t("Todas las zonas"), short: t("Todas") },
                  ...zones.flatMap(([region, communes]) =>
                    communes.map((c) => ({
                      value: c,
                      label: c,
                      group: region,
                      count: communeCounts.get(c) ?? 0,
                    })),
                  ),
                ]}
              />
              <Listbox
                label={t("Ordenar por")}
                icon={LuArrowDownUp}
                value={filters.sort}
                onChange={(v) => update({ sort: v as Sort })}
                align="right"
                className="w-full min-w-0 md:w-56"
                options={(Object.keys(SORTS) as Sort[]).map((s) => ({
                  value: s,
                  label: t(SORTS[s]),
                }))}
              />
            </div>
          </div>

          {typesAvailable.length > 1 ? (
            <div
              role="group"
              aria-label={t("Tipo de propiedad")}
              className="border-line flex flex-wrap gap-2 border-t pt-5"
            >
              <Chip
                active={!filters.type}
                onClick={() => update({ type: undefined })}
                icon={LuLayoutGrid}
                label={t("Todos")}
              />
              {typesAvailable.map((ty) => (
                <Chip
                  key={ty}
                  active={filters.type === ty}
                  onClick={() => update({ type: filters.type === ty ? undefined : ty })}
                  icon={TYPE_ICON[ty]}
                  label={t(TYPE_LABEL[ty])}
                  count={typeCounts.get(ty) ?? 0}
                />
              ))}
            </div>
          ) : null}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Filtros avanzados: ancho fijo, no cambia al elegir filtros */}
        <div className="flex min-w-0 flex-col gap-3 lg:w-[18rem]">
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls={sidebarId}
            onClick={() => setMobileOpen((o) => !o)}
            className="border-line text-ink shadow-card inline-flex min-h-12 items-center justify-center gap-2 rounded-full border bg-white px-5 text-sm font-medium lg:hidden"
          >
            <LuSlidersHorizontal aria-hidden="true" className="size-4" />
            {mobileOpen ? t("Ocultar filtros avanzados") : t("Filtros avanzados")}
            {count > 0 ? (
              <span className="bg-accent flex size-5 items-center justify-center rounded-full text-xs font-semibold text-white">
                {count}
              </span>
            ) : null}
          </button>
          <aside
            id={sidebarId}
            aria-label={t("Filtros avanzados")}
            className={`border-line shadow-card w-full min-w-0 flex-col self-start rounded-[1.75rem] border bg-white lg:flex ${
              mobileOpen ? "flex" : "hidden"
            }`}
          >
            <div className="border-line flex items-center justify-between gap-3 border-b px-5 py-4">
              <p className="text-ink flex items-center gap-2 font-semibold">
                <LuSlidersHorizontal
                  aria-hidden="true"
                  className="icon-hover text-brand-blue-text size-4"
                />
                {t("Filtros avanzados")}
              </p>
              {count > 0 ? (
                <button
                  type="button"
                  onClick={reset}
                  className="text-brand-blue-text min-h-8 text-xs font-medium underline-offset-4 hover:underline"
                >
                  {t("Limpiar")}
                </button>
              ) : null}
            </div>
            <div className="px-5 pb-2">
              <Group icon={LuBedDouble} title={t("Dormitorios")} open>
                <Pills
                  label={t("Dormitorios")}
                  value={filters.bedrooms}
                  onChange={(v) => update({ bedrooms: v })}
                />
              </Group>
              <Group icon={LuBath} title={t("Baños")} open>
                <Pills
                  label={t("Baños")}
                  value={filters.bathrooms}
                  onChange={(v) => update({ bathrooms: v })}
                />
              </Group>
              <Group icon={LuCar} title={t("Estacionamientos")}>
                <Pills
                  label={t("Estacionamientos")}
                  value={filters.parking}
                  onChange={(v) => update({ parking: v })}
                />
              </Group>
              <Group icon={LuCoins} title={t("Precio")}>
                <div className="flex flex-col gap-2">
                  <Segmented
                    label={t("Moneda")}
                    value={filters.currency}
                    onChange={(c) => update({ currency: c })}
                    options={currencies.map((c) => ({ value: c, label: c }))}
                  />
                  <Range
                    idPrefix="f-precio"
                    min={filters.minPrice}
                    max={filters.maxPrice}
                    suffix={filters.currency}
                    decimals={filters.currency === "UF" ? 2 : 0}
                    onChange={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
                  />
                </div>
              </Group>
              <Group icon={LuHouse} title={t("Superficie construida")}>
                <Range
                  idPrefix="f-construida"
                  min={filters.builtMin}
                  max={filters.builtMax}
                  suffix="m²"
                  onChange={(builtMin, builtMax) => update({ builtMin, builtMax })}
                />
              </Group>
              <Group icon={LuMaximize} title={t("Superficie de terreno")}>
                <div className="flex flex-col gap-2">
                  <Segmented
                    label={t("Unidad de superficie")}
                    value={landUnit}
                    onChange={setLandUnit}
                    options={[
                      { value: "m2", label: "m²" },
                      { value: "ha", label: t("Hectáreas") },
                    ]}
                  />
                  <Range
                    idPrefix="f-terreno"
                    min={toLandUi(filters.landMin)}
                    max={toLandUi(filters.landMax)}
                    suffix={ha ? "ha" : "m²"}
                    decimals={ha ? 2 : 0}
                    onChange={(a, b) => update({ landMin: fromLandUi(a), landMax: fromLandUi(b) })}
                  />
                </div>
              </Group>
              {featuresAvailable.length ? (
                <Group icon={LuTrees} title={t("Características")} open>
                  <ul className="flex flex-col gap-0.5">
                    {featuresShown.map((k) => {
                      const Icon = FEATURE_ICON[k] ?? FEATURE_FALLBACK_ICON;
                      const n = featureCounts.get(k) ?? 0;
                      return (
                        <li key={k}>
                          <label className="hover:bg-surface flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 text-sm">
                            <input
                              type="checkbox"
                              checked={filters.features.includes(k)}
                              onChange={() => toggleFeature(k)}
                              className="size-[1.125rem]"
                            />
                            <Icon
                              aria-hidden="true"
                              className="icon-hover text-brand-blue-text size-4"
                            />
                            <span className="text-ink flex-1">{t(FEATURE_LABEL[k])}</span>
                            <span className="text-muted text-xs tabular-nums">{n}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  {featuresAvailable.length > FEATURES_PREVIEW ? (
                    <button
                      type="button"
                      onClick={() => setAllFeatures((v) => !v)}
                      className="text-brand-blue-text mt-1 inline-flex min-h-9 items-center gap-1 text-sm font-medium"
                    >
                      {allFeatures
                        ? t("Ver menos")
                        : t("Ver {n} más", { n: featuresAvailable.length - FEATURES_PREVIEW })}
                      <LuChevronDown
                        aria-hidden="true"
                        className={`size-4 transition-transform ${allFeatures ? "rotate-180" : ""}`}
                      />
                    </button>
                  ) : null}
                </Group>
              ) : null}
            </div>
          </aside>
        </div>

        {/* Resultados */}
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex min-h-10 flex-wrap items-center gap-2">
            {applied.length ? (
              <>
                <ul className="flex flex-wrap gap-2" aria-label={t("Filtros aplicados")}>
                  {applied.map((a) => (
                    <li key={a.label}>
                      <button
                        type="button"
                        onClick={a.clear}
                        aria-label={t("Quitar filtro {label}", { label: a.label })}
                        className="bg-accent-soft text-ink hover:bg-accent inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors hover:text-white"
                      >
                        {a.label}
                        <LuX aria-hidden="true" className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={reset}
                  className="text-ink hover:text-brand-blue-text inline-flex min-h-9 items-center gap-1.5 px-2 text-xs font-medium"
                >
                  <LuRotateCcw aria-hidden="true" className="size-3.5" />
                  {t("Limpiar todo")}
                </button>
              </>
            ) : (
              <p className="text-muted text-sm">{t("Sin filtros aplicados")}</p>
            )}
          </div>

          {results.length === 0 ? (
            <div className="border-line flex flex-col items-center gap-3 rounded-[1.75rem] border border-dashed bg-white/60 p-12 text-center">
              <LuSearchX aria-hidden="true" className="text-muted size-8" />
              <p className="text-ink font-medium">
                {t("No encontramos propiedades con esos filtros.")}
              </p>
              <p className="text-muted max-w-sm text-sm">
                {t(
                  "Prueba quitando alguno o escríbenos: muchas propiedades llegan antes de publicarse.",
                )}
              </p>
              <button
                type="button"
                onClick={reset}
                className="text-brand-blue-text min-h-11 text-sm font-medium underline-offset-4 hover:underline"
              >
                {t("Ver todas las propiedades")}
              </button>
            </div>
          ) : (
            <ul
              className={
                view === "list" ? "flex flex-col gap-6" : "grid grid-cols-1 gap-6 sm:grid-cols-2"
              }
            >
              {pageItems.map((p, i) => (
                <PropertyCard key={p.id} property={p} layout={view} delay={(i % 2) * 0.08} />
              ))}
            </ul>
          )}

          <PaginationControls
            page={page}
            total={results.length}
            pageSize={size}
            sizes={PAGE_SIZES}
            onPage={(n) => {
              setPaging({ key, page: n, size });
              document.getElementById("propiedades")?.scrollIntoView({ behavior: "smooth" });
            }}
            onSize={(n) => setPaging({ key, page: 1, size: n })}
          />
        </div>
      </div>
    </div>
  );
}
