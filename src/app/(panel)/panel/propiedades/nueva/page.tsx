import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import PropertyWizard from "@/features/properties/property-wizard";
import { emptyPayload } from "@/features/properties/payload";
import { loadCustomers, loadLocations } from "@/features/properties/queries";
import { can, requirePermission } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Nueva propiedad" };

async function Content() {
  const user = await requirePermission("properties.create");
  const [locations, customers] = await Promise.all([loadLocations(), loadCustomers()]);
  const canPublish = can(user, "properties.publish") || can(user, "properties.manage_all");
  return (
    <PropertyWizard
      userId={user.id}
      initialPayload={emptyPayload(canPublish)}
      catalogs={{ ...locations, customers }}
      canPublish={canPublish}
    />
  );
}

export default function Page() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <PageHeader
        back={{ href: "/panel/propiedades", label: "Volver a propiedades" }}
        title="Nueva propiedad"
        description="Completa los pasos. Las imágenes se suben después de guardar."
      />
      <Suspense fallback={<FormSkeleton label="Cargando asistente" />}>
        <Content />
      </Suspense>
    </div>
  );
}
