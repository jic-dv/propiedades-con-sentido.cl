import type { Metadata } from "next";
import { Suspense } from "react";
import { createPropertyAction } from "@/features/properties/actions";
import PropertyForm from "@/features/properties/property-form";
import { loadCommunes } from "@/features/properties/queries";
import { can, requirePermission } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Nueva propiedad" };

async function Content() {
  const user = await requirePermission("properties.create");
  const communes = await loadCommunes();
  return (
    <PropertyForm
      action={createPropertyAction}
      values={{}}
      communes={communes}
      canPublish={can(user, "properties.publish") || can(user, "properties.manage_all")}
      submitLabel="Crear propiedad"
    />
  );
}

export default function Page() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Nueva propiedad"
        description="Primero se guardan los datos; luego podrás subir las imágenes."
      />
      <Suspense fallback={<p className="text-muted">Cargando...</p>}>
        <Content />
      </Suspense>
    </div>
  );
}
