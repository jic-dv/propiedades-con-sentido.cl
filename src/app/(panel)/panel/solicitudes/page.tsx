import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { CLIENT_STATUS_LABEL, clientStatuses } from "@/features/clients/constants";
import { listRequests } from "@/features/requests/queries";
import RefreshRequests from "@/features/requests/refresh-button";
import RequestTable from "@/features/requests/request-table";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { buttonClasses } from "@/shared/components/ui/button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import { PAGE_SIZE, buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Solicitudes" };

const BASE = "/panel/solicitudes";
const selectClass = "border-muted min-h-11 rounded-lg border bg-white px-3";

async function Requests({
  searchParams,
}: {
  searchParams: PageProps<"/panel/solicitudes">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  if (!all && !can(user, "clients.manage_own")) {
    return <FormMessage ok={false} message="No tienes acceso a solicitudes." />;
  }

  const raw = await searchParams;
  const { q, pagina } = listParamsSchema.parse({
    q: firstParam(raw.q),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(clientStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  // Solo quien ve todas puede filtrar por corredor; el resto siempre ve las suyas.
  const corredor = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.corredor))
    : undefined;

  const { rows, count } = await listRequests({
    all,
    userId: user.id,
    estado,
    corredor,
    q,
    page: pagina,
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
    buildHref(BASE, { q, estado, corredor, pagina, ...extra });

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Nombre o correo"
            className={selectClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="estado" className="text-sm font-medium">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={estado ?? ""} className={selectClass}>
            <option value="">Todos</option>
            {clientStatuses.map((s) => (
              <option key={s} value={s}>
                {CLIENT_STATUS_LABEL[s]}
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
              className={selectClass}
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
      </form>

      {!rows.length ? (
        <p className="border-line text-muted rounded-lg border border-dashed p-8 text-center">
          No hay solicitudes con estos filtros.
        </p>
      ) : (
        <RequestTable rows={rows} showBroker={all} />
      )}

      <Pagination
        page={pagina}
        total={count}
        pageSize={PAGE_SIZE}
        hrefFor={(p) => href({ pagina: p })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/solicitudes">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Solicitudes"
        description="Consultas que los visitantes envían desde la ficha de cada propiedad."
        actions={<RefreshRequests />}
      />
      <Suspense fallback={<p className="text-muted">Cargando solicitudes...</p>}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
