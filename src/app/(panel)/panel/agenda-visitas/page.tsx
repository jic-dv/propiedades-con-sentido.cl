import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuCalendarDays, LuClock, LuInbox } from "react-icons/lu";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { MessageContact } from "@/features/requests/message-actions";
import CalendarForm from "@/features/visits/calendar-form";
import {
  countUnreadVisits,
  listOwnSlots,
  listVisitRequests,
  type VisitRow,
} from "@/features/visits/queries";
import SlotList from "@/features/visits/slot-list";
import {
  HORIZON_DAYS,
  addDays,
  chileDateKey,
  chileTime,
  dayLabel,
  todayKey,
} from "@/features/visits/time";
import { MarkVisitsRead, VisitActions } from "@/features/visits/visit-actions";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge, { type BadgeTone } from "@/shared/components/ui/badge";
import FilterButton from "@/shared/components/ui/filter-button";
import { inputClass } from "@/shared/components/ui/input-class";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import SelectInput from "@/shared/components/ui/select-input";
import { MessageListSkeleton } from "@/shared/components/ui/skeleton";
import TabsNav from "@/shared/components/ui/tabs-nav";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Agenda de visitas" };

const BASE = "/panel/agenda-visitas";
const STATUS_LABEL = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  realizada: "Realizada",
  cancelada: "Cancelada",
} as const;
const STATUS_TONE: Record<string, BadgeTone> = {
  pendiente: "warn",
  confirmada: "ok",
  realizada: "neutral",
  cancelada: "danger",
};
const statuses = ["pendiente", "confirmada", "realizada", "cancelada"] as const;

function VisitCard({ v }: { v: VisitRow }) {
  const start = v.slot ? new Date(v.slot.starts_at) : null;
  const end = v.slot ? new Date(v.slot.ends_at) : null;
  const key = start ? chileDateKey(start) : null;
  const unread = !v.read_at;
  return (
    <li
      className={`border-line shadow-card relative flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:flex-row ${
        unread ? "ring-brand-blue/40 ring-2" : ""
      }`}
    >
      {start && end && key ? (
        <div className="bg-accent-soft flex shrink-0 flex-col items-center justify-center rounded-2xl px-5 py-3 text-center sm:w-36">
          <span className="text-muted text-xs font-semibold tracking-wide uppercase">
            {dayLabel(key).split(" ")[0]?.replace(",", "")}
          </span>
          <span className="font-display text-ink text-4xl leading-none">
            {Number(key.slice(8))}
          </span>
          <span className="text-muted text-xs capitalize">
            {dayLabel(key).split(" ").slice(2).join(" ")}
          </span>
          <span className="text-ink mt-2 inline-flex items-center gap-1 text-sm font-semibold tabular-nums">
            <LuClock aria-hidden="true" className="size-3.5" />
            {chileTime(start)} - {chileTime(end)}
          </span>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_TONE[v.status] ?? "neutral"}>
            {STATUS_LABEL[v.status as keyof typeof STATUS_LABEL] ?? v.status}
          </Badge>
          {unread ? <Badge tone="accent">Nueva</Badge> : null}
          <span className="text-muted text-xs">
            Solicitada el{" "}
            {new Date(v.created_at).toLocaleString("es-CL", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "America/Santiago",
            })}
          </span>
        </div>
        <div>
          <p className="text-ink text-lg font-semibold">{v.name}</p>
          <p className="text-muted text-sm break-all">
            {v.email} · {v.phone}
          </p>
        </div>
        <p className="text-sm">
          <span className="text-muted">Propiedad: </span>
          {v.property ? (
            <Link
              href={`/propiedades/${v.property.slug}`}
              className="text-brand-blue-text font-medium underline underline-offset-2"
            >
              {v.property_title}
            </Link>
          ) : (
            <span className="font-medium">{v.property_title}</span>
          )}
        </p>
        {v.owner ? (
          <p className="text-sm">
            <span className="text-muted">Ejecutivo: </span>
            {v.owner.first_name} {v.owner.last_name}
          </p>
        ) : null}
        {v.message ? (
          <p className="bg-surface-2 text-ink/85 rounded-xl px-3 py-2 text-sm whitespace-pre-line">
            {v.message}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <MessageContact email={v.email} phone={v.phone} />
        </div>
        <VisitActions id={v.id} status={v.status} name={v.name} />
      </div>
    </li>
  );
}

async function Visits({
  searchParams,
}: {
  searchParams: PageProps<"/panel/agenda-visitas">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return <FormMessage ok={false} message="No tienes acceso a la agenda de visitas." />;
  }
  const raw = await searchParams;
  const { q, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    pagina: firstParam(raw.pagina),
  });
  const tab = firstParam(raw.tab) === "calendario" ? "calendario" : "solicitudes";
  const estado = z.enum(statuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const ejecutivo = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.ejecutivo))
    : undefined;

  const unread = await countUnreadVisits({ all, userId: user.id });
  const brokers = all
    ? ((
        await (
          await createClient()
        )
          .from("profiles")
          .select("id, first_name, last_name")
          .eq("status", "active")
          .order("first_name")
      ).data ?? [])
    : [];
  const brokerOptions = brokers.map((b) => ({
    value: b.id,
    label: `${b.first_name} ${b.last_name}`,
  }));

  const tabs = (
    <TabsNav
      label="Secciones de la agenda"
      active={tab}
      tabs={[
        {
          key: "solicitudes",
          label: "Solicitudes de visita",
          href: buildHref(BASE, { ejecutivo }),
          icon: LuInbox,
          badge: unread,
        },
        {
          key: "calendario",
          label: "Calendario",
          href: buildHref(BASE, { tab: "calendario", ejecutivo }),
          icon: LuCalendarDays,
        },
      ]}
    />
  );

  if (tab === "calendario") {
    // La administracion elige de que ejecutivo es el calendario que crea o ajusta; el resto, solo el suyo.
    const ownerId = all ? (ejecutivo ?? user.id) : user.id;
    const slots = await listOwnSlots(ownerId);
    const today = todayKey();
    const last = addDays(today, HORIZON_DAYS);
    return (
      <>
        {tabs}
        {all ? (
          <form action={BASE} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value="calendario" />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ejecutivo" className="text-sm font-medium">
                Calendario de
              </label>
              <SelectInput
                id="ejecutivo"
                name="ejecutivo"
                defaultValue={ownerId}
                options={brokerOptions}
                className="min-w-64"
              />
            </div>
            <FilterButton />
          </form>
        ) : null}
        <section
          aria-labelledby="publicar"
          className="border-line shadow-card flex max-w-3xl flex-col gap-4 rounded-2xl border bg-white p-5 sm:p-6"
        >
          <h2 id="publicar" className="font-display text-ink text-xl">
            Publicar horarios
          </h2>
          <p className="text-muted text-sm">
            Define tus días y horas de visita. Los clientes los ven en el botón «Agendar visita» de
            tus propiedades y reservan uno libre. El calendario dura hasta un mes: pasado ese plazo
            hay que volver a crearlo.
          </p>
          <CalendarForm ownerId={all ? ownerId : undefined} today={today} last={last} />
        </section>
        <section aria-labelledby="publicados" className="flex max-w-3xl flex-col gap-3">
          <h2 id="publicados" className="font-display text-ink text-xl">
            Horarios publicados
          </h2>
          <SlotList slots={slots} ownerId={all ? ownerId : undefined} />
        </section>
      </>
    );
  }

  const { rows, count } = await listVisitRequests({
    all,
    userId: user.id,
    ejecutivo,
    estado,
    q,
    page: pagina,
    pageSize: por,
  });
  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, ejecutivo, pagina, por, ...extra });
  return (
    <>
      {tabs}
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder="Ej: María, correo o propiedad"
            className={`${inputClass} w-64`}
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
              ...statuses.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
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
              options={[{ value: "", label: "Todos" }, ...brokerOptions]}
            />
          </div>
        ) : null}
        <FilterButton />
        <div className="ml-auto">
          <MarkVisitsRead unread={unread} />
        </div>
      </form>
      {rows.length === 0 ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          {q || estado || ejecutivo
            ? "No hay visitas con estos filtros."
            : "Aún no hay solicitudes de visita. Publica horarios en la pestaña Calendario."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((v) => (
            <VisitCard key={v.id} v={v} />
          ))}
        </ul>
      )}
      <Pagination
        page={pagina}
        total={count}
        pageSize={por}
        hrefFor={(p) => href({ pagina: p })}
        hrefForSize={(n) => href({ por: n, pagina: 1 })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/agenda-visitas">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Agenda de visitas"
        description="Solicitudes de visita a tus propiedades y el calendario de horarios que ofreces a los clientes."
      />
      <Suspense fallback={<MessageListSkeleton />}>
        <Visits searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
