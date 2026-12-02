import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deletePropertyAction, updatePropertyAction } from "@/features/properties/actions";
import { formatAttributes, readAttributes, readFeatures } from "@/features/properties/features";
import ImageManager from "@/features/properties/image-manager";
import PropertyForm from "@/features/properties/property-form";
import { loadCommunes } from "@/features/properties/queries";
import { can, requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import PageHeader from "@/shared/components/ui/page-header";
import SubmitButton from "@/features/auth/components/submit-button";

export const metadata: Metadata = { title: "Editar propiedad" };

async function Content({ params }: { params: PageProps<"/panel/propiedades/[id]">["params"] }) {
  const user = await requirePermission("properties.create");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select("*, property_images(id, storage_key, width, height, position)")
    .eq("id", id.data)
    .is("deleted_at", null)
    .order("position", { referencedTable: "property_images", ascending: true })
    .maybeSingle();
  if (!p) notFound();

  const communes = await loadCommunes();
  const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  const values = {
    title: p.title,
    description: p.description,
    operation: p.operation,
    type: p.type,
    status: p.status,
    currency: p.currency,
    price: s(p.price),
    common_expenses_clp: s(p.common_expenses_clp),
    bedrooms: s(p.bedrooms),
    bathrooms: s(p.bathrooms),
    parking_spots: s(p.parking_spots),
    built_area_m2: s(p.built_area_m2),
    land_area_m2: s(p.land_area_m2),
    storage_units: s(p.storage_units),
    floors: s(p.floors),
    year_built: s(p.year_built),
    orientation: s(p.orientation),
    cadastral_roll: s(p.cadastral_roll),
    commune_id: s(p.commune_id),
    address: s(p.address),
    latitude: s(p.latitude),
    longitude: s(p.longitude),
    features: readFeatures(p.features).join(","),
    attributes: formatAttributes(readAttributes(p.attributes)),
  };

  return (
    <>
      <PageHeader title={p.title} description="Edita los datos y gestiona las imágenes." />
      <PropertyForm
        action={updatePropertyAction}
        values={values}
        communes={communes}
        canPublish={can(user, "properties.publish") || can(user, "properties.manage_all")}
        propertyId={p.id}
        submitLabel="Guardar cambios"
      />
      <hr className="border-line" />
      <ImageManager
        propertyId={p.id}
        images={p.property_images.map((i) => ({
          id: i.id,
          prefix: i.storage_key,
          width: i.width,
          height: i.height,
        }))}
      />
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

export default function Page({ params }: PageProps<"/panel/propiedades/[id]">) {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<p className="text-muted">Cargando...</p>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
