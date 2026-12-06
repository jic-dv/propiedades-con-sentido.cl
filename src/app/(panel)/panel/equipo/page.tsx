import type { Metadata } from "next";
import Link from "next/link";
import { LuPencil } from "react-icons/lu";
import { Suspense } from "react";
import { TEAM_TITLES, type TeamTitle } from "@/features/team/constants";
import { listTeamMembers } from "@/features/team/queries";
import { requirePermission } from "@/lib/auth/dal";
import { ActionLink } from "@/shared/components/ui/action-icon";
import Avatar from "@/shared/components/ui/avatar";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import { inputClass } from "@/shared/components/ui/input-class";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import { TableSkeleton } from "@/shared/components/ui/skeleton";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Equipo" };

const BASE = "/panel/equipo";

async function TeamList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/equipo">["searchParams"];
}) {
  await requirePermission("users.manage");
  const raw = await searchParams;
  const { q, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const { rows, count } = await listTeamMembers({ q, page: pagina, size: por });
  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, pagina, por, ...extra });

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar en el equipo
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder="Ej: María, PCS-0001 o maria@propiedadesconsentido.cl"
            className={`${inputClass} w-72`}
          />
        </div>
        <FilterButton />
      </form>

      {!rows.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          {q
            ? "No hay integrantes que coincidan con la búsqueda."
            : "Aún no hay ejecutivos en el equipo. Agrega al primero para que aparezca en la web."}
        </p>
      ) : (
        <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Integrantes del equipo publicado en la web</caption>
            <thead className="bg-accent text-white">
              <tr>
                {["Ejecutivo", "Código", "Comunas", "Contacto público", "Estado"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
                <th scope="col" className="w-16 px-4 py-3 text-center font-medium">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const visible = m.status === "active";
                return (
                  <tr
                    key={m.id}
                    className="border-line hover:bg-accent-soft/60 border-t transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          avatarKey={m.team_photo_key ?? m.avatar_key}
                          firstName={m.first_name}
                          lastName={m.last_name}
                          className="size-9 text-xs"
                        />
                        <div className="flex flex-col">
                          <Link href={`${BASE}/${m.id}`} className="font-medium underline">
                            {m.first_name} {m.last_name}
                          </Link>
                          <span className="text-muted text-xs">
                            {TEAM_TITLES[(m.team_title ?? "ejecutiva") as TeamTitle].label}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{m.team_code}</td>
                    <td className="text-muted px-4 py-3">{m.team_communes.join(", ")}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        {m.team_email ? <span>{m.team_email}</span> : null}
                        {m.team_form ? (
                          <span className="text-muted text-xs">Formulario de la plataforma</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 [&>span:first-child]:whitespace-nowrap">
                      <Badge tone={visible ? "ok" : "danger"}>
                        {visible ? "Visible en la web" : "Cuenta inactiva"}
                      </Badge>
                      {!m.team_photo_key ? (
                        <span className="text-muted mt-1 block text-xs">Sin imagen en la web</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center">
                        <ActionLink
                          href={`${BASE}/${m.id}`}
                          label={`Actualizar a ${m.first_name} ${m.last_name}`}
                          icon={LuPencil}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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

export default function Page({ searchParams }: PageProps<"/panel/equipo">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Equipo"
        description="Ejecutivos verificados que se muestran en la sección Nuestro equipo de la web. Solo se publican datos profesionales."
        actions={
          <Link href={`${BASE}/nuevo`} className={buttonClasses("primary")}>
            Agregar al equipo
          </Link>
        }
      />
      <Suspense fallback={<TableSkeleton label="Cargando equipo" />}>
        <TeamList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
