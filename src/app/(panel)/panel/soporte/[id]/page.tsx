import { DetailSkeleton } from "@/shared/components/ui/skeleton";
import StickyActions from "@/shared/components/ui/sticky-actions";
import { inputClass } from "@/shared/components/ui/input-class";
import type { Metadata } from "next";
import SelectInput from "@/shared/components/ui/select-input";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import SubmitButton from "@/features/auth/components/submit-button";
import { replyTicketAction, setTicketStatusAction } from "@/features/support/actions";
import { TICKET_STATUS_LABEL, TICKET_STATUS_TONE, ticketStatuses } from "@/features/support/status";
import { can, requireActiveUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import ActionForm from "@/shared/components/ui/action-form";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Solicitud de soporte" };

async function Thread({ params }: { params: PageProps<"/panel/soporte/[id]">["params"] }) {
  const user = await requireActiveUser();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id, subject, status, created_at, author_id")
    .eq("id", id.data)
    .maybeSingle();
  if (!ticket) notFound();

  const { data: messages } = await supabase
    .from("support_messages")
    .select("id, body, created_at, author_id, author:profiles(first_name, last_name)")
    .eq("ticket_id", ticket.id)
    .order("created_at");

  const manage = can(user, "support.manage");
  const closed = ticket.status === "cerrado";

  return (
    <>
      <PageHeader
        back={{ href: "/panel/soporte", label: "Volver a soporte" }}
        title={ticket.subject}
        description={`Abierta el ${new Date(ticket.created_at).toLocaleDateString("es-CL")}`}
        actions={
          <Badge tone={TICKET_STATUS_TONE[ticket.status]}>
            {TICKET_STATUS_LABEL[ticket.status]}
          </Badge>
        }
      />

      <ol className="flex flex-col gap-3" aria-label="Conversación">
        {messages?.map((m) => {
          const mine = m.author_id === user.id;
          const name = m.author ? `${m.author.first_name} ${m.author.last_name}` : "Soporte";
          return (
            <li
              key={m.id}
              className={`max-w-2xl rounded-xl border p-4 ${mine ? "border-accent bg-accent-soft ml-auto" : "border-line bg-white"}`}
            >
              <p className="text-muted mb-1 text-xs">
                {mine ? "Tú" : name} · {new Date(m.created_at).toLocaleString("es-CL")}
              </p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </li>
          );
        })}
      </ol>

      {!closed ? (
        <ActionForm action={replyTicketAction}>
          <input type="hidden" name="ticketId" value={ticket.id} />
          <label htmlFor="body" className="text-sm font-medium">
            Responder
          </label>
          <textarea
            id="body"
            name="body"
            required
            rows={4}
            maxLength={5000}
            className={`${inputClass} py-2.5`}
          />
          <StickyActions>
            <SubmitButton pendingLabel="Enviando...">Enviar respuesta</SubmitButton>
          </StickyActions>
        </ActionForm>
      ) : (
        <p className="text-muted">Esta solicitud está cerrada.</p>
      )}

      {manage ? (
        <ActionForm action={setTicketStatusAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="ticketId" value={ticket.id} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="status" className="text-sm font-medium">
              Estado
            </label>
            <SelectInput
              id="status"
              name="status"
              defaultValue={ticket.status}
              options={[
                ...ticketStatuses.map((s) => ({ value: s, label: `${TICKET_STATUS_LABEL[s]}` })),
              ]}
            />
          </div>
          <SubmitButton variant="secondary" pendingLabel="Guardando...">
            Cambiar estado
          </SubmitButton>
        </ActionForm>
      ) : null}
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/soporte/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<DetailSkeleton label="Cargando solicitud" />}>
        <Thread params={params} />
      </Suspense>
    </div>
  );
}
