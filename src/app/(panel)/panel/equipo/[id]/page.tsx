import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { TEAM_TITLES, type TeamTitle } from "@/features/team/constants";
import MemberForm from "@/features/team/member-form";
import { getTeamMember } from "@/features/team/queries";
import RemoveMember from "@/features/team/remove-member";
import { requirePermission } from "@/lib/auth/dal";
import Avatar from "@/shared/components/ui/avatar";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";
import { FormSkeleton } from "@/shared/components/ui/skeleton";

export const metadata: Metadata = { title: "Integrante del equipo" };

async function Detail({ params }: { params: PageProps<"/panel/equipo/[id]">["params"] }) {
  await requirePermission("users.manage");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const m = await getTeamMember(id.data);
  if (!m || !m.team_code) notFound();
  // Recien retirada: se vuelve a la lista con el aviso, en lugar de mostrar un error.
  if (!m.team_verified_at) redirect("/panel/equipo?mensaje=equipo-retirado");
  const title = (m.team_title ?? "ejecutiva") as TeamTitle;
  return (
    <>
      <PageHeader
        back={{ href: "/panel/equipo", label: "Volver al equipo" }}
        title={`${m.first_name} ${m.last_name}`}
        description={TEAM_TITLES[title].label}
        actions={
          <Badge tone={m.status === "active" ? "ok" : "danger"}>
            {m.status === "active" ? "Visible en la web" : "Cuenta inactiva: no se muestra"}
          </Badge>
        }
      />
      <div className="flex max-w-xl items-center gap-4">
        <Avatar
          avatarKey={m.avatar_key}
          firstName={m.first_name}
          lastName={m.last_name}
          className="size-20 text-2xl"
        />
        <p className="text-muted text-sm">
          La foto es la del perfil de la persona. Si falta, se muestran sus iniciales.
        </p>
      </div>
      <MemberForm
        mode="edit"
        userId={m.id}
        defaults={{
          title: m.team_title ?? "ejecutiva",
          communes: m.team_communes.join(", "),
          code: m.team_code ?? "",
          email: m.team_email ?? "",
          form: m.team_form,
          position: m.team_position,
        }}
      />
      <section
        aria-labelledby="retirar"
        className="border-line shadow-card flex max-w-xl flex-col gap-3 rounded-2xl border bg-white p-5"
      >
        <h2 id="retirar" className="text-danger text-lg font-semibold">
          Retirar del equipo
        </h2>
        <p className="text-muted text-sm">
          Deja de aparecer en la web. Su cuenta y sus datos se conservan, y puedes volver a
          agregarla cuando quieras.
        </p>
        <RemoveMember userId={m.id} />
      </section>
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/equipo/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<FormSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
