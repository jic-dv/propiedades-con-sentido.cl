import type { Metadata } from "next";
import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import {
  STATUS_LABEL,
  STATUS_TONE,
  TYPE_LABEL,
  OPERATION_LABEL,
  formatPrice,
  propertyStatuses,
} from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { PAGE_SIZE, buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Propiedades" };

const BASE = "/panel/propiedades";

async function PropertyList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/propiedades">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "properties.manage_all");
  if (!all && !can(user, "properties.create")) {
    return <FormMessage ok={false} message="No tienes acceso a propiedades." />;
  }

  const raw = await searchParams;
  const { q, vista, pagina } = listParamsSchema.parse({
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(propertyStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const corredor = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.corredor))
    : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select(
      "id, title, status, operation, type, price, currency, updated_at, owner:profiles!properties_owner_id_fkey(first_name, last_name), cover:property_images(storage_key, width, height)",
      { count: "exact" },
    )
    .is("deleted_at", null)
    .eq("cover.position", 0)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE - 1);
  // Sin manage_all la RLS ya limita a las propias; el filtro explicito evita depender de eso para la UI.
  if (!all) query = query.eq("owner_id", user.id);
  if (corredor) query = query.eq("owner_id", corredor);
  if (estado) query = query.eq("status", estado);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data: rows, count } = await query;

  const brokers = all
    ? ((
        await supabase
          .from("profiles")
          .select("id, first_name, last_name")
          .eq("status", "active")
          .order("first_name")
      ).data ?? [])
    : [];

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, corredor, vista, pagina, ...extra });
  const ownerName = (r: NonNullable<typeof rows>[number]) =>
    r.owner ? `${r.owner.first_name} ${r.owner.last_name}` : "-";

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="vista" value={vista} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Título"
            className="border-muted min-h-11 rounded-lg border bg-white px-3"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="estado" className="text-sm font-medium">
            Estado
          </label>
          <select
            id="estado"
            name="estado"
            defaultValue={estado ?? ""}
            className="border-muted min-h-11 rounded-lg border bg-white px-3"
          >
            <option value="">Todos</option>
            {propertyStatuses.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        {all ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="corredor" className="text-sm font-medium">
              Corredor
            </label>
            <select
              id="corredor"
              name="corredor"
              defaultValue={corredor ?? ""}
              className="border-muted min-h-11 rounded-lg border bg-white px-3"
            >
              <option value="">Todos</option>
              {brokers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.first_name} {b.last_name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <button type="submit" className={buttonClasses("secondary")}>
          Filtrar
        </button>
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {!rows?.length ? (
        <p className="border-line text-muted rounded-lg border border-dashed p-8 text-center">
          No hay propiedades con estos filtros.
        </p>
      ) : vista === "tabla" ? (
        <div className="border-line overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Propiedades</caption>
            <thead className="bg-surface-2 text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Propiedad
                </th>
                {all ? (
                  <th scope="col" className="px-4 py-3 font-medium">
                    Corredor
                  </th>
                ) : null}
                <th scope="col" className="px-4 py-3 font-medium">
                  Precio
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const cover = r.cover[0];
                return (
                  <tr key={r.id} className="border-line border-t">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cover ? (
                          <PropertyImage
                            prefix={cover.storage_key}
                            variant="thumb"
                            alt=""
                            width={56}
                            height={42}
                            className="h-[42px] w-14 rounded object-cover"
                          />
                        ) : (
                          <span className="bg-surface-2 h-[42px] w-14 rounded" aria-hidden />
                        )}
                        <div>
                          <Link href={`${BASE}/${r.id}`} className="font-medium underline">
                            {r.title}
                          </Link>
                          <p className="text-muted">
                            {TYPE_LABEL[r.type]} en {OPERATION_LABEL[r.operation].toLowerCase()}
                          </p>
                        </div>
                      </div>
                    </td>
                    {all ? <td className="px-4 py-3">{ownerName(r)}</td> : null}
                    <td className="px-4 py-3">{formatPrice(r.price, r.currency)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => {
            const cover = r.cover[0];
            return (
              <li
                key={r.id}
                className="border-line shadow-card overflow-hidden rounded-xl border bg-white"
              >
                {cover ? (
                  <PropertyImage
                    prefix={cover.storage_key}
                    variant="thumb"
                    alt=""
                    width={cover.width ?? 480}
                    height={cover.height ?? 320}
                    className="aspect-[3/2] w-full object-cover"
                  />
                ) : (
                  <div className="bg-surface-2 text-muted flex aspect-[3/2] items-center justify-center text-sm">
                    Sin imágenes
                  </div>
                )}
                <div className="flex flex-col gap-1 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`${BASE}/${r.id}`} className="font-medium underline">
                      {r.title}
                    </Link>
                    <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                  </div>
                  <p className="text-sm">{formatPrice(r.price, r.currency)}</p>
                  {all ? <p className="text-muted text-sm">{ownerName(r)}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        page={pagina}
        total={count ?? 0}
        pageSize={PAGE_SIZE}
        hrefFor={(p) => href({ pagina: p })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/propiedades">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Propiedades"
        description="Administra las propiedades que se muestran en la web."
        actions={
          <Link href={`${BASE}/nueva`} className={buttonClasses("primary")}>
            <LuPlus aria-hidden="true" className="size-4" />
            Nueva propiedad
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted">Cargando propiedades...</p>}>
        <PropertyList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
