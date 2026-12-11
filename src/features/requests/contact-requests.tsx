import "server-only";
import { LuCircleCheck, LuCircleX } from "react-icons/lu";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import ContactReadToggle from "./contact-read-toggle";
import DeleteMessageButton from "./delete-message";
import { MessageContact } from "./message-actions";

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

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

export async function listContactRequests(f: { desde?: string; page: number; pageSize: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("contact_requests")
    .select("id, name, email, phone, message, terms_accepted, created_at, read_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
  if (f.desde) query = query.gte("created_at", f.desde);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type ContactRequestRow = Awaited<ReturnType<typeof listContactRequests>>["rows"][number];

/** Solicitudes del formulario de contacto del inicio: todos los datos de la persona y si acepto los terminos. */
export default function ContactRequestList({ rows }: { rows: ContactRequestRow[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => (
        <li
          key={r.id}
          className={`border-line shadow-card flex flex-col gap-3 rounded-2xl border border-l-4 bg-white p-4 sm:p-5 ${
            r.read_at === null ? "border-l-red-500" : "border-l-transparent"
          }`}
        >
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="bg-pcs-pink grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white sm:size-11"
                >
                  {initials(r.name)}
                </span>
                <h3 className="text-pcs-pink font-semibold break-words">
                  {r.name}
                  {r.read_at === null ? <span className="sr-only"> (solicitud nueva)</span> : null}
                </h3>
              </div>
              <MessageContact email={r.email} phone={r.phone} />
            </div>
            <time dateTime={r.created_at} className="text-muted text-xs capitalize sm:text-right">
              {when(r.created_at)}
            </time>
          </div>
          <blockquote className="bg-surface-2 text-ink rounded-xl px-4 py-3 text-sm whitespace-pre-line">
            {r.message}
          </blockquote>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-xs">
              {r.terms_accepted ? (
                <Badge tone="ok">
                  <LuCircleCheck aria-hidden="true" className="mr-1 inline size-3.5" />
                  Aceptó los términos
                </Badge>
              ) : (
                <Badge tone="warn">
                  <LuCircleX aria-hidden="true" className="mr-1 inline size-3.5" />
                  No aceptó los términos
                </Badge>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <ContactReadToggle id={r.id} read={r.read_at !== null} />
              <DeleteMessageButton id={r.id} kind="formulario" name={r.name} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
