import "server-only";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa6";
import { LuBot, LuBuilding2, LuMessageSquareText, LuPhone, LuUserRound } from "react-icons/lu";
import { CHATBOT_TOPIC_LABEL, type ChatbotTopic } from "@/features/contact/chatbot-schema";
import { createClient } from "@/lib/supabase/server";
import CopyButton from "@/shared/components/ui/copy-button";
import { formatPhoneDisplay } from "@/shared/lib/phone";
import ContactReadToggle from "./contact-read-toggle";
import DeleteMessageButton from "./delete-message";

const when = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Santiago",
  });

export async function listChatbotLeads(f: { desde?: string; page: number; pageSize: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("chatbot_leads")
    .select(
      "id, first_name, last_name, phone, channel, topic, message, property_id, property_title, broker_name, created_at, read_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
  if (f.desde) query = query.gte("created_at", f.desde);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type ChatbotLeadRow = Awaited<ReturnType<typeof listChatbotLeads>>["rows"][number];

/** Respuesta sugerida para el primer contacto, segun lo que consulto la persona en el asistente. */
export function suggestedReply(
  r: Pick<ChatbotLeadRow, "first_name" | "topic" | "property_title" | "broker_name">,
): string {
  const hi = `Hola ${r.first_name}, te saluda ${r.broker_name ?? "el equipo de Propiedades con Sentido"}.`;
  switch (r.topic as ChatbotTopic) {
    case "propiedad":
      return `${hi} Recibimos tu consulta por «${r.property_title ?? "la propiedad"}» desde nuestro asistente. ¿Te acomoda que conversemos para resolver tus dudas o coordinar una visita?`;
    case "busqueda":
      return `${hi} Vimos que estás buscando propiedad. Cuéntame qué tipo, en qué comuna y tu presupuesto aproximado, y te envío opciones que calcen contigo, incluso algunas que aún no publicamos.`;
    case "propietario":
      return `${hi} Gracias por pensar en nosotros para tu propiedad. ¿Podemos agendar una llamada breve para conocerla y explicarte cómo te acompañamos en la venta o el arriendo?`;
    case "servicios":
      return `${hi} Gracias por tu interés en nuestros servicios. ¿Cuándo te acomoda una llamada para entender lo que necesitas y explicarte cómo trabajamos?`;
    case "equipo":
      return `${hi} Recibimos tu mensaje para nuestro equipo. ¿En qué te podemos ayudar?`;
    default:
      return `${hi} Recibimos tu consulta desde nuestro asistente virtual. ¿En qué te podemos ayudar?`;
  }
}

/** Solicitudes que llegan desde el asistente virtual (chatbot) de la web. Solo administracion. */
export default function ChatbotLeadList({ rows }: { rows: ChatbotLeadRow[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const name = `${r.first_name} ${r.last_name}`;
        const digits = r.phone.replace(/\D/g, "");
        const reply = suggestedReply(r);
        const whatsapp = r.channel === "whatsapp";
        return (
          <li
            key={r.id}
            className={`border-line shadow-card flex flex-col gap-3 rounded-2xl border border-l-4 bg-white p-4 sm:p-5 ${
              r.read_at === null ? "border-l-red-500" : "border-l-transparent"
            }`}
          >
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="bg-brand-blue grid size-10 shrink-0 place-items-center rounded-full text-white sm:size-11"
                >
                  <LuBot className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-pcs-pink font-semibold break-words">
                    {name}
                    {r.read_at === null ? (
                      <span className="sr-only"> (solicitud nueva)</span>
                    ) : null}
                  </h3>
                  <p className="text-muted text-sm">
                    Mensaje del chatbot ·{" "}
                    {CHATBOT_TOPIC_LABEL[r.topic as ChatbotTopic] ?? "Consulta"}
                  </p>
                </div>
              </div>
              <time dateTime={r.created_at} className="text-muted text-sm capitalize sm:text-right">
                {when(r.created_at)}
              </time>
            </div>

            <dl className="grid gap-2 text-base sm:grid-cols-3">
              <div>
                <dt className="text-muted text-sm">Teléfono del cliente</dt>
                <dd className="flex items-center gap-1.5">
                  <LuPhone aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <a
                    href={`tel:${r.phone}`}
                    className="text-ink font-medium underline-offset-4 hover:underline"
                  >
                    {formatPhoneDisplay(r.phone)}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Propiedad consultada</dt>
                <dd className="flex items-center gap-1.5">
                  <LuBuilding2 aria-hidden="true" className="text-muted size-4 shrink-0" />
                  {r.property_id ? (
                    <Link
                      href={`/panel/propiedades/${r.property_id}`}
                      className="text-ink font-medium underline-offset-4 hover:underline"
                    >
                      {r.property_title ?? "Ver propiedad"}
                    </Link>
                  ) : (
                    <span className="text-muted">{r.property_title ?? "Sin propiedad"}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">{whatsapp ? "Derivado a" : "Ejecutivo"}</dt>
                <dd className="flex items-center gap-1.5">
                  <LuUserRound aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <strong className="text-pcs-green font-semibold">
                    {r.broker_name ?? "Administración"}
                  </strong>
                </dd>
              </div>
            </dl>

            <p className="text-ink/90 bg-surface-2 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-sm font-medium">
              {whatsapp ? (
                <FaWhatsapp aria-hidden="true" className="size-4" />
              ) : (
                <LuPhone aria-hidden="true" className="size-4" />
              )}
              {whatsapp ? "Se derivó al WhatsApp del ejecutivo" : "Pidió que lo contacten"}
            </p>

            {r.message ? (
              <blockquote className="bg-surface-2 text-ink flex gap-2 rounded-xl px-4 py-3 text-base break-words">
                <LuMessageSquareText
                  aria-hidden="true"
                  className="text-muted mt-1 size-4 shrink-0"
                />
                <span>{r.message}</span>
              </blockquote>
            ) : null}

            <div className="border-line flex flex-col gap-2 rounded-xl border border-dashed p-3">
              <p className="text-muted text-sm font-medium">Respuesta sugerida</p>
              <p className="text-ink text-sm">{reply}</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${digits}?text=${encodeURIComponent(reply)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-pcs-green inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white"
                >
                  <FaWhatsapp aria-hidden="true" className="size-4" />
                  Responder por WhatsApp
                </a>
                <CopyButton value={reply} label="Texto" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <ContactReadToggle id={r.id} read={r.read_at !== null} kind="chatbot" />
              <DeleteMessageButton id={r.id} kind="chatbot" name={name} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
