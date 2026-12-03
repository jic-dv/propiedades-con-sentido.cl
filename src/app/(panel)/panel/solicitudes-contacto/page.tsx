import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuBuilding2, LuMail } from "react-icons/lu";
import FormMessage from "@/features/auth/components/form-message";
import ContactRequestList, { listContactRequests } from "@/features/requests/contact-requests";
import { RANGES, rangeSchema, rangeStart, type Range } from "@/features/requests/date-range";
import MessageList from "@/features/requests/message-list";
import { listRequests } from "@/features/requests/queries";
import RefreshRequests from "@/features/requests/refresh-button";
import { can, requireActiveUser } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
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
  if (!can(user, "clients.manage_all")) {
    return (
      <FormMessage ok={false} message="Solo la administración ve las solicitudes de contacto." />
    );
  }

  const raw = await searchParams;
  const { pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    pagina: firstParam(raw.pagina),
  });
  const tab = firstParam(raw.tab) === "propiedades" ? "propiedades" : "formulario";
  const rango: Range = rangeSchema.parse(firstParam(raw.rango));
  const desde = rangeStart(rango);

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, {
      tab: tab === "formulario" ? undefined : tab,
      rango: rango === "todas" ? undefined : rango,
      pagina,
      por,
      ...extra,
    });

  const form =
    tab === "formulario" ? await listContactRequests({ desde, page: pagina, pageSize: por }) : null;
  const props =
    tab === "propiedades"
      ? await listRequests({
          all: true,
          userId: user.id,
          desde,
          conPropiedad: true,
          page: pagina,
          pageSize: por,
        })
      : null;
  const rows = form?.rows ?? props?.rows ?? [];
  const count = form?.count ?? props?.count ?? 0;

  return (
    <>
      <TabsNav
        label="Tipos de solicitud"
        active={tab}
        tabs={[
          {
            key: "formulario",
            label: "Formulario de contacto",
            href: href({ tab: undefined, pagina: 1 }),
            icon: LuMail,
          },
          {
            key: "propiedades",
            label: "Mensajes de propiedades",
            href: href({ tab: "propiedades", pagina: 1 }),
            icon: LuBuilding2,
          },
        ]}
      />
      <nav aria-label="Filtrar por fecha" className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Fecha</span>
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <Link
            key={r}
            href={href({ rango: r === "todas" ? undefined : r, pagina: 1 })}
            aria-current={r === rango ? "true" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
              r === rango
                ? "bg-accent border-accent text-white"
                : "border-line text-ink hover:bg-surface-2"
            }`}
          >
            {RANGES[r]}
          </Link>
        ))}
      </nav>

      {!rows.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay solicitudes en este período.
        </p>
      ) : form ? (
        <ContactRequestList rows={form.rows} />
      ) : props ? (
        <MessageList rows={props.rows} showBroker />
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
        description="Mensajes del formulario de contacto de la web y consultas por propiedades, con fecha y hora."
        actions={<RefreshRequests />}
      />
      <Suspense fallback={<MessageListSkeleton />}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
