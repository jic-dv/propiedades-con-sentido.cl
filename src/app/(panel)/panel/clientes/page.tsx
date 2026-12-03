import { TableSkeleton } from "@/shared/components/ui/skeleton";
import { inputClass } from "@/shared/components/ui/input-class";
import type { Metadata } from "next";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { formatPhoneDisplay, phoneDigits } from "@/shared/lib/phone";
import { LuExternalLink, LuPlus } from "react-icons/lu";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import {
  CLIENT_STATUS_LABEL,
  CLIENT_STATUS_TONE,
  SOURCE_LABEL,
  clientStatuses,
} from "@/features/clients/constants";
import { PropertyCell } from "@/features/requests/property-cell";
import ClientRowActions from "@/features/clients/client-row-actions";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Clientes" };

const BASE = "/panel/clientes";

/** Origen del cliente: si consulto por una propiedad publicada, enlaza a su pagina publica. */
function Origin({
  source,
  property,
}: {
  source: keyof typeof SOURCE_LABEL;
  property: { slug: string; status: string } | null;
}) {
  if (property?.status === "publicada") {
    return (
      <a
        href={`/propiedades/${property.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-accent inline-flex items-center gap-1 font-medium underline"
      >
        Anuncio
        <LuExternalLink aria-hidden="true" className="size-3.5" />
      </a>
    );
  }
  if (property) return <span className="text-muted">Anuncio no publicado</span>;
  return <span className="text-muted">{SOURCE_LABEL[source]}</span>;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Santiago",
  });

async function ClientList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/clientes">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return <FormMessage ok={false} message="No tienes acceso a clientes." />;
  }

  const raw = await searchParams;
  const { q, vista, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(clientStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const ejecutivo = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.ejecutivo))
    : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select(
      "id, first_name, last_name, email, phone, status, source, created_at, owner:profiles!clients_owner_id_fkey(first_name, last_name), property:properties!clients_property_id_fkey(id, title, slug, status, type, operation, price, currency, commune:communes(name), cover:property_images(storage_key, width, height, position))",
      { count: "exact" },
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * por, pagina * por - 1);
  if (!all) query = query.eq("owner_id", user.id);
  if (ejecutivo) query = query.eq("owner_id", ejecutivo);
  if (estado) query = query.eq("status", estado);
  if (q) query = query.or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data: rows, count } = await query;

  // Propiedades vinculadas a cada cliente (como dueño): impiden eliminarlo hasta desvincularlas.
  const ids = (rows ?? []).map((r) => r.id);
  const linkedRows = ids.length
    ? ((
        await supabase
          .from("properties")
          .select("id, title, customer_id")
          .in("customer_id", ids)
          .is("deleted_at", null)
      ).data ?? [])
    : [];
  const linkedOf = (clientId: string) =>
    linkedRows.filter((p) => p.customer_id === clientId).map((p) => ({ id: p.id, title: p.title }));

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
    buildHref(BASE, { q, estado, ejecutivo, vista, pagina, por, ...extra });
  const fullName = (r: { first_name: string; last_name: string | null }) =>
    `${r.first_name} ${r.last_name ?? ""}`.trim();
  const ownerName = (r: NonNullable<typeof rows>[number]) => (r.owner ? fullName(r.owner) : "-");
  const initials = (r: { first_name: string; last_name: string | null }) =>
    `${r.first_name.charAt(0)}${r.last_name?.charAt(0) ?? ""}`.toUpperCase();
  const contact = (r: NonNullable<typeof rows>[number]) => r.email ?? r.phone ?? "-";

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
            placeholder="Ej: Camila Soto o camila@correo.cl"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="estado" className="text-sm font-medium">
            Estado
          </label>
          <SelectInput
            id="estado"
            name="estado"
            defaultValue={estado ?? ""}
            options={[
              { value: "", label: "Todos" },
              ...clientStatuses.map((s) => ({ value: s, label: `${CLIENT_STATUS_LABEL[s]}` })),
            ]}
          />
        </div>
        {all ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ejecutivo" className="text-sm font-medium">
              Ejecutivo
            </label>
            <SelectInput
              id="ejecutivo"
              name="ejecutivo"
              defaultValue={ejecutivo ?? ""}
              options={[
                { value: "", label: "Todos" },
                ...brokers.map((b) => ({ value: b.id, label: `${b.first_name} ${b.last_name}` })),
              ]}
            />
          </div>
        ) : null}
        <FilterButton />
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {!rows?.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay clientes con estos filtros.
        </p>
      ) : vista === "tabla" ? (
        <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Clientes</caption>
            <thead className="bg-accent text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Teléfono
                </th>
                {all ? (
                  <th scope="col" className="px-4 py-3 font-medium">
                    Ejecutivo
                  </th>
                ) : null}
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Propiedad que consulta
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Origen
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Fecha y hora
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-line hover:bg-accent-soft/60 border-t transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="bg-accent grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
                      >
                        {initials(r)}
                      </span>
                      <div className="flex flex-col whitespace-nowrap">
                        <Link href={`${BASE}/${r.id}`} className="font-medium underline">
                          {fullName(r)}
                        </Link>
                        <span className="text-muted text-xs">{r.email ?? "Sin correo"}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.phone ? (
                      <a href={`tel:+${phoneDigits(r.phone)}`} className="underline">
                        {formatPhoneDisplay(r.phone)}
                      </a>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  {all ? <td className="px-4 py-3">{ownerName(r)}</td> : null}
                  <td className="px-4 py-3">
                    <Badge tone={CLIENT_STATUS_TONE[r.status]}>
                      {CLIENT_STATUS_LABEL[r.status]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {r.property ? (
                      <PropertyCell p={r.property} />
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Origin source={r.source} property={r.property} />
                  </td>
                  <td className="text-muted px-4 py-3 whitespace-nowrap">{when(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <ClientRowActions id={r.id} name={fullName(r)} linked={linkedOf(r.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <li
              key={r.id}
              className="border-line shadow-card flex flex-col gap-1 rounded-2xl border bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <Link href={`${BASE}/${r.id}`} className="font-medium underline">
                  {fullName(r)}
                </Link>
                <Badge tone={CLIENT_STATUS_TONE[r.status]}>{CLIENT_STATUS_LABEL[r.status]}</Badge>
              </div>
              <p className="text-sm">{contact(r)}</p>
              {all ? <p className="text-muted text-sm">{ownerName(r)}</p> : null}
              <p className="text-muted text-sm">
                <Origin source={r.source} property={r.property} /> · {when(r.created_at)}
              </p>
              {r.property ? (
                <div className="mt-1">
                  <PropertyCell p={r.property} />
                </div>
              ) : null}
              <div className="border-line mt-2 border-t pt-2">
                <ClientRowActions id={r.id} name={fullName(r)} linked={linkedOf(r.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={pagina}
        total={count ?? 0}
        pageSize={por}
        hrefFor={(p) => href({ pagina: p })}
        hrefForSize={(n) => href({ por: n, pagina: 1 })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/clientes">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Clientes"
        description="Tus clientes y los que te escriben por el formulario web, con la propiedad por la que consultan."
        actions={
          <Link href={`${BASE}/nuevo`} className={buttonClasses("primary")}>
            <LuPlus aria-hidden="true" className="size-4" />
            Nuevo cliente
          </Link>
        }
      />
      <Suspense fallback={<TableSkeleton label="Cargando clientes" />}>
        <ClientList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
