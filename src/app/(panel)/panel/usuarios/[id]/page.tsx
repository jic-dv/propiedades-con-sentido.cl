import { DetailSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { LuLock } from "react-icons/lu";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteUserAction, setUserRoleAction, setUserStatusAction } from "@/features/users/actions";
import { STATUS_LABEL, STATUS_TONE } from "@/features/users/status";
import SubmitButton from "@/features/auth/components/submit-button";
import { PasswordForm } from "@/features/users/components/user-row-actions";
import {
  STATUS_LABEL as PROPERTY_STATUS_LABEL,
  STATUS_TONE as PROPERTY_STATUS_TONE,
  formatPrice,
  propertyStatuses,
  type Currency,
} from "@/features/properties/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { can, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import { inputClass } from "@/shared/components/ui/input-class";
import Avatar from "@/shared/components/ui/avatar";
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
      "id, email, first_name, last_name, avatar_key, phone, status, created_at, role_id, role:roles(name, key)",
    )
    .eq("id", id.data)
    .maybeSingle();
  if (!user) notFound();

  const manage = can(actor, "users.manage");
  const isSelf = user.id === actor.id;
  const [{ data: roles }, { data: owned }, clients, requests, auth] = await Promise.all([
    supabase.from("roles").select("id, name").order("name"),
    supabase
      .from("properties")
      .select("id, title, status, price, currency, updated_at")
      .eq("owner_id", user.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(500),
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .is("deleted_at", null),
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("source", "web")
      .not("property_id", "is", null)
      .is("deleted_at", null),
    createAdminClient().auth.admin.getUserById(user.id),
  ]);
  const properties = owned ?? [];
  const byStatus = propertyStatuses.map((st) => ({
    status: st,
    count: properties.filter((x) => x.status === st).length,
  }));
  const lastAccess = auth.data.user?.last_sign_in_at ?? null;

  return (
    <>
      <Avatar
        avatarKey={user.avatar_key}
        firstName={user.first_name}
        lastName={user.last_name}
        className="size-20 text-2xl"
      />
      <PageHeader
        back={{ href: "/panel/usuarios", label: "Volver a usuarios" }}
        title={`${user.first_name} ${user.last_name}`}
        description={user.email}
        actions={<Badge tone={STATUS_TONE[user.status]}>{STATUS_LABEL[user.status]}</Badge>}
      />

      <section
        aria-labelledby="perfil"
        className="border-line shadow-card rounded-2xl border bg-white p-5"
      >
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
            <dt className="text-muted">Último acceso</dt>
            <dd>
              {lastAccess ? new Date(lastAccess).toLocaleString("es-CL") : "Aún no ha ingresado"}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="actividad" className="flex flex-col gap-4">
        <h2 id="actividad" className="font-display text-ink text-xl">
          Actividad del ejecutivo
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="border-line shadow-card rounded-2xl border bg-white p-4">
            <p className="font-display text-ink text-3xl tabular-nums">{properties.length}</p>
            <p className="text-muted text-sm">Propiedades</p>
          </div>
          <div className="border-line shadow-card rounded-2xl border bg-white p-4">
            <p className="font-display text-ink text-3xl tabular-nums">{requests.count ?? 0}</p>
            <p className="text-muted text-sm">Solicitudes recibidas</p>
          </div>
          <div className="border-line shadow-card rounded-2xl border bg-white p-4">
            <p className="font-display text-ink text-3xl tabular-nums">{clients.count ?? 0}</p>
            <p className="text-muted text-sm">Clientes</p>
          </div>
          <div className="bg-accent rounded-2xl p-4 text-white">
            <p className="text-sm font-medium">
              {lastAccess ? new Date(lastAccess).toLocaleDateString("es-CL") : "Sin ingresos"}
            </p>
            <p className="text-sm text-white/85">Último acceso</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Propiedades por estado">
          {byStatus.map(({ status, count }) => (
            <li key={status}>
              <Badge tone={PROPERTY_STATUS_TONE[status]}>
                {PROPERTY_STATUS_LABEL[status]}: {count}
              </Badge>
            </li>
          ))}
        </ul>
        {properties.length > 0 ? (
          <ul className="border-line shadow-card divide-line divide-y overflow-hidden rounded-2xl border bg-white">
            {properties.slice(0, 12).map((x) => (
              <li key={x.id}>
                <Link
                  href={`/panel/propiedades/${x.id}`}
                  className="hover:bg-accent-soft/60 flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-2 transition-colors"
                >
                  <span className="flex flex-col">
                    <span className="text-ink text-sm font-medium">{x.title}</span>
                    <span className="text-muted text-xs">
                      {formatPrice(x.price, x.currency as Currency)}
                    </span>
                  </span>
                  <Badge tone={PROPERTY_STATUS_TONE[x.status]}>
                    {PROPERTY_STATUS_LABEL[x.status]}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted border-line rounded-2xl border border-dashed p-6 text-center text-sm">
            Este ejecutivo aún no tiene propiedades.
          </p>
        )}
        {properties.length > 12 ? (
          <Link
            href={`/panel/propiedades?ejecutivo=${user.id}`}
            className="text-brand-blue-text text-sm font-medium underline"
          >
            Ver las {properties.length} propiedades
          </Link>
        ) : null}
      </section>

      {manage ? (
        <section
          aria-labelledby="gestion"
          className="border-line shadow-card flex flex-col gap-5 rounded-2xl border bg-white p-5"
        >
          <h2 id="gestion" className="text-lg font-semibold">
            Gestión
          </h2>

          <div className="flex flex-col gap-2">
            <h3 className="font-medium">Cambiar contraseña</h3>
            <p className="text-muted text-sm">
              Si la persona olvidó su contraseña, define una nueva y compártela por un canal seguro.
            </p>
            <PasswordForm userId={user.id} />
          </div>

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

          {!isSelf && user.role?.key === "superadmin" ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="roleId-locked" className="text-sm font-medium">
                Rol
              </label>
              <input
                id="roleId-locked"
                value={user.role?.name ?? ""}
                disabled
                readOnly
                aria-describedby="roleId-locked-hint"
                className={`${inputClass} max-w-md opacity-70`}
              />
              <p id="roleId-locked-hint" className="text-muted flex items-center gap-2 text-sm">
                <LuLock aria-hidden="true" className="size-4 shrink-0" />
                El rol de un administrador está bloqueado: no se puede cambiar.
              </p>
            </div>
          ) : !isSelf ? (
            <ActionForm action={setUserRoleAction}>
              <input type="hidden" name="userId" value={user.id} />
              <label htmlFor="roleId" className="text-sm font-medium">
                Rol
              </label>
              <SelectInput
                id="roleId"
                name="roleId"
                defaultValue={user.role_id}
                options={[...(roles ?? []).map((r) => ({ value: r.id, label: `${r.name}` }))]}
              />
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
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/usuarios/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<DetailSkeleton label="Cargando usuario" />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
