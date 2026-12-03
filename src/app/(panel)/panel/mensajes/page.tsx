import { MessageListSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { CLIENT_STATUS_LABEL, clientStatuses } from "@/features/clients/constants";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  operations,
  propertyTypes,
} from "@/features/properties/constants";
import MarkAllRead from "@/features/requests/mark-all-read";
import { countNewRequests, listRequests } from "@/features/requests/queries";
import MessageList from "@/features/requests/message-list";
import RefreshRequests from "@/features/requests/refresh-button";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { inputClass } from "@/shared/components/ui/input-class";
import FilterButton from "@/shared/components/ui/filter-button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import SelectInput from "@/shared/components/ui/select-input";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Mensajes" };

const BASE = "/panel/mensajes";

async function Messages({
  searchParams,
}: {
  searchParams: PageProps<"/panel/mensajes">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return <FormMessage ok={false} message="No tienes acceso a mensajes." />;
  }

  const raw = await searchParams;
  const { q, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(clientStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const operacion = z.enum(operations).optional().catch(undefined).parse(firstParam(raw.operacion));
  const tipo = z.enum(propertyTypes).optional().catch(undefined).parse(firstParam(raw.tipo));
  // Solo quien ve todas puede filtrar por corredor; el resto siempre ve las suyas.
  const corredor = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.corredor))
    : undefined;

  const unread = await countNewRequests({ all, userId: user.id });
  const { rows, count } = await listRequests({
    all,
    userId: user.id,
    estado,
    corredor,
    operacion,
    tipo,
    q,
    page: pagina,
    pageSize: por,
  });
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

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, operacion, tipo, corredor, pagina, por, ...extra });

  return (
    <>
      {unread ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Tienes <strong>{unread}</strong>{" "}
            {unread === 1 ? "mensaje sin leer" : "mensajes sin leer"}.
          </p>
          <MarkAllRead unread={unread} />
        </div>
      ) : null}
      <form action={BASE} className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Nombre o correo"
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
            <label htmlFor="corredor" className="text-sm font-medium">
              Corredor
            </label>
            <SelectInput
              className="w-full lg:min-w-48"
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
        <FilterButton />
      </form>

      {!rows.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay mensajes con estos filtros.
        </p>
      ) : (
        <MessageList rows={rows} showBroker={all} />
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

export default function Page({ searchParams }: PageProps<"/panel/mensajes">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mensajes"
        description="Solicitudes de contacto que llegan por el formulario web. Respóndelas por WhatsApp o correo y actualiza su estado."
        actions={<RefreshRequests />}
      />
      <Suspense fallback={<MessageListSkeleton />}>
        <Messages searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
