import type { Metadata } from "next";
import { Suspense } from "react";
import AvatarEditor from "@/features/profile/avatar-editor";
import PasswordForm from "@/features/profile/password-form";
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
    <div className="flex max-w-2xl flex-col gap-6">
      <section
        aria-labelledby="datos"
        className="border-line shadow-card rounded-2xl border bg-white p-5 sm:p-6"
      >
        <h2 id="datos" className="font-display text-ink mb-4 text-xl">
          Mis datos
        </h2>
        <div className="mb-6">
          <AvatarEditor
            mode="instant"
            firstName={user.firstName}
            lastName={user.lastName}
            avatarKey={user.avatarKey}
          />
        </div>
        <ProfileForm
          firstName={user.firstName}
          lastName={user.lastName}
          phone={data?.phone ?? null}
          email={user.email}
          role={user.role.name}
        />
      </section>
      <section
        aria-labelledby="clave"
        className="border-line shadow-card rounded-2xl border bg-white p-5 sm:p-6"
      >
        <h2 id="clave" className="font-display text-ink mb-1 text-xl">
          Cambiar contraseña
        </h2>
        <p className="text-muted mb-4 text-sm">
          Al cambiarla se cierran tus sesiones en otros dispositivos.
        </p>
        <PasswordForm />
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/panel", label: "Volver al resumen" }}
        title="Mi perfil"
        description="Actualiza tus datos de contacto y tu contraseña."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Profile />
      </Suspense>
    </div>
  );
}
