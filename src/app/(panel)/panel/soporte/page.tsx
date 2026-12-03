import { TableSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { TICKET_STATUS_LABEL, TICKET_STATUS_TONE, ticketStatuses } from "@/features/support/status";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import TicketRowActions from "@/features/support/ticket-row-actions";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Soporte" };

const BASE = "/panel/soporte";

async function TicketList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/soporte">["searchParams"];
}) {
  const user = await requireActiveUser();
  const manage = can(user, "support.manage");
  if (!manage && !can(user, "support.create")) {
    return <FormMessage ok={false} message="No tienes acceso a soporte." />;
  }

  const raw = await searchParams;
  const { vista, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(ticketStatuses).optional().catch(undefined).parse(firstParam(raw.estado));

  const supabase = await createClient();
  let query = supabase
    .from("support_tickets")
    .select("id, subject, status, created_at, author:profiles(first_name, last_name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * por, pagina * por - 1);
  if (estado) query = query.eq("status", estado);
  const { data: tickets, count } = await query;

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { estado, vista, pagina, por, ...extra });
  const author = (t: NonNullable<typeof tickets>[number]) =>
    t.author ? `${t.author.first_name} ${t.author.last_name}` : "Usuario";

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="vista" value={vista} />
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
              ...ticketStatuses.map((s) => ({ value: s, label: `${TICKET_STATUS_LABEL[s]}` })),
            ]}
          />
        </div>
        <FilterButton />
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {!tickets?.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          {manage
            ? "No hay solicitudes de soporte."
            : "Aún no has abierto solicitudes. Si necesitas ayuda, crea una nueva."}
        </p>
      ) : vista === "tabla" ? (
        <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Solicitudes de soporte</caption>
            <thead className="bg-accent text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Asunto
                </th>
                {manage ? (
                  <th scope="col" className="px-4 py-3 font-medium">
                    Autor
                  </th>
                ) : null}
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Fecha
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  className="border-line hover:bg-accent-soft/60 border-t transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link href={`${BASE}/${t.id}`} className="font-medium underline">
                      {t.subject}
                    </Link>
                  </td>
                  {manage ? <td className="px-4 py-3">{author(t)}</td> : null}
                  <td className="px-4 py-3">
                    <Badge tone={TICKET_STATUS_TONE[t.status]}>
                      {TICKET_STATUS_LABEL[t.status]}
                    </Badge>
                  </td>
                  <td className="text-muted px-4 py-3">
                    {new Date(t.created_at).toLocaleDateString("es-CL")}
                  </td>
                  <td className="px-4 py-3">
                    <TicketRowActions id={t.id} subject={t.subject} canDelete={manage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tickets.map((t) => (
            <li
              key={t.id}
              className="border-line shadow-card shadow-card rounded-2xl border bg-white p-4"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <Link href={`${BASE}/${t.id}`} className="font-medium underline">
                  {t.subject}
                </Link>
                <Badge tone={TICKET_STATUS_TONE[t.status]}>{TICKET_STATUS_LABEL[t.status]}</Badge>
              </div>
              {manage ? <p className="text-sm">{author(t)}</p> : null}
              <p className="text-muted text-sm">
                {new Date(t.created_at).toLocaleDateString("es-CL")}
              </p>
              <div className="mt-2">
                <TicketRowActions id={t.id} subject={t.subject} canDelete={manage} />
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

async function NewButton() {
  const user = await requireActiveUser();
  if (!can(user, "support.create")) return null;
  return (
    <Link href={`${BASE}/nuevo`} className={buttonClasses("primary")}>
      <LuPlus aria-hidden="true" className="size-4" />
      Nueva solicitud
    </Link>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/soporte">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Soporte"
        description="Consultas y problemas que llegan al equipo administrador."
        actions={
          <Suspense>
            <NewButton />
          </Suspense>
        }
      />
      <Suspense fallback={<TableSkeleton label="Cargando solicitudes de soporte" />}>
        <TicketList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
