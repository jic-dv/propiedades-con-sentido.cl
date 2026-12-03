import type { Metadata } from "next";
import { Suspense } from "react";
import ProfileForm from "@/features/profile/profile-form";
import { requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/shared/components/ui/page-header";
import { FormSkeleton } from "@/shared/components/ui/skeleton";

export const metadata: Metadata = { title: "Mi perfil" };

async function Profile() {
  const user = await requireActiveUser();
  const { data } = await (
    await createClient()
  )
    .from("profiles")
    .select("phone")
    .eq("id", user.id)
    .single();
  return (
    <div className="border-line shadow-card max-w-2xl rounded-2xl border bg-white p-5 sm:p-6">
      <ProfileForm
        firstName={user.firstName}
        lastName={user.lastName}
        phone={data?.phone ?? null}
        email={user.email}
        role={user.role.name}
      />
    </div>
  );
}

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/panel", label: "Volver al resumen" }}
        title="Mi perfil"
        description="Actualiza tu nombre y tu teléfono de contacto."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  );
}
