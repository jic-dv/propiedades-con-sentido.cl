import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { LuBot, LuBuilding2, LuHandshake, LuMail } from "react-icons/lu";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { CLIENT_STATUS_LABEL, clientStatuses } from "@/features/clients/constants";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  operations,
  propertyTypes,
} from "@/features/properties/constants";
import AllianceRequestList, { listAllianceRequests } from "@/features/requests/alliance-requests";
import ChatbotLeadList, { listChatbotLeads } from "@/features/requests/chatbot-leads";
import ContactRequestList, { listContactRequests } from "@/features/requests/contact-requests";
import { RANGES, rangeSchema, rangeStart, type Range } from "@/features/requests/date-range";
import MarkAllRead from "@/features/requests/mark-all-read";
import MessageList from "@/features/requests/message-list";
import { countUnreadSplit, listRequests } from "@/features/requests/queries";
import RefreshRequests from "@/features/requests/refresh-button";
import WhatsappLeadList, { listWhatsappLeads } from "@/features/requests/whatsapp-leads";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import FilterButton from "@/shared/components/ui/filter-button";
import { inputClass } from "@/shared/components/ui/input-class";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import SelectInput from "@/shared/components/ui/select-input";
import { MessageListSkeleton } from "@/shared/components/ui/skeleton";
import TabsNav from "@/shared/components/ui/tabs-nav";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Solicitudes de contacto" };

const BASE = "/panel/solicitudes-contacto";

async function Requests({
  searchParams,
}: {
  searchParams: PageProps<"/panel/solicitudes-contacto">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return <FormMessage ok={false} message="No tienes acceso a las solicitudes de contacto." />;
  }

  const raw = await searchParams;
  const { q, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    pagina: firstParam(raw.pagina),
  });
  // El ejecutivo solo ve los mensajes de sus propiedades; el formulario del inicio es de la administracion.
  const rawTab = firstParam(raw.tab);
  const tab: "formulario" | "propiedades" | "whatsapp" | "chatbot" | "alianzas" = !all
    ? "propiedades"
    : rawTab === "propiedades" ||
        rawTab === "whatsapp" ||
        rawTab === "chatbot" ||
        rawTab === "alianzas"
      ? rawTab
      : "formulario";
  const rango: Range = rangeSchema.parse(firstParam(raw.rango));
  const desde = rangeStart(rango);
  const estado = z.enum(clientStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const operacion = z.enum(operations).optional().catch(undefined).parse(firstParam(raw.operacion));
  const tipo = z.enum(propertyTypes).optional().catch(undefined).parse(firstParam(raw.tipo));
  const ejecutivo = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.ejecutivo))
    : undefined;

  const split = await countUnreadSplit({ all, userId: user.id });
  const unread = split.properties + split.forms + split.whatsapp + split.chatbot + split.alliances;
  const form =
    tab === "formulario" ? await listContactRequests({ desde, page: pagina, pageSize: por }) : null;
  const leads =
    tab === "whatsapp" ? await listWhatsappLeads({ desde, page: pagina, pageSize: por }) : null;
  const bot =
    tab === "chatbot" ? await listChatbotLeads({ desde, page: pagina, pageSize: por }) : null;
  const alliances =
    tab === "alianzas" ? await listAllianceRequests({ desde, page: pagina, pageSize: por }) : null;
  const props =
    tab === "propiedades"
      ? await listRequests({
          all,
          userId: user.id,
          desde,
          estado,
          operacion,
          tipo,
          ejecutivo,
          q,
          page: pagina,
          pageSize: por,
        })
      : null;
  const brokers =
    all && tab === "propiedades"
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
  const rows = form?.rows ?? leads?.rows ?? bot?.rows ?? alliances?.rows ?? props?.rows ?? [];
  const count = form?.count ?? leads?.count ?? bot?.count ?? alliances?.count ?? props?.count ?? 0;

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, {
      tab: tab === "formulario" ? undefined : all ? tab : undefined,
      rango: rango === "todas" ? undefined : rango,
      q,
      estado,
      operacion,
      tipo,
      ejecutivo,
      pagina,
      por,
      ...extra,
    });

  return (
    <>
      {all ? (
        <TabsNav
          label="Tipos de solicitud"
          active={tab}
          tabs={[
            {
              key: "formulario",
              label: "Formulario de contacto",
              href: buildHref(BASE, { rango: rango === "todas" ? undefined : rango, por }),
              icon: LuMail,
              badge: split.forms,
            },
            {
              key: "propiedades",
              label: "Mensajes de propiedades",
              href: buildHref(BASE, {
                tab: "propiedades",
                rango: rango === "todas" ? undefined : rango,
                por,
              }),
              icon: LuBuilding2,
              badge: split.properties,
            },
            {
              key: "whatsapp",
              label: "Whatsapp",
              href: buildHref(BASE, {
                tab: "whatsapp",
                rango: rango === "todas" ? undefined : rango,
                por,
              }),
              icon: FaWhatsapp,
              badge: split.whatsapp,
            },
            {
              key: "chatbot",
              label: "Chatbot",
              href: buildHref(BASE, {
                tab: "chatbot",
                rango: rango === "todas" ? undefined : rango,
                por,
              }),
              icon: LuBot,
              badge: split.chatbot,
            },
            {
              key: "alianzas",
              label: "Alianzas",
              href: buildHref(BASE, {
                tab: "alianzas",
                rango: rango === "todas" ? undefined : rango,
                por,
              }),
              icon: LuHandshake,
              badge: split.alliances,
            },
          ]}
        />
      ) : null}

      {unread ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Tienes <strong>{unread}</strong>{" "}
            {unread === 1 ? "solicitud sin leer" : "solicitudes sin leer"}.
          </p>
          <MarkAllRead unread={unread} />
        </div>
      ) : null}

      <nav aria-label="Filtrar por fecha" className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Fecha</span>
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <Link
            key={r}
            href={href({ rango: r === "todas" ? undefined : r, pagina: 1 })}
            aria-current={r === rango ? "true" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
              r === rango
                ? "bg-brand-blue border-brand-blue text-white"
                : "border-line text-ink hover:bg-surface-2"
            }`}
          >
            {RANGES[r]}
          </Link>
        ))}
      </nav>

      {tab === "propiedades" ? (
        <form action={BASE} className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          {all ? <input type="hidden" name="tab" value="propiedades" /> : null}
          {rango !== "todas" ? <input type="hidden" name="rango" value={rango} /> : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="q" className="text-sm font-medium">
              Buscar
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Ej: Camila Soto o camila@correo.cl"
              className={`${inputClass} w-full`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="estado" className="text-sm font-medium">
              Estado
            </label>
            <SelectInput
              className="w-full lg:min-w-48"
              id="estado"
              name="estado"
              defaultValue={estado ?? ""}
              options={[
                { value: "", label: "Todos" },
                ...clientStatuses.map((s) => ({ value: s, label: `${CLIENT_STATUS_LABEL[s]}` })),
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="operacion" className="text-sm font-medium">
              Tipo de operación
            </label>
            <SelectInput
              className="w-full lg:min-w-48"
              id="operacion"
              name="operacion"
              defaultValue={operacion ?? ""}
              options={[
                { value: "", label: "Todas" },
                ...operations.map((o) => ({ value: o, label: OPERATION_LABEL[o] })),
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tipo" className="text-sm font-medium">
              Tipo de inmueble
            </label>
            <SelectInput
              className="w-full lg:min-w-48"
              id="tipo"
              name="tipo"
              defaultValue={tipo ?? ""}
              options={[
                { value: "", label: "Todos" },
                ...propertyTypes.map((t) => ({ value: t, label: TYPE_LABEL[t] })),
              ]}
            />
          </div>
          {all ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ejecutivo" className="text-sm font-medium">
                Ejecutivo
              </label>
              <SelectInput
                className="w-full lg:min-w-48"
                id="ejecutivo"
                name="ejecutivo"
                defaultValue={ejecutivo ?? ""}
                options={[
                  { value: "", label: "Todos" },
                  ...brokers.map((b) => ({
                    value: b.id,
                    label: `${b.first_name} ${b.last_name}`,
                  })),
                ]}
              />
            </div>
          ) : null}
          <FilterButton />
        </form>
      ) : null}

      {!rows.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay solicitudes con estos filtros.
        </p>
      ) : form ? (
        <ContactRequestList rows={form.rows} />
      ) : leads ? (
        <WhatsappLeadList rows={leads.rows} />
      ) : bot ? (
        <ChatbotLeadList rows={bot.rows} />
      ) : alliances ? (
        <AllianceRequestList rows={alliances.rows} />
      ) : props ? (
        <MessageList rows={props.rows} showBroker={all} />
      ) : null}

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

export default function Page({ searchParams }: PageProps<"/panel/solicitudes-contacto">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Solicitudes de contacto"
        description="Mensajes que llegan por la web, con fecha y hora. Respóndelos por WhatsApp o correo y actualiza su estado."
        actions={<RefreshRequests />}
      />
      <Suspense fallback={<MessageListSkeleton />}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
