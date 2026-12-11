import "server-only";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa6";
import { LuBuilding2, LuUserRound } from "react-icons/lu";
import { createClient } from "@/lib/supabase/server";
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

export async function listWhatsappLeads(f: { desde?: string; page: number; pageSize: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("whatsapp_leads")
    .select(
      "id, first_name, last_name, phone, property_id, property_title, broker_name, created_at, read_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
  if (f.desde) query = query.gte("created_at", f.desde);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type WhatsappLeadRow = Awaited<ReturnType<typeof listWhatsappLeads>>["rows"][number];

/** Consultas por WhatsApp: quien dejo sus datos antes de abrir el chat del ejecutivo, y por que propiedad. Solo administracion. */
export default function WhatsappLeadList({ rows }: { rows: WhatsappLeadRow[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const name = `${r.first_name} ${r.last_name}`;
        const digits = r.phone.replace(/\D/g, "");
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
                  className="bg-pcs-green grid size-10 shrink-0 place-items-center rounded-full text-white sm:size-11"
                >
                  <FaWhatsapp className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-ink font-semibold break-words">
                    {name}
                    {r.read_at === null ? <span className="sr-only"> (consulta nueva)</span> : null}
                  </h3>
                  <p className="text-muted text-sm">Mensaje de WhatsApp</p>
                </div>
              </div>
              <time dateTime={r.created_at} className="text-muted text-sm capitalize sm:text-right">
                {when(r.created_at)}
              </time>
            </div>

            <dl className="grid gap-2 text-base sm:grid-cols-3">
              <div>
                <dt className="text-muted text-sm">Teléfono del cliente</dt>
                <dd>
                  <a
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noopener noreferrer"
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
                    <span>{r.property_title ?? "Propiedad eliminada"}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Ejecutivo contactado</dt>
                <dd className="flex items-center gap-1.5">
                  <LuUserRound aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <strong className="text-pcs-green font-semibold">
                    {r.broker_name ?? "Sin ejecutivo"}
                  </strong>
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ContactReadToggle id={r.id} read={r.read_at !== null} kind="whatsapp" />
              <DeleteMessageButton id={r.id} kind="whatsapp" name={name} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
