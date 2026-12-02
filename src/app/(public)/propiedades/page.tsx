import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import Link from "next/link";
import {
  OPERATION_LABEL,
  currencies,
  TYPE_LABEL,
  operations,
  propertyTypes,
} from "@/features/properties/constants";
import PropertyCard from "@/features/public/property-card";
import { PUBLIC_PAGE_SIZE, listCommunes, listProperties } from "@/features/public/queries";
import Pagination from "@/shared/components/ui/pagination";
import { buildHref, firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = {
  title: "Propiedades en venta y arriendo",
  description: "Casas, departamentos, terrenos y más. Filtra por operación, tipo y comuna.",
  alternates: { canonical: "/propiedades" },
};

const BASE = "/propiedades";
const selectClass =
  "border-line focus:border-accent min-h-11 w-full rounded-xl border bg-white px-3 shadow-sm";

const paramsSchema = z.object({
  operacion: z.enum(operations).optional().catch(undefined),
  tipo: z.enum(propertyTypes).optional().catch(undefined),
  comuna: z.coerce.number().int().positive().optional().catch(undefined),
  moneda: z.enum(currencies).optional().catch(undefined),
  desde: z.coerce.number().min(0).max(99_999_999_999).optional().catch(undefined),
  hasta: z.coerce.number().min(0).max(99_999_999_999).optional().catch(undefined),
  dormitorios: z.coerce.number().int().min(1).max(10).optional().catch(undefined),
  vista: z.enum(["grilla", "lista"]).catch("grilla"),
  pagina: z.coerce.number().int().min(1).max(1000).catch(1),
});

async function Results({
  searchParams,
}: {
  searchParams: PageProps<"/propiedades">["searchParams"];
}) {
  const raw = await searchParams;
  const f = paramsSchema.parse({
    operacion: firstParam(raw.operacion),
    tipo: firstParam(raw.tipo),
    comuna: firstParam(raw.comuna),
    moneda: firstParam(raw.moneda),
    desde: firstParam(raw.desde) || undefined,
    hasta: firstParam(raw.hasta) || undefined,
    dormitorios: firstParam(raw.dormitorios) || undefined,
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const [{ rows, total }, communes] = await Promise.all([
    listProperties({
      operation: f.operacion,
      type: f.tipo,
      communeId: f.comuna,
      currency: f.moneda ?? "CLP",
      minPrice: f.desde,
      maxPrice: f.hasta,
      minBedrooms: f.dormitorios,
      page: f.pagina,
    }),
    listCommunes(),
  ]);
  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, {
      operacion: f.operacion,
      tipo: f.tipo,
      comuna: f.comuna,
      moneda: f.moneda,
      desde: f.desde,
      hasta: f.hasta,
      dormitorios: f.dormitorios,
      vista: f.vista === "lista" ? "lista" : undefined,
      pagina: f.pagina,
      ...extra,
    });

  return (
    <>
      <form
        action={BASE}
        className="border-line shadow-card grid gap-4 rounded-3xl border bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="operacion" className="text-sm font-medium">
            Operación
          </label>
          <select
            id="operacion"
            name="operacion"
            defaultValue={f.operacion ?? ""}
            className={selectClass}
          >
            <option value="">Todas</option>
            {operations.map((o) => (
              <option key={o} value={o}>
                {OPERATION_LABEL[o]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tipo" className="text-sm font-medium">
            Tipo
          </label>
          <select id="tipo" name="tipo" defaultValue={f.tipo ?? ""} className={selectClass}>
            <option value="">Todos</option>
            {propertyTypes.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="comuna" className="text-sm font-medium">
            Comuna
          </label>
          <select id="comuna" name="comuna" defaultValue={f.comuna ?? ""} className={selectClass}>
            <option value="">Todas</option>
            {communes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="dormitorios" className="text-sm font-medium">
            Dormitorios (mínimo)
          </label>
          <select
            id="dormitorios"
            name="dormitorios"
            defaultValue={f.dormitorios ?? ""}
            className={selectClass}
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
          <label htmlFor="moneda" className="text-sm font-medium">
            Moneda del precio
          </label>
          <select
            id="moneda"
            name="moneda"
            defaultValue={f.moneda ?? "CLP"}
            className={selectClass}
          >
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="desde" className="text-sm font-medium">
            Precio desde
          </label>
          <input
            id="desde"
            name="desde"
            type="number"
            min={0}
            inputMode="decimal"
            defaultValue={f.desde ?? ""}
            className={selectClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="hasta" className="text-sm font-medium">
            Precio hasta
          </label>
          <input
            id="hasta"
            name="hasta"
            type="number"
            min={0}
            inputMode="decimal"
            defaultValue={f.hasta ?? ""}
            className={selectClass}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            className="bg-accent inline-flex min-h-11 items-center justify-center rounded-full px-7 text-sm font-medium text-white transition-all hover:brightness-125"
          >
            Filtrar
          </button>
          <Link
            href={BASE}
            className="text-muted inline-flex min-h-11 items-center px-3 text-sm underline-offset-4 hover:underline"
          >
            Limpiar filtros
          </Link>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-sm" aria-live="polite">
          {total} {total === 1 ? "propiedad" : "propiedades"}
        </p>
        <nav
          aria-label="Vista"
          className="border-line flex rounded-full border bg-white p-1 text-sm"
        >
          {(["grilla", "lista"] as const).map((v) => (
            <Link
              key={v}
              href={href({ vista: v === "lista" ? "lista" : undefined, pagina: 1 })}
              aria-current={f.vista === v ? "true" : undefined}
              className={`inline-flex min-h-9 items-center rounded-full px-4 font-medium ${f.vista === v ? "bg-accent text-white" : "text-ink hover:bg-surface-2"}`}
            >
              {v === "grilla" ? "Grilla" : "Lista"}
            </Link>
          ))}
        </nav>
      </div>

      {rows.length === 0 ? (
        <p className="border-line text-muted rounded-lg border border-dashed p-10 text-center">
          No encontramos propiedades con esos filtros.
        </p>
      ) : (
        <ul
          className={
            f.vista === "lista" ? "flex flex-col gap-5" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {rows.map((p) => (
            <PropertyCard key={p.id} property={p} layout={f.vista === "lista" ? "list" : "grid"} />
          ))}
        </ul>
      )}

      <Pagination
        page={f.pagina}
        total={total}
        pageSize={PUBLIC_PAGE_SIZE}
        hrefFor={(p) => href({ pagina: p })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/propiedades">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase">
          Propiedades
        </p>
        <h1 className="font-display text-ink text-4xl font-medium">
          Encuentra tu próxima propiedad
        </h1>
      </header>
      <Suspense fallback={<p className="text-muted">Cargando propiedades...</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
