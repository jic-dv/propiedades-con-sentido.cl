import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { can, requireActiveUser } from "@/lib/auth/dal";
import {
  AUDIENCE_LABEL,
  AUDIENCE_PERMISSIONS,
  TUTORIALS,
  tutorialPoster,
  tutorialSrc,
} from "@/features/tutorials/videos";
import TutorialPlayer from "@/features/tutorials/tutorial-player";
import { firstParam } from "@/shared/lib/list-params";
import PageHeader from "@/shared/components/ui/page-header";
import { DetailSkeleton } from "@/shared/components/ui/skeleton";

export const metadata: Metadata = { title: "Tutoriales" };

async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/panel/tutoriales">["searchParams"];
}) {
  // Cada persona recibe solo los videos de sus permisos (se filtra en el servidor).
  const user = await requireActiveUser();
  const visible = TUTORIALS.filter((t) =>
    AUDIENCE_PERMISSIONS[t.audience].some((p) => can(user, p)),
  );
  if (visible.length === 0) redirect("/panel?motivo=sin-permiso");
  const items = visible.map((t) => ({
    id: t.id,
    group: AUDIENCE_LABEL[t.audience],
    number: t.number,
    title: t.title,
    description: t.description,
    src: tutorialSrc(t),
    poster: tutorialPoster(t),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tutoriales"
        description="Aprende a usar el CRM paso a paso. Elige un video de la lista y reprodúcelo."
      />
      <TutorialPlayer items={items} initialId={firstParam((await searchParams).video)} />
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/tutoriales">) {
  return (
    <Suspense fallback={<DetailSkeleton label="Cargando tutoriales" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
