import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LuClipboardCheck } from "react-icons/lu";
import { z } from "zod";
import { longDate, shortTime } from "@/features/visit-orders/format";
import { listPropertyVisitOrders } from "@/features/visit-orders/queries";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import { inputClass } from "@/shared/components/ui/input-class";
import PageHeader from "@/shared/components/ui/page-header";
import { TableSkeleton } from "@/shared/components/ui/skeleton";
import { firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Historial de órdenes de visita" };

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));

type Props = PageProps<"/panel/propiedades/[id]/ordenes-visita">;

async function Content({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await requirePermission("properties.create");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const q = (firstParam((await searchParams).q) ?? "").trim().slice(0, 80);

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select("id, title")
    .eq("id", id.data)
    .is("deleted_at", null)
    .maybeSingle();
  if (!p) notFound();

  const all = await listPropertyVisitOrders(p.id);
  // Busca en el codigo, el visitante, su telefono y correo, el ejecutivo, el lugar y las fechas ya formateadas.
  const needle = fold(q);
  const rows = needle
    ? all.filter((r) =>
        fold(
          [
            r.code,
            r.clientName,
            r.clientPhone,
            r.clientEmail,
            r.executiveName,
            r.meetingNote,
            r.visitDate,
            longDate(r.visitDate),
          ].join(" "),
        ).includes(needle),
      )
    : all;
  const base = `/panel/propiedades/${p.id}/ordenes-visita`;

  return (
    <>
      <PageHeader
        back={{ href: "/panel/propiedades", label: "Volver a propiedades" }}
        title="Historial de órdenes de visita"
        description={p.title}
        actions={
          <Link
            href={`/panel/propiedades/${p.id}/orden-visita`}
            className={buttonClasses("primary")}
          >
            <LuClipboardCheck aria-hidden="true" className="size-4" />
            Generar orden de visita
          </Link>
        }
      />
      <form action={base} className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar orden
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={80}
            placeholder="Ej: JCPCS00100, nombre, correo o ejecutivo"
            className={`${inputClass} w-80 max-w-full`}
          />
        </div>
        <FilterButton />
        {q ? (
          <Link
            href={base}
            className="text-brand-blue-text min-h-11 content-center text-sm underline"
          >
            Limpiar búsqueda
          </Link>
        ) : null}
      </form>

      <p className="text-muted mt-4 text-sm" role="status">
        {rows.length === all.length
          ? `${all.length} ${all.length === 1 ? "orden emitida" : "órdenes emitidas"}`
          : `${rows.length} de ${all.length} órdenes`}
      </p>

      {!rows.length ? (
        <p className="border-line text-muted mt-3 rounded-2xl border border-dashed p-8 text-center">
          {q
            ? "No hay órdenes que coincidan con la búsqueda."
            : "Aún no se ha emitido ninguna orden de visita para esta propiedad."}
        </p>
      ) : (
        <div className="border-line shadow-card mt-3 overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Órdenes de visita emitidas para {p.title}</caption>
            <thead className="bg-accent text-white">
              <tr>
                {["Código", "Visitante", "Ejecutivo", "Visita", "Vence", "Emitida"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-line hover:bg-accent-soft/60 border-t align-top transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap">
                    {r.code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{r.clientName}</span>
                      {r.clientPhone ? (
                        <span className="text-muted text-xs">{r.clientPhone}</span>
                      ) : null}
                      {r.clientEmail ? (
                        <span className="text-muted text-xs">{r.clientEmail}</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">{r.executiveName}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="whitespace-nowrap">
                        {longDate(r.visitDate)}
                        {r.visitTime ? ` · ${shortTime(r.visitTime)} h` : ""}
                      </span>
                      {r.meetingNote ? (
                        <span className="text-muted text-xs">{r.meetingNote}</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{longDate(r.validUntil)}</td>
                  <td className="text-muted px-4 py-3 whitespace-nowrap">
                    {dateTime(r.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Content params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
