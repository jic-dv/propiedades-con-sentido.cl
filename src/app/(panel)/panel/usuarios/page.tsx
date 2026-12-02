import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { STATUS_LABEL, STATUS_TONE, statusFilterValues } from "@/features/users/status";
import { can, requireActiveUser, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import { buttonClasses } from "@/shared/components/ui/button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { PAGE_SIZE, buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Usuarios" };

const BASE = "/panel/usuarios";

async function UsersList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/usuarios">["searchParams"];
}) {
  await requirePermission("users.read");
  const raw = await searchParams;
  const { q, vista, pagina } = listParamsSchema.parse({
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z
    .enum(statusFilterValues)
    .optional()
    .catch(undefined)
    .parse(firstParam(raw.estado));
  const notice = firstParam(raw.mensaje) === "usuario-eliminado" ? "Usuario eliminado." : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, email, first_name, last_name, status, created_at, role:roles(name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE - 1);
  if (estado) query = query.eq("status", estado);
  if (q) query = query.or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data: users, count, error } = await query;

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, vista, pagina, ...extra });

  return (
    <>
      {notice ? <FormMessage ok message={notice} /> : null}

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
            className="border-muted min-h-11 w-64 rounded-lg border bg-white px-3"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="estado" className="text-sm font-medium">
            Estado
          </label>
          <select
            id="estado"
            name="estado"
            defaultValue={estado ?? ""}
            className="border-muted min-h-11 rounded-lg border bg-white px-3"
          >
            <option value="">Todos</option>
            {statusFilterValues.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClasses("secondary")}>
          Filtrar
        </button>
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {error ? <FormMessage ok={false} message="No se pudo cargar la lista." /> : null}

      {!users?.length ? (
        <p className="border-line text-muted rounded-lg border border-dashed p-8 text-center">
          No hay usuarios que coincidan con el filtro.
        </p>
      ) : vista === "tabla" ? (
        <div className="border-line overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Usuarios registrados</caption>
            <thead className="bg-surface-2 text-muted">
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
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-line border-t">
                  <td className="px-4 py-3">
                    <Link href={`${BASE}/${u.id}`} className="font-medium underline">
                      {u.first_name} {u.last_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.role?.name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_TONE[u.status]}>{STATUS_LABEL[u.status]}</Badge>
                  </td>
                  <td className="text-muted px-4 py-3">
                    {new Date(u.created_at).toLocaleDateString("es-CL")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {users.map((u) => (
            <li key={u.id} className="border-line shadow-card rounded-xl border bg-white p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <Link href={`${BASE}/${u.id}`} className="font-medium underline">
                  {u.first_name} {u.last_name}
                </Link>
                <Badge tone={STATUS_TONE[u.status]}>{STATUS_LABEL[u.status]}</Badge>
              </div>
              <p className="text-muted text-sm break-all">{u.email}</p>
              <p className="mt-2 text-sm">{u.role?.name}</p>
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
      <Suspense fallback={<p className="text-muted">Cargando usuarios...</p>}>
        <UsersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
