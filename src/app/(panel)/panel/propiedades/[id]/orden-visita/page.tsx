import { DetailSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  OPERATION_LABEL,
  TYPE_LABEL,
  formatPrice,
  type Currency,
} from "@/features/properties/constants";
import { requirePermission } from "@/lib/auth/dal";
import { SITE_FOUNDER } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/shared/components/ui/page-header";
import { addressLine } from "@/features/visit-orders/format";
import OrderBuilder from "@/features/visit-orders/order-builder";
import { listClients, listExecutives } from "@/features/visit-orders/queries";

export const metadata: Metadata = { title: "Orden de visita" };

/** Fecha de hoy en Chile como "YYYY-MM-DD". */
function todayInChile(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
}

async function Content({
  params,
}: {
  params: PageProps<"/panel/propiedades/[id]/orden-visita">["params"];
}) {
  const user = await requirePermission("properties.create");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("properties")
    .select(
      "id, title, type, operation, price, currency, owner_id, customer_id, address, address_number, address_letter, commune:communes(name), property_images(storage_key, width, height, position)",
    )
    .eq("id", id.data)
    .is("deleted_at", null)
    .order("position", { referencedTable: "property_images", ascending: true })
    .maybeSingle();
  if (!p) notFound();

  const [executives, clients] = await Promise.all([listExecutives(), listClients()]);
  // Por defecto firma el ejecutivo dueño de la propiedad; si ya no esta activo, quien emite la orden.
  const defaultExecutiveId = executives.some((e) => e.id === p.owner_id)
    ? p.owner_id
    : (executives.find((e) => e.id === user.id)?.id ?? executives[0]?.id ?? user.id);
  const cover = p.property_images[0];

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          back={{ href: "/panel/propiedades", label: "Volver a propiedades" }}
          title="Orden de visita"
          description={p.title}
        />
      </div>
      <div className="mt-6">
        <OrderBuilder
          property={{
            id: p.id,
            title: p.title,
            typeLabel: TYPE_LABEL[p.type],
            operationLabel: OPERATION_LABEL[p.operation],
            priceLabel: formatPrice(Number(p.price), p.currency as Currency),
            address: addressLine(p),
            commune: p.commune?.name ?? "",
            coverKey: cover?.storage_key ?? null,
            coverWidth: cover?.width ?? null,
            coverHeight: cover?.height ?? null,
          }}
          executives={executives}
          clients={clients}
          defaultExecutiveId={defaultExecutiveId}
          defaultClientId={p.customer_id}
          today={todayInChile()}
          founder={SITE_FOUNDER}
        />
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/panel/propiedades/[id]/orden-visita">) {
  return (
    <Suspense fallback={<DetailSkeleton label="Preparando la orden" />}>
      <Content params={props.params} />
    </Suspense>
  );
}
