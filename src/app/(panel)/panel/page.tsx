import { StatsSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuArrowUpRight, LuChartColumn, LuMessageSquareText } from "react-icons/lu";
import FormMessage from "@/features/auth/components/form-message";
import { CLIENT_STATUS_LABEL, clientStatuses } from "@/features/clients/constants";
import ExecutiveFilter from "@/features/panel/executive-filter";
import DashboardCharts, { type DashboardData } from "@/features/panel/dashboard-charts";
import {
  OPERATION_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
  operations,
  propertyStatuses,
  propertyTypes,
} from "@/features/properties/constants";
import ContactRequestList, { listContactRequests } from "@/features/requests/contact-requests";
import { countNewRequests, listRequests } from "@/features/requests/queries";
import MarkAllRead from "@/features/requests/mark-all-read";
import RefreshRequests from "@/features/requests/refresh-button";
import MessageList from "@/features/requests/message-list";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import PageHeader from "@/shared/components/ui/page-header";
import TabsNav from "@/shared/components/ui/tabs-nav";

/** Mensajes de propiedades sin leer de una persona (para el contador del resumen filtrado). */
async function countPersonUnread(ownerId: string): Promise<number> {
  const { count } = await (
    await createClient()
  )
    .from("clients")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .eq("source", "web")
    .is("read_at", null)
    .eq("owner_id", ownerId);
  return count ?? 0;
}

/** Fecha ISO de hace `n` dias (fuera del componente: depende del reloj). */
function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

export const metadata: Metadata = { title: "Resumen" };

async function Notice({ searchParams }: { searchParams: PageProps<"/panel">["searchParams"] }) {
  const { motivo } = await searchParams;
  if (motivo !== "sin-permiso") return null;
  return <FormMessage ok={false} message="No tienes permiso para acceder a esa sección." />;
}

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = (
    <>
      <span className="font-display text-ink text-4xl tabular-nums">
        {value.toLocaleString("es-CL")}
      </span>
      <span className="text-muted flex items-center gap-1.5 text-sm">
        {label}
        {href ? (
          <LuArrowUpRight
            aria-hidden="true"
            className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
          />
        ) : null}
      </span>
    </>
  );
  const cls =
    "border-line shadow-card group flex flex-col gap-1 rounded-2xl border bg-white p-5 transition-[transform,box-shadow,border-color] duration-300";
  return href ? (
    <Link
      href={href}
      className={`${cls} hover:border-brand-blue/40 hover:shadow-soft hover:-translate-y-0.5`}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/panel">["searchParams"] }) {
  const user = await requireActiveUser();
  const supabase = await createClient();
  const global = can(user, "dashboard.read_all");
  const seesProperties = can(user, "properties.create") || can(user, "properties.manage_all");
  const adminClients = can(user, "clients.manage_all");
  const seesClients = can(user, "clients.manage_own") || adminClients;
  const wanted = (await searchParams).tab;
  const tab = wanted === "mensajes" && seesClients ? wanted : "estadisticas";
  const stats = tab === "estadisticas";
  // El administrador puede ver el resumen de una persona (ejecutivo u otro administrador); por defecto, el general.
  const people = global
    ? ((
        await supabase
          .from("profiles")
          .select("id, first_name, last_name")
          .eq("status", "active")
          .order("first_name")
          .order("last_name")
      ).data ?? [])
    : [];
  const wantedPerson = z.uuid().safeParse((await searchParams).ejecutivo);
  const person = wantedPerson.success ? people.find((p) => p.id === wantedPerson.data) : undefined;
  const personName = person ? `${person.first_name} ${person.last_name}`.trim() : null;
  // Alcance de las cifras: globales solo con dashboard.read_all; si no, solo lo propio.
  const scopeOwner = person?.id ?? (global ? null : user.id);
  const scope = <T extends { eq: (c: string, v: string) => T }>(q: T) =>
    scopeOwner ? q.eq("owner_id", scopeOwner) : q;

  const countProperties = async (status: (typeof propertyStatuses)[number]) => {
    const base = supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("status", status);
    return (await scope(base)).count ?? 0;
  };
  const countClients = async (status: (typeof clientStatuses)[number]) => {
    const base = supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .eq("status", status);
    return (await scope(base)).count ?? 0;
  };

  const since = daysAgo(91);
  const [
    propCounts,
    clientCounts,
    brokers,
    newRequests,
    latestRequests,
    latestForms,
    eventRows,
    propRows,
  ] = await Promise.all([
    stats && seesProperties ? Promise.all(propertyStatuses.map((s) => countProperties(s))) : null,
    stats && seesClients ? Promise.all(clientStatuses.map((s) => countClients(s))) : null,
    stats && global && !person
      ? supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
      : null,
    seesClients
      ? person
        ? countPersonUnread(person.id)
        : countNewRequests({ all: adminClients, userId: user.id })
      : null,
    tab === "mensajes" && seesClients
      ? listRequests({
          all: adminClients,
          userId: user.id,
          pageSize: 10,
          ejecutivo: person?.id,
        })
      : null,
    tab === "mensajes" && adminClients && !person
      ? listContactRequests({ page: 1, pageSize: 5 })
      : null,
    stats && seesClients
      ? scope(
          supabase
            .from("clients")
            .select("created_at, source")
            .is("deleted_at", null)
            .gte("created_at", since)
            .limit(5000),
        )
      : null,
    stats && seesProperties
      ? scope(
          supabase.from("properties").select("type, operation").is("deleted_at", null).limit(5000),
        )
      : null,
  ]);

  const tally = <K extends string>(list: readonly K[], values: K[], label: (k: K) => string) =>
    list.map((k) => ({ key: k, label: label(k), count: values.filter((v) => v === k).length }));
  const chartData: DashboardData = {
    today: daysAgo(0).slice(0, 10),
    events: (eventRows?.data ?? []).map((e) => ({
      d: e.created_at.slice(0, 10),
      web: e.source === "web",
    })),
    propertyStatus: propertyStatuses.map((st, i) => ({
      key: st,
      label: STATUS_LABEL[st],
      count: propCounts?.[i] ?? 0,
    })),
    clientStatus: clientStatuses.map((st, i) => ({
      key: st,
      label: CLIENT_STATUS_LABEL[st],
      count: clientCounts?.[i] ?? 0,
    })),
    propertyType: tally(
      propertyTypes,
      (propRows?.data ?? []).map((r) => r.type as (typeof propertyTypes)[number]),
      (k) => TYPE_LABEL[k],
    ),
    propertyOperation: tally(
      operations,
      (propRows?.data ?? []).map((r) => r.operation),
      (k) => OPERATION_LABEL[k],
    ),
    showProperties: Boolean(propCounts),
    showClients: Boolean(clientCounts),
  };

  const suffix = person ? `ejecutivo=${person.id}` : "";
  const tabs = [
    {
      key: "estadisticas",
      label: "Estadísticas",
      href: suffix ? `/panel?${suffix}` : "/panel",
      icon: LuChartColumn,
    },
    ...(seesClients
      ? [
          {
            key: "mensajes",
            label: "Solicitudes de contacto",
            icon: LuMessageSquareText,
            href: `/panel?tab=mensajes${suffix ? `&${suffix}` : ""}`,
            badge: newRequests ?? 0,
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={`Hola, ${user.firstName}`}
        description={
          personName
            ? `Resumen de ${personName}.`
            : global
              ? "Resumen de toda la plataforma."
              : "Resumen de tus propiedades, clientes y mensajes."
        }
        actions={
          global && people.length ? (
            <ExecutiveFilter
              value={person?.id ?? "todos"}
              tab={tab}
              options={people.map((p) => ({
                value: p.id,
                label: `${p.first_name} ${p.last_name}`.trim(),
              }))}
            />
          ) : undefined
        }
      />
      <TabsNav label="Secciones del resumen" active={tab} tabs={tabs} />
      {tab === "estadisticas" ? (
        <>
          {propCounts || clientCounts ? <DashboardCharts data={chartData} /> : null}
          {propCounts ? (
            <section aria-labelledby="props" className="flex flex-col gap-3">
              <h2 id="props" className="font-display text-ink text-xl">
                Propiedades
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <Stat
                  label="Total"
                  value={propCounts.reduce((a, b) => a + b, 0)}
                  href="/panel/propiedades"
                />
                {propertyStatuses.map((s, i) => (
                  <Stat
                    key={s}
                    label={STATUS_LABEL[s]}
                    value={propCounts[i] ?? 0}
                    href={`/panel/propiedades?estado=${s}`}
                  />
                ))}
              </div>
            </section>
          ) : null}
          {clientCounts ? (
            <section aria-labelledby="clients" className="flex flex-col gap-3">
              <h2 id="clients" className="font-display text-ink text-xl">
                Clientes
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <Stat
                  label="Total"
                  value={clientCounts.reduce((a, b) => a + b, 0)}
                  href="/panel/clientes"
                />
                {clientStatuses.map((s, i) => (
                  <Stat
                    key={s}
                    label={CLIENT_STATUS_LABEL[s]}
                    value={clientCounts[i] ?? 0}
                    href={`/panel/clientes?estado=${s}`}
                  />
                ))}
              </div>
            </section>
          ) : null}
          {brokers ? (
            <section aria-labelledby="team" className="flex flex-col gap-3">
              <h2 id="team" className="font-display text-ink text-xl">
                Equipo
              </h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <Stat label="Usuarios activos" value={brokers.count ?? 0} href="/panel/usuarios" />
              </div>
            </section>
          ) : null}
        </>
      ) : null}
      {tab === "mensajes" && latestRequests ? (
        <section aria-labelledby="requests" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="requests" className="font-display text-ink flex items-center gap-2 text-xl">
              Solicitudes de contacto
              {newRequests ? (
                <span className="bg-accent rounded-full px-2.5 py-0.5 text-xs font-medium text-white">
                  {newRequests} {newRequests === 1 ? "nueva" : "nuevas"}
                </span>
              ) : null}
            </h2>
            <div className="flex items-center gap-3">
              <RefreshRequests />
              {person ? null : <MarkAllRead unread={newRequests ?? 0} />}
              <Link href="/panel/solicitudes-contacto" className="text-sm underline">
                Ver todas
              </Link>
            </div>
          </div>
          {latestForms?.rows.length ? (
            <>
              <h3 className="text-ink text-base font-semibold">Formulario de contacto</h3>
              <ContactRequestList rows={latestForms.rows} />
            </>
          ) : null}
          {latestRequests.rows.length ? (
            <>
              {adminClients ? (
                <h3 className="text-ink text-base font-semibold">Mensajes de propiedades</h3>
              ) : null}
              <MessageList rows={latestRequests.rows} showBroker={adminClients} />
            </>
          ) : latestForms?.rows.length ? null : (
            <p className="border-line text-muted rounded-2xl border border-dashed p-6 text-center text-sm">
              Aún no hay solicitudes. Cuando alguien te escriba, aparecerá aquí.
            </p>
          )}
        </section>
      ) : null}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense>
        <Notice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<StatsSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
