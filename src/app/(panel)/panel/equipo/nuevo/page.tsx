import type { Metadata } from "next";
import { Suspense } from "react";
import MemberForm from "@/features/team/member-form";
import { listCandidates } from "@/features/team/queries";
import { requirePermission } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";
import { FormSkeleton } from "@/shared/components/ui/skeleton";

export const metadata: Metadata = { title: "Agregar al equipo" };

async function Form() {
  await requirePermission("users.manage");
  const candidates = await listCandidates();
  return (
    <MemberForm
      mode="add"
      candidates={candidates.map((c) => ({
        id: c.id,
        label: `${c.first_name} ${c.last_name} · ${c.email}`,
      }))}
    />
  );
}

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/panel/equipo", label: "Volver al equipo" }}
        title="Agregar al equipo"
        description="La persona queda verificada y visible en la sección Nuestro equipo de la web."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Form />
      </Suspense>
    </div>
  );
}
