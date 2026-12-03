import { RowsSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import ActivityList, { type ActivityRow } from "@/features/activity/activity-list";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import RefreshRequests from "@/features/requests/refresh-button";
import RetentionNotice from "@/features/activity/retention-notice";
import PageHeader from "@/shared/components/ui/page-header";
import Pagination from "@/shared/components/ui/pagination";
import { buildHref, firstParam, listParamsSchema } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Actividad" };

async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/panel/actividad">["searchParams"];
}) {
  const user = await requireActiveUser();
  const { pagina, por } = listParamsSchema.parse({
    por: firstParam((await searchParams).por),
    pagina: firstParam((await searchParams).pagina),
  });
  const supabase = await createClient();
  // La RLS entrega solo lo propio, o todo con activity.read_all.
  const { data, count } = await supabase
    .from("activity_log")
    .select(
      "id, action, entity_type, entity_id, label, created_at, actor_id, actor:profiles(first_name, last_name)",
      {
        count: "exact",
      },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((pagina - 1) * por, pagina * por - 1);

  return (
    <>
      <p className="text-muted text-sm">
        {can(user, "activity.read_all")
          ? "Actividad de todos los usuarios."
          : "Tu actividad reciente."}
      </p>
      <ActivityList rows={(data ?? []) as ActivityRow[]} currentUserId={user.id} />
      <Pagination
        page={pagina}
        total={count ?? 0}
        pageSize={por}
        hrefFor={(p) => buildHref("/panel/actividad", { pagina: p, por })}
        hrefForSize={(n) => buildHref("/panel/actividad", { por: n })}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/actividad">) {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Actividad"
        description="Registro de cambios en propiedades, clientes y contenidos."
        actions={<RefreshRequests />}
      />
      <RetentionNotice />
      <Suspense fallback={<RowsSkeleton label="Cargando actividad" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
