import { FormSkeleton } from "@/shared/components/ui/skeleton";
import StickyActions from "@/shared/components/ui/sticky-actions";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import SubmitButton from "@/features/auth/components/submit-button";
import { deleteRoleAction, updateRolePermissionsAction } from "@/features/roles/actions";
import { groupPermissions } from "@/features/roles/groups";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Editar rol" };

async function RoleEditor({ params }: { params: PageProps<"/panel/roles/[id]">["params"] }) {
  await requirePermission("roles.manage");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const [{ data: role }, { data: permissions }, { data: granted }] = await Promise.all([
    supabase.from("roles").select("id, key, name, is_system").eq("id", id.data).maybeSingle(),
    supabase.from("permissions").select("key, description").order("key"),
    supabase.from("role_permissions").select("permission_key").eq("role_id", id.data),
  ]);
  if (!role) notFound();

  const isSuperadmin = role.key === "superadmin";
  const grantedKeys = new Set(granted?.map((g) => g.permission_key));
  const groups = groupPermissions(permissions ?? []);

  return (
    <>
      <PageHeader
        back={{ href: "/panel/roles", label: "Volver a roles" }}
        title={role.name}
        actions={role.is_system ? <Badge tone="accent">Rol de sistema</Badge> : undefined}
      />

      {isSuperadmin ? (
        <p className="border-line shadow-card rounded-2xl border bg-white p-5">
          El superadministrador tiene todos los permisos de forma implícita y no se puede editar.
        </p>
      ) : (
        <ActionForm action={updateRolePermissionsAction} className="flex flex-col gap-5">
          <input type="hidden" name="roleId" value={role.id} />
          {groups.map((g) => (
            <fieldset
              key={g.prefix}
              className="border-line shadow-card rounded-2xl border bg-white p-5"
            >
              <legend className="px-1 text-base font-semibold">{g.label}</legend>
              <div className="mt-2 flex flex-col gap-3">
                {g.items.map((p) => (
                  <label key={p.key} className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      name="permission"
                      value={p.key}
                      defaultChecked={grantedKeys.has(p.key)}
                      className="mt-0.5 size-5"
                    />
                    <span>{p.description}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <StickyActions>
            <SubmitButton pendingLabel="Guardando...">Guardar permisos</SubmitButton>
          </StickyActions>
        </ActionForm>
      )}

      {!role.is_system ? (
        <section className="border-line shadow-card rounded-2xl border bg-white p-5">
          <ActionForm action={deleteRoleAction}>
            <h2 className="text-danger font-medium">Eliminar rol</h2>
            <p className="text-muted text-sm">Solo es posible si ningún usuario tiene este rol.</p>
            <input type="hidden" name="roleId" value={role.id} />
            <div>
              <SubmitButton variant="danger" pendingLabel="Eliminando...">
                Eliminar rol
              </SubmitButton>
            </div>
          </ActionForm>
        </section>
      ) : null}
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/roles/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<FormSkeleton label="Cargando rol" />}>
        <RoleEditor params={params} />
      </Suspense>
    </div>
  );
}
