import { PropertyListSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { inputClass } from "@/shared/components/ui/input-class";
import SelectInput from "@/shared/components/ui/select-input";
import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import { Suspense } from "react";
import { z } from "zod";
import FormMessage from "@/features/auth/components/form-message";
import { STATUS_LABEL, propertyStatuses } from "@/features/properties/constants";
import DraftNotice from "@/features/properties/draft-notice";
import PropertyListCard, {
  PropertyGridCard,
  type PropertyListItem,
} from "@/features/properties/property-list-card";
import StatusEditor from "@/features/properties/status-editor";
import PropertyRowActions, { type OwnerInfo } from "@/features/properties/property-row-actions";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { buttonClasses } from "@/shared/components/ui/button";
import FilterButton from "@/shared/components/ui/filter-button";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import ViewToggle from "@/shared/components/ui/view-toggle";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Propiedades" };

const BASE = "/panel/propiedades";

async function CurrentDraft() {
  const user = await requireActiveUser();
  return <DraftNotice userId={user.id} />;
}

async function PropertyList({
  searchParams,
}: {
  searchParams: PageProps<"/panel/propiedades">["searchParams"];
}) {
  const user = await requireActiveUser();
  const all = can(user, "properties.manage_all");
  if (!all && !can(user, "properties.create")) {
    return <FormMessage ok={false} message="No tienes acceso a propiedades." />;
  }

  const raw = await searchParams;
  const { q, vista, pagina, por } = listParamsSchema.parse({
    por: firstParam(raw.por),
    q: firstParam(raw.q),
    vista: firstParam(raw.vista),
    pagina: firstParam(raw.pagina),
  });
  const estado = z.enum(propertyStatuses).optional().catch(undefined).parse(firstParam(raw.estado));
  const canEditStatus = all || can(user, "properties.publish");
  const ejecutivo = all
    ? z.uuid().optional().catch(undefined).parse(firstParam(raw.ejecutivo))
    : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select(
      "id, title, status, operation, type, price, currency, updated_at, highlighted, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, storage_units, characteristics, features, commune:communes(name), inquiries:clients!clients_property_id_fkey(count), owner:profiles!properties_owner_id_fkey(first_name, last_name, email, phone), cover:property_images(storage_key, width, height)",
      { count: "exact" },
    )
    .is("deleted_at", null)
    .eq("cover.position", 0)
    .order("highlighted", { ascending: false })
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * por, pagina * por - 1);
  // Sin manage_all la RLS ya limita a las propias; el filtro explicito evita depender de eso para la UI.
  if (!all) query = query.eq("owner_id", user.id);
  if (ejecutivo) query = query.eq("owner_id", ejecutivo);
  if (estado) query = query.eq("status", estado);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data: rows, count } = await query;

  const brokers = all
    ? ((
        await supabase
          .from("profiles")
          .select("id, first_name, last_name")
          .eq("status", "active")
          .order("first_name")
      ).data ?? [])
    : [];

  const href = (extra: Record<string, string | number | undefined>) =>
    buildHref(BASE, { q, estado, ejecutivo, vista, pagina, por, ...extra });
  const ownerName = (r: NonNullable<typeof rows>[number]) =>
    r.owner ? `${r.owner.first_name} ${r.owner.last_name}` : "-";

  const ownerInfo = (r: NonNullable<typeof rows>[number]): OwnerInfo | null =>
    r.owner
      ? { name: ownerName(r), email: r.owner.email ?? null, phone: r.owner.phone ?? null }
      : null;

  return (
    <>
      <form action={BASE} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="vista" value={vista} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Ej: Casa con quincho en Castro"
            className={inputClass}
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
              ...propertyStatuses.map((s) => ({ value: s, label: `${STATUS_LABEL[s]}` })),
            ]}
          />
        </div>
        {all ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ejecutivo" className="text-sm font-medium">
              Ejecutivo
            </label>
            <SelectInput
              id="ejecutivo"
              name="ejecutivo"
              defaultValue={ejecutivo ?? ""}
              options={[
                { value: "", label: "Todos" },
                ...brokers.map((b) => ({ value: b.id, label: `${b.first_name} ${b.last_name}` })),
              ]}
            />
          </div>
        ) : null}
        <FilterButton />
        <div className="ml-auto">
          <ViewToggle current={vista} hrefFor={(v) => href({ vista: v, pagina: 1 })} />
        </div>
      </form>

      {!rows?.length ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          No hay propiedades con estos filtros.
        </p>
      ) : vista === "tabla" ? (
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <PropertyListCard
              key={r.id}
              p={r as unknown as PropertyListItem}
              href={`${BASE}/${r.id}`}
              ownerName={all ? ownerName(r) : null}
              actions={<PropertyRowActions id={r.id} title={r.title} owner={ownerInfo(r)} />}
              status={
                <StatusEditor
                  id={r.id}
                  title={r.title}
                  status={r.status}
                  editable={canEditStatus}
                />
              }
            />
          ))}
        </ul>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <PropertyGridCard
              key={r.id}
              p={r as unknown as PropertyListItem}
              href={`${BASE}/${r.id}`}
              ownerName={all ? ownerName(r) : null}
              actions={<PropertyRowActions id={r.id} title={r.title} owner={ownerInfo(r)} />}
              status={
                <StatusEditor
                  id={r.id}
                  title={r.title}
                  status={r.status}
                  editable={canEditStatus}
                />
              }
            />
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

export default function Page({ searchParams }: PageProps<"/panel/propiedades">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Propiedades"
        description="Administra las propiedades que se muestran en la web."
        actions={
          <Link href={`${BASE}/nueva`} className={buttonClasses("primary")}>
            <LuPlus aria-hidden="true" className="size-4" />
            Nueva propiedad
          </Link>
        }
      />
      <Suspense fallback={null}>
        <CurrentDraft />
      </Suspense>
      <Suspense fallback={<PropertyListSkeleton />}>
        <PropertyList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
