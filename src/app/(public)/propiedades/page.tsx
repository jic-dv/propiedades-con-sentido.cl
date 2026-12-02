import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  operations,
  propertyTypes,
} from "@/features/properties/constants";
import PropertyCard from "@/features/public/property-card";
import { PUBLIC_PAGE_SIZE, listCommunes, listProperties } from "@/features/public/queries";
import { buttonClasses } from "@/shared/components/ui/button";
import Pagination from "@/shared/components/ui/pagination";
import { buildHref, firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = {
  title: "Propiedades en venta y arriendo",
  description: "Casas, departamentos, terrenos y más. Filtra por operación, tipo y comuna.",
  alternates: { canonical: "/propiedades" },
};

const BASE = "/propiedades";
const selectClass = "border-muted min-h-11 rounded-lg border bg-white px-3";

const paramsSchema = z.object({
  operacion: z.enum(operations).optional().catch(undefined),
  tipo: z.enum(propertyTypes).optional().catch(undefined),
  comuna: z.coerce.number().int().positive().optional().catch(undefined),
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
    pagina: firstParam(raw.pagina),
  });
  const [{ rows, total }, communes] = await Promise.all([
    listProperties({ operation: f.operacion, type: f.tipo, communeId: f.comuna, page: f.pagina }),
    listCommunes(),
  ]);
  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, {
      operacion: f.operacion,
      tipo: f.tipo,
      comuna: f.comuna,
      pagina: f.pagina,
      ...extra,
    });

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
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
        <button type="submit" className={buttonClasses("primary")}>
          Filtrar
        </button>
      </form>

      <p className="text-muted text-sm" aria-live="polite">
        {total} {total === 1 ? "propiedad" : "propiedades"}
      </p>

      {rows.length === 0 ? (
        <p className="border-line text-muted rounded-lg border border-dashed p-10 text-center">
          No encontramos propiedades con esos filtros.
        </p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <PropertyCard key={p.id} property={p} />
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
      <h1 className="text-3xl font-semibold">Propiedades</h1>
      <Suspense fallback={<p className="text-muted">Cargando propiedades...</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
