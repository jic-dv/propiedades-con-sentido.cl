import { TableSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { inputClass } from "@/shared/components/ui/input-class";
import UserRowActions from "@/features/users/components/user-row-actions";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { STATUS_LABEL, STATUS_TONE, statusFilterValues } from "@/features/users/status";
import { can, requireActiveUser, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Avatar from "@/shared/components/ui/avatar";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Usuarios" };

const BASE = "/panel/usuarios";

async function UsersList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/usuarios">["searchParams"];
}) {
  const actor = await requirePermission("users.read");
  const manage = can(actor, "users.manage");
  const raw = await searchParams;
  const { q, vista, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z
    .enum(statusFilterValues)
    .optional()
    .catch(undefined)
    .parse(firstParam(raw.estado));

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, email, first_name, last_name, avatar_key, status, created_at, role:roles(name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * por, pagina * por - 1);
  if (estado) query = query.eq("status", estado);
  if (q) query = query.or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data: users, count, error } = await query;

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, vista, pagina, por, ...extra });

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="vista" value={vista} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar por nombre o correo
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            maxLength={80}
            placeholder="Ej: María González o maria@correo.cl"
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
              ...statusFilterValues.map((s) => ({ value: s, label: `${STATUS_LABEL[s]}` })),
            ]}
          />
        </div>
        <FilterButton />
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {error ? <FormMessage ok={false} message="No se pudo cargar la lista." /> : null}

      {!users?.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay usuarios que coincidan con el filtro.
        </p>
      ) : vista === "tabla" ? (
        <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Usuarios registrados</caption>
            <thead className="bg-accent text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Nombre
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Correo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Rol
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Registro
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-line hover:bg-accent-soft/60 border-t transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        avatarKey={u.avatar_key}
                        firstName={u.first_name}
                        lastName={u.last_name}
                        className="size-9 text-xs"
                      />
                      <Link href={`${BASE}/${u.id}`} className="font-medium underline">
                        {u.first_name} {u.last_name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.role?.name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_TONE[u.status]}>{STATUS_LABEL[u.status]}</Badge>
                  </td>
                  <td className="text-muted px-4 py-3">
                    {new Date(u.created_at).toLocaleDateString("es-CL")}
                  </td>
                  <td className="px-4 py-3">
                    <UserRowActions
                      id={u.id}
                      name={`${u.first_name} ${u.last_name}`}
                      canManage={manage}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {users.map((u) => (
            <li
              key={u.id}
              className="border-line shadow-card shadow-card rounded-2xl border bg-white p-4"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Avatar
                    avatarKey={u.avatar_key}
                    firstName={u.first_name}
                    lastName={u.last_name}
                    className="size-9 text-xs"
                  />
                  <Link href={`${BASE}/${u.id}`} className="font-medium underline">
                    {u.first_name} {u.last_name}
                  </Link>
                </div>
                <Badge tone={STATUS_TONE[u.status]}>{STATUS_LABEL[u.status]}</Badge>
              </div>
              <p className="text-muted text-sm break-all">{u.email}</p>
              <p className="mt-2 text-sm">{u.role?.name}</p>
              <div className="border-line mt-2 border-t pt-2">
                <UserRowActions
                  id={u.id}
                  name={`${u.first_name} ${u.last_name}`}
                  canManage={manage}
                />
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

async function NewUserLink() {
  const user = await requireActiveUser();
  if (!can(user, "users.manage")) return null;
  return (
    <Link href={`${BASE}/nuevo`} className={buttonClasses("primary")}>
      Crear usuario
    </Link>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/usuarios">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Usuarios"
        description="Crea cuentas y gestiona roles y accesos."
        actions={
          <Suspense fallback={null}>
            <NewUserLink />
          </Suspense>
        }
      />
      <Suspense fallback={<TableSkeleton label="Cargando usuarios" />}>
        <UsersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
