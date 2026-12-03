import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import SubmitButton from "@/features/auth/components/submit-button";
import { deleteClientAction, updateClientAction } from "@/features/clients/actions";
import ClientForm from "@/features/clients/client-form";
import { SOURCE_LABEL } from "@/features/clients/constants";
import { loadPropertyOptions } from "@/features/clients/queries";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Cliente" };

async function Content({ params }: { params: PageProps<"/panel/clientes/[id]">["params"] }) {
  const user = await requireActiveUser();
  if (!can(user, "clients.manage_own") && !can(user, "clients.manage_all")) {
    redirect("/panel?motivo=sin-permiso");
  }
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const { data: c } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id.data)
    .is("deleted_at", null)
    .maybeSingle();
  if (!c) notFound();

  const properties = await loadPropertyOptions();
  const s = (v: string | null) => v ?? "";
  const values = {
    first_name: c.first_name,
    last_name: s(c.last_name),
    email: s(c.email),
    phone: s(c.phone),
    status: c.status,
    property_id: s(c.property_id),
    message: s(c.message),
    notes: s(c.notes),
  };

  return (
    <>
      <PageHeader
        back={{ href: "/panel/clientes", label: "Volver a clientes" }}
        title={`${c.first_name} ${c.last_name ?? ""}`.trim()}
        description={`Origen: ${SOURCE_LABEL[c.source]}. Creado el ${new Date(c.created_at).toLocaleDateString("es-CL")}.`}
      />
      <ClientForm
        action={updateClientAction}
        values={values}
        properties={properties}
        clientId={c.id}
        submitLabel="Guardar cambios"
      />
      <hr className="border-line" />
      <section aria-labelledby="eliminar" className="flex flex-col gap-3">
        <h2 id="eliminar" className="text-lg font-semibold">
          Eliminar cliente
        </h2>
        <p className="text-muted text-sm">El contacto deja de mostrarse en el panel.</p>
        <ActionForm action={deleteClientAction}>
          <input type="hidden" name="id" value={c.id} />
          <div>
            <SubmitButton variant="danger" pendingLabel="Eliminando...">
              Eliminar cliente
            </SubmitButton>
          </div>
        </ActionForm>
      </section>
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/clientes/[id]">) {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<FormSkeleton label="Cargando cliente" />}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
