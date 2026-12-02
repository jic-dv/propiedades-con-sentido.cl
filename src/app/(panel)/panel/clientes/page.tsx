import { inputClass } from "@/shared/components/ui/input-class";
import type { Metadata } from "next";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import { countNewRequests } from "@/features/requests/queries";
import RefreshRequests from "@/features/requests/refresh-button";
import RequestsPanel from "@/features/requests/requests-panel";
import TabsNav from "@/shared/components/ui/tabs-nav";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import {
  CLIENT_STATUS_LABEL,
  CLIENT_STATUS_TONE,
  SOURCE_LABEL,
  clientStatuses,
} from "@/features/clients/constants";
import ClientRowActions from "@/features/clients/client-row-actions";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { PAGE_SIZE, buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Clientes" };

const BASE = "/panel/clientes";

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
  const { q, vista, pagina } = listParamsSchema.parse({
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(clientStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const corredor = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.corredor))
    : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("clients")
    .select(
      "id, first_name, last_name, email, phone, status, source, created_at, owner:profiles!clients_owner_id_fkey(first_name, last_name)",
      { count: "exact" },
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE - 1);
  if (!all) query = query.eq("owner_id", user.id);
  if (corredor) query = query.eq("owner_id", corredor);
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
    buildHref(BASE, { q, estado, corredor, vista, pagina, ...extra });
  const fullName = (r: { first_name: string; last_name: string | null }) =>
    `${r.first_name} ${r.last_name ?? ""}`.trim();
  const ownerName = (r: NonNullable<typeof rows>[number]) => (r.owner ? fullName(r.owner) : "-");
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
            placeholder="Nombre o correo"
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
            <label htmlFor="corredor" className="text-sm font-medium">
              Corredor
            </label>
            <SelectInput
              id="corredor"
              name="corredor"
              defaultValue={corredor ?? ""}
              options={[
                { value: "", label: "Todos" },
                ...brokers.map((b) => ({ value: b.id, label: `${b.first_name} ${b.last_name}` })),
              ]}
            />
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
                  Contacto
                </th>
                {all ? (
                  <th scope="col" className="px-4 py-3 font-medium">
                    Corredor
                  </th>
                ) : null}
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Origen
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
                    <Link href={`${BASE}/${r.id}`} className="font-medium underline">
                      {fullName(r)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{contact(r)}</td>
                  {all ? <td className="px-4 py-3">{ownerName(r)}</td> : null}
                  <td className="px-4 py-3">
                    <Badge tone={CLIENT_STATUS_TONE[r.status]}>
                      {CLIENT_STATUS_LABEL[r.status]}
                    </Badge>
                  </td>
                  <td className="text-muted px-4 py-3">{SOURCE_LABEL[r.source]}</td>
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
              <p className="text-muted text-sm">{SOURCE_LABEL[r.source]}</p>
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
        pageSize={PAGE_SIZE}
        hrefFor={(p) => href({ pagina: p })}
      />
    </>
  );
}

async function Tabs({
  searchParams,
}: {
  searchParams: PageProps<"/panel/clientes">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  const seesClients = all || can(user, "clients.manage_own");
  const tab = firstParam((await searchParams).tab) === "solicitudes" ? "solicitudes" : "clientes";
  const news = seesClients ? await countNewRequests({ all, userId: user.id }) : 0;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <TabsNav
          label="Secciones de clientes"
          active={tab}
          tabs={[
            { key: "clientes", label: "Clientes", href: BASE },
            {
              key: "solicitudes",
              label: "Solicitudes de clientes",
              href: `${BASE}?tab=solicitudes`,
              badge: news,
            },
          ]}
        />
        {tab === "solicitudes" ? <RefreshRequests /> : null}
      </div>
      {tab === "solicitudes" ? (
        <Suspense fallback={<p className="text-muted">Cargando solicitudes...</p>}>
          <RequestsPanel
            searchParams={searchParams}
            base={BASE}
            tabParams={{ tab: "solicitudes" }}
          />
        </Suspense>
      ) : (
        <ClientList searchParams={searchParams} />
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/clientes">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Clientes"
        description="Tus clientes y las solicitudes que llegan por el formulario web, con la propiedad desde la que te contactaron."
        actions={
          <Link href={`${BASE}/nuevo`} className={buttonClasses("primary")}>
            <LuPlus aria-hidden="true" className="size-4" />
            Nuevo cliente
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted">Cargando clientes...</p>}>
        <Tabs searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
