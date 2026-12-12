import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import SubmitButton from "@/features/auth/components/submit-button";
import { deletePropertyAction } from "@/features/properties/actions";
import ImageManager from "@/features/properties/image-manager";
import { fromRow } from "@/features/properties/mapping";
import PropertyWizard from "@/features/properties/property-wizard";
import { loadCustomers, loadLocations } from "@/features/properties/queries";
import { can, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import PageHeader from "@/shared/components/ui/page-header";
import { firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Editar propiedad" };

const TABS = [
  { id: "datos", label: "Datos" },
  { id: "fotos", label: "Fotos" },
] as const;

async function Content({
  params,
  searchParams,
}: {
  params: PageProps<"/panel/propiedades/[id]">["params"];
  searchParams: PageProps<"/panel/propiedades/[id]">["searchParams"];
}) {
  const user = await requirePermission("properties.create");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const tab = firstParam((await searchParams).tab) === "fotos" ? "fotos" : "datos";

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select(
      "*, commune:communes(region_id), property_images(id, storage_key, width, height, position)",
    )
    .eq("id", id.data)
    .is("deleted_at", null)
    .order("position", { referencedTable: "property_images", ascending: true })
    .maybeSingle();
  if (!p) notFound();

  const [locations, customers, { data: own }] = await Promise.all([
    loadLocations(),
    loadCustomers(),
    supabase.from("property_private").select("data").eq("property_id", p.id).maybeSingle(),
  ]);

  return (
    <>
      <PageHeader
        back={{ href: "/panel/propiedades", label: "Volver a propiedades" }}
        title={p.title}
        description="Edita los datos y gestiona las fotos."
      />
      <nav
        aria-label="Secciones de la propiedad"
        className="bg-surface-2 flex w-fit gap-1 rounded-full p-1"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/panel/propiedades/${p.id}?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-full px-5 text-sm font-medium transition-colors ${
              tab === t.id ? "text-ink shadow-card bg-white" : "text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.id === "fotos" ? (
              <span className="text-muted ml-2 text-xs tabular-nums">
                {p.property_images.length}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>

      {tab === "datos" ? (
        <PropertyWizard
          initialPayload={fromRow(p, own?.data)}
          propertyId={p.id}
          catalogs={{ ...locations, customers }}
          canPublish={can(user, "properties.publish") || can(user, "properties.manage_all")}
        />
      ) : (
        <ImageManager
          propertyId={p.id}
          images={p.property_images.map((i) => ({
            id: i.id,
            prefix: i.storage_key,
            width: i.width,
            height: i.height,
          }))}
        />
      )}

      <hr className="border-line" />
      <section aria-labelledby="zona-peligro" className="flex flex-col gap-3">
        <h2 id="zona-peligro" className="text-lg font-semibold">
          Eliminar propiedad
        </h2>
        <p className="text-muted text-sm">
          La propiedad deja de mostrarse y se archiva. Puede recuperarse desde la base de datos.
        </p>
        <ActionForm action={deletePropertyAction}>
          <input type="hidden" name="id" value={p.id} />
          <div>
            <SubmitButton variant="danger" pendingLabel="Eliminando...">
              Eliminar propiedad
            </SubmitButton>
          </div>
        </ActionForm>
      </section>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/panel/propiedades/[id]">) {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <Suspense fallback={<FormSkeleton label="Cargando propiedad" />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
