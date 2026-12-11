import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/auth/dal";
import { availableTutorials, visibleTutorials } from "@/features/tutorials/access";
import { AUDIENCE_LABEL, tutorialSrc } from "@/features/tutorials/videos";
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
  // Cada persona ve solo lo que le corresponde (el menú ya lo oculta; aquí se exige en el servidor).
  const user = await requireActiveUser();
  if (visibleTutorials(user).length === 0) redirect("/panel?motivo=sin-permiso");
  const tutorials = await availableTutorials(user);
  const items = tutorials.map(({ id, audience, number, title, description }) => ({
    id,
    group: AUDIENCE_LABEL[audience],
    number,
    title,
    description,
    src: tutorialSrc(id),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tutoriales"
        description="Aprende a usar el CRM paso a paso. Elige un video de la lista y reprodúcelo."
      />
      {items.length === 0 ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center text-sm">
          Los videos de tutorial aún no están disponibles. Vuelve a revisar pronto.
        </p>
      ) : (
        <TutorialPlayer items={items} initialId={firstParam((await searchParams).video)} />
      )}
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
