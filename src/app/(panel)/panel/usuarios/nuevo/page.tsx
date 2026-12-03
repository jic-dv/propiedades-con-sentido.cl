import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import NewUserForm from "@/features/users/components/new-user-form";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Crear usuario" };

async function Form() {
  await requirePermission("users.manage");
  const supabase = await createClient();
  const { data: roles } = await supabase.from("roles").select("id, name").order("name");
  return <NewUserForm roles={roles ?? []} />;
}

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Crear usuario"
        description="Da de alta a un corredor o administrador. La cuenta queda activa y recibe una invitación por correo."
        actions={
          <Link href="/panel/usuarios" className="text-sm underline">
            Volver a Usuarios
          </Link>
        }
      />
      <Suspense fallback={<FormSkeleton />}>
        <Form />
      </Suspense>
    </div>
  );
}
