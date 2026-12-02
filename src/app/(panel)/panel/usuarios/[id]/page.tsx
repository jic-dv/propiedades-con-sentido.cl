import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteUserAction, setUserRoleAction, setUserStatusAction } from "@/features/users/actions";
import { STATUS_LABEL, STATUS_TONE } from "@/features/users/status";
import SubmitButton from "@/features/auth/components/submit-button";
import { can, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Detalle de usuario" };

async function Detail({ params }: { params: PageProps<"/panel/usuarios/[id]">["params"] }) {
  const actor = await requirePermission("users.read");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const { data: user } = await supabase
    .from("profiles")
    .select(
      "id, email, first_name, last_name, phone, status, created_at, role_id, role:roles(name)",
    )
    .eq("id", id.data)
    .maybeSingle();
  if (!user) notFound();

  const manage = can(actor, "users.manage");
  const isSelf = user.id === actor.id;
  const [{ data: roles }, props, clients] = await Promise.all([
    supabase.from("roles").select("id, name").order("name"),
    supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id),
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
  ]);

  return (
    <>
      <PageHeader
        title={`${user.first_name} ${user.last_name}`}
        description={user.email}
        actions={<Badge tone={STATUS_TONE[user.status]}>{STATUS_LABEL[user.status]}</Badge>}
      />

      <section aria-labelledby="perfil" className="border-line rounded-xl border bg-white p-5">
        <h2 id="perfil" className="mb-3 text-lg font-semibold">
          Perfil
        </h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Rol</dt>
            <dd>{user.role?.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Teléfono</dt>
            <dd>{user.phone ?? "Sin registrar"}</dd>
          </div>
          <div>
            <dt className="text-muted">Registro</dt>
            <dd>{new Date(user.created_at).toLocaleString("es-CL")}</dd>
          </div>
          <div>
            <dt className="text-muted">Propiedades / Clientes</dt>
            <dd>
              {props.count ?? 0} / {clients.count ?? 0}
            </dd>
          </div>
        </dl>
      </section>

      {manage ? (
        <section
          aria-labelledby="gestion"
          className="border-line flex flex-col gap-5 rounded-xl border bg-white p-5"
        >
          <h2 id="gestion" className="text-lg font-semibold">
            Gestión
          </h2>

          {user.status !== "active" ? (
            <ActionForm action={setUserStatusAction}>
              <input type="hidden" name="userId" value={user.id} />
              <input type="hidden" name="status" value="active" />
              <div>
                <SubmitButton pendingLabel="Activando...">
                  {user.status === "pending" ? "Aprobar cuenta" : "Reactivar cuenta"}
                </SubmitButton>
              </div>
            </ActionForm>
          ) : null}

          {user.status === "active" && !isSelf ? (
            <ActionForm action={setUserStatusAction}>
              <input type="hidden" name="userId" value={user.id} />
              <input type="hidden" name="status" value="disabled" />
              <div>
                <SubmitButton variant="secondary" pendingLabel="Deshabilitando...">
                  Deshabilitar cuenta
                </SubmitButton>
              </div>
            </ActionForm>
          ) : null}

          {!isSelf ? (
            <ActionForm action={setUserRoleAction}>
              <input type="hidden" name="userId" value={user.id} />
              <label htmlFor="roleId" className="text-sm font-medium">
                Rol
              </label>
              <select
                id="roleId"
                name="roleId"
                defaultValue={user.role_id}
                className="border-muted min-h-11 max-w-xs rounded-lg border bg-white px-3"
              >
                {roles?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <div>
                <SubmitButton variant="secondary" pendingLabel="Guardando...">
                  Cambiar rol
                </SubmitButton>
              </div>
            </ActionForm>
          ) : (
            <p className="text-muted text-sm">
              Es tu propia cuenta: no puedes cambiar tu rol ni deshabilitarla.
            </p>
          )}

          {!isSelf ? (
            <ActionForm action={deleteUserAction}>
              <h3 className="text-danger font-medium">Eliminar cuenta</h3>
              <p className="text-muted text-sm">
                Borra la cuenta y su acceso. Si tiene propiedades o clientes, debes reasignarlos
                antes.
              </p>
              <input type="hidden" name="userId" value={user.id} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="confirm" required className="mt-1 size-5" />
                Entiendo que esta acción no se puede deshacer.
              </label>
              <div>
                <SubmitButton variant="danger" pendingLabel="Eliminando...">
                  Eliminar usuario
                </SubmitButton>
              </div>
            </ActionForm>
          ) : null}
        </section>
      ) : null}

      <p>
        <Link href="/panel/usuarios" className="underline">
          Volver a usuarios
        </Link>
      </p>
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/usuarios/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-muted">Cargando usuario...</p>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
