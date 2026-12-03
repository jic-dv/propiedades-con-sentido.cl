import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { createClientAction } from "@/features/clients/actions";
import ClientForm from "@/features/clients/client-form";
import { loadPropertyOptions } from "@/features/clients/queries";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { redirect } from "next/navigation";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Nuevo cliente" };

async function Content() {
  const user = await requireActiveUser();
  if (!can(user, "clients.manage_own") && !can(user, "clients.manage_all")) {
    redirect("/panel?motivo=sin-permiso");
  }
  const properties = await loadPropertyOptions();
  return (
    <ClientForm
      action={createClientAction}
      values={{}}
      properties={properties}
      submitLabel="Crear cliente"
    />
  );
}

export default function Page() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        back={{ href: "/panel/clientes", label: "Volver a clientes" }}
        title="Nuevo cliente"
      />
      <Suspense fallback={<FormSkeleton />}>
        <Content />
      </Suspense>
    </div>
  );
}
