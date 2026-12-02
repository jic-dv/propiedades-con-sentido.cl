import type { Metadata } from "next";
import { Suspense } from "react";
import FormMessage from "@/features/auth/components/form-message";
import { requireActiveUser } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Resumen" };

async function Notice({ searchParams }: { searchParams: PageProps<"/panel">["searchParams"] }) {
  const { motivo } = await searchParams;
  if (motivo !== "sin-permiso") return null;
  return <FormMessage ok={false} message="No tienes permiso para acceder a esa sección." />;
}

async function Header() {
  const user = await requireActiveUser();
  return (
    <PageHeader
      title={`Hola, ${user.firstName}`}
      description="Aquí verás las estadísticas de tus propiedades y clientes."
    />
  );
}

export default function Page({ searchParams }: PageProps<"/panel">) {
  return (
    <div className="flex flex-col gap-4">
      <Suspense>
        <Notice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-14" aria-hidden />}>
        <Header />
      </Suspense>
    </div>
  );
}
