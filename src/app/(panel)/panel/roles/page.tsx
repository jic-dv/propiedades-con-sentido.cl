import { RowsSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { inputClass } from "@/shared/components/ui/input-class";
import Link from "next/link";
import { Suspense } from "react";
import SubmitButton from "@/features/auth/components/submit-button";
import { createRoleAction } from "@/features/roles/actions";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Roles y permisos" };

async function RolesList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/roles">["searchParams"];
}) {
  await requirePermission("roles.manage");
  const { vista } = listParamsSchema.parse({ vista: firstParam((await searchParams).vista) });

  const supabase = await createClient();
  const { data: roles } = await supabase
    .from("roles")
    .select("id, key, name, is_system, role_permissions(count)")
    .order("is_system", { ascending: false })
    .order("name");

  const count = (r: NonNullable<typeof roles>[number]) =>
    r.key === "superadmin" ? "Todos" : String(r.role_permissions[0]?.count ?? 0);

  return (
    <>
      <div className="flex justify-end">
        <ViewToggle current={vista} hrefFor={(v) => buildHref("/panel/roles", { vista: v })} />
      </div>
      {vista === "tabla" ? (
        <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Roles</caption>
            <thead className="bg-accent text-white">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Rol
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tipo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Permisos
                </th>
              </tr>
            </thead>
            <tbody>
              {roles?.map((r) => (
                <tr
                  key={r.id}
                  className="border-line hover:bg-accent-soft/60 border-t transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link href={`/panel/roles/${r.id}`} className="font-medium underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {r.is_system ? <Badge tone="accent">Sistema</Badge> : "Personalizado"}
                  </td>
                  <td className="px-4 py-3">{count(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {roles?.map((r) => (
            <li
              key={r.id}
              className="border-line shadow-card shadow-card rounded-2xl border bg-white p-4"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <Link href={`/panel/roles/${r.id}`} className="font-medium underline">
                  {r.name}
                </Link>
                {r.is_system ? <Badge tone="accent">Sistema</Badge> : null}
              </div>
              <p className="text-muted text-sm">Permisos: {count(r)}</p>
            </li>
          ))}
        </ul>
      )}

      <section
        aria-labelledby="nuevo-rol"
        className="border-line shadow-card max-w-md rounded-2xl border bg-white p-5"
      >
        <h2 id="nuevo-rol" className="mb-3 text-lg font-semibold">
          Crear rol
        </h2>
        <ActionForm action={createRoleAction}>
          <label htmlFor="name" className="text-sm font-medium">
            Nombre del rol
          </label>
          <input
            id="name"
            name="name"
            required
            minLength={2}
            maxLength={60}
            className={inputClass}
          />
          <div>
            <SubmitButton pendingLabel="Creando...">Crear rol</SubmitButton>
          </div>
        </ActionForm>
      </section>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/roles">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roles y permisos"
        description="Define qué puede hacer cada rol dentro de la plataforma."
      />
      <Suspense fallback={<RowsSkeleton label="Cargando roles" />}>
        <RolesList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
