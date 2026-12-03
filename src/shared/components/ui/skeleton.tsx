import type { ReactNode } from "react";

/** Bloque base: una pieza gris que respira mientras llega el contenido (sin animacion si se prefiere menos movimiento). */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`bg-line/70 block animate-pulse rounded-lg motion-reduce:animate-none ${className}`}
    />
  );
}

/** Contenedor accesible: anuncia la carga una sola vez y marca la region como ocupada. */
function Region({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const CARD = "border-line shadow-card rounded-2xl border bg-white";

/** Barra de filtros: etiqueta + campo repetidos. */
function FiltersBar({ fields = 3 }: { fields?: number }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-11 w-40 rounded-full" />
        </div>
      ))}
      <Skeleton className="h-11 w-24 rounded-full" />
    </div>
  );
}

function PaginationBar() {
  return (
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-11 w-40 rounded-full" />
      <Skeleton className="h-10 w-64 rounded-full" />
    </div>
  );
}

/** Tabla del CRM: cabecera azul y filas con avatar, texto y acciones. */
export function TableSkeleton({ rows = 6, label = "Cargando" }: { rows?: number; label?: string }) {
  return (
    <Region label={label} className="flex flex-col gap-5">
      <FiltersBar />
      <div className={`${CARD} overflow-hidden`}>
        <div className="bg-accent/90 h-11" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="border-line flex items-center gap-4 border-t px-4 py-3.5">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/5" />
            </div>
            <Skeleton className="hidden h-4 w-28 sm:block" />
            <Skeleton className="hidden h-6 w-20 rounded-full md:block" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        ))}
      </div>
      <PaginationBar />
    </Region>
  );
}

/** Lista simple de filas (actividad, roles, contenidos). */
export function RowsSkeleton({ rows = 6, label = "Cargando" }: { rows?: number; label?: string }) {
  return (
    <Region label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${CARD} flex items-center gap-4 p-4`}>
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </Region>
  );
}

/** Listado de propiedades en tarjetas: foto, titulo, precio, chips y franja inferior. */
export function PropertyListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Region label="Cargando propiedades" className="flex flex-col gap-5">
      <FiltersBar />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${CARD} flex flex-col gap-3 rounded-3xl p-4`}>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="aspect-[4/3] w-full shrink-0 rounded-2xl sm:w-56" />
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-8 w-48" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-28" />
              </div>
            </div>
          </div>
          <Skeleton className="h-11 w-full rounded-2xl" />
        </div>
      ))}
      <PaginationBar />
    </Region>
  );
}

/** Mensajes: avatar con nombre y fecha, propiedad circular, texto y botones de respuesta. */
export function MessageListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Region label="Cargando mensajes" className="flex flex-col gap-5">
      <FiltersBar />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${CARD} flex flex-col gap-4 p-5`}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          <Skeleton className="h-[4.5rem] w-72 max-w-full rounded-full" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-48 rounded-full" />
            <Skeleton className="h-10 w-44 rounded-full" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>
        </div>
      ))}
    </Region>
  );
}

/** Resumen: pestanas, tarjetas de cifras y graficos. */
export function StatsSkeleton() {
  return (
    <Region label="Cargando estadísticas" className="flex flex-col gap-6">
      <div className="flex gap-2">
        <Skeleton className="h-11 w-32 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`${CARD} flex flex-col gap-2 p-5`}>
            <Skeleton className="h-9 w-16" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </Region>
  );
}

/** Formulario o asistente: pasos arriba y bloques de campos. */
export function FormSkeleton({ label = "Cargando formulario" }: { label?: string }) {
  return (
    <Region label={label} className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-1/5 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 2 }, (_, g) => (
        <div key={g} className={`${CARD} flex flex-col gap-5 rounded-3xl p-6`}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-2xl" />
            <Skeleton className="h-5 w-48" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Region>
  );
}

/** Detalle de un registro: cabecera, datos principales y bloques secundarios. */
export function DetailSkeleton({ label = "Cargando detalle" }: { label?: string }) {
  return (
    <Region label={label} className="flex flex-col gap-6">
      <div className={`${CARD} flex items-center gap-4 p-5`}>
        <Skeleton className="size-16 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={`${CARD} flex flex-col gap-2 p-5`}>
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="h-56 rounded-2xl" />
    </Region>
  );
}

/** Ficha publica de una propiedad: galeria, titulo y bloque de precio. */
export function PublicDetailSkeleton() {
  return (
    <Region
      label="Cargando propiedad"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8"
    >
      <Skeleton className="aspect-[16/8] w-full rounded-[2rem]" />
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="h-80 rounded-[2rem]" />
      </div>
    </Region>
  );
}
