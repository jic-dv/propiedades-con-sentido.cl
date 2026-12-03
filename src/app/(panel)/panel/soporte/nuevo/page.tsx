import type { Metadata } from "next";
import { Suspense } from "react";
import NewTicketForm from "@/features/support/new-ticket-form";
import { requirePermission } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Nueva solicitud" };

async function Guard() {
  await requirePermission("support.create");
  return <NewTicketForm />;
}

export default function Page() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeader
        back={{ href: "/panel/soporte", label: "Volver a soporte" }}
        title="Nueva solicitud de soporte"
      />
      <Suspense>
        <Guard />
      </Suspense>
    </div>
  );
}
