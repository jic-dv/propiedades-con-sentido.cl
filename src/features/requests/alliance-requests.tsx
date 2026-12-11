import "server-only";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuBriefcase,
  LuBuilding2,
  LuExternalLink,
  LuHandshake,
  LuLightbulb,
  LuMail,
  LuMessageSquareText,
  LuPhone,
} from "react-icons/lu";
import { ALLIANCE_PROPOSAL_LABEL, type AllianceProposal } from "@/features/contact/alliance-schema";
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

export async function listAllianceRequests(f: { desde?: string; page: number; pageSize: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("alliance_requests")
    .select(
      "id, first_name, last_name, role, brokerage, proposal_type, interest, reason, phone, email, social_links, created_at, read_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
  if (f.desde) query = query.gte("created_at", f.desde);
  const { data, count } = await query;
  return { rows: data ?? [], count: count ?? 0 };
}

export type AllianceRow = Awaited<ReturnType<typeof listAllianceRequests>>["rows"][number];

/** "https://www.instagram.com/tu.corredora/" -> "instagram.com/tu.corredora" */
function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}

/** Solicitudes de colaboración inmobiliaria que envían otros corredores desde el pie de la web. Solo administración. */
export default function AllianceRequestList({ rows }: { rows: AllianceRow[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const name = `${r.first_name} ${r.last_name}`;
        const digits = r.phone.replace(/\D/g, "");
        const reply = `Hola ${r.first_name}, te saluda el equipo de Propiedades con Sentido. Recibimos tu propuesta de colaboración desde nuestra web y nos gustaría conversarla contigo.`;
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
                  <LuHandshake className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-pcs-pink font-semibold break-words">
                    {name}
                    {r.read_at === null ? (
                      <span className="sr-only"> (solicitud nueva)</span>
                    ) : null}
                  </h3>
                  <p className="text-muted text-sm">Colaboración inmobiliaria</p>
                </div>
              </div>
              <time dateTime={r.created_at} className="text-muted text-sm capitalize sm:text-right">
                {when(r.created_at)}
              </time>
            </div>

            <p className="bg-surface-2 text-ink inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-sm font-medium">
              <LuHandshake aria-hidden="true" className="size-4" />
              {ALLIANCE_PROPOSAL_LABEL[r.proposal_type as AllianceProposal] ?? "Colaboración"}
            </p>

            <dl className="grid gap-2 text-base sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-muted text-sm">Rol</dt>
                <dd className="flex items-center gap-1.5">
                  <LuBriefcase aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <span className="text-ink font-medium break-words">{r.role}</span>
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Corredora</dt>
                <dd className="flex items-center gap-1.5">
                  <LuBuilding2 aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <strong className="text-pcs-green font-semibold break-words">
                    {r.brokerage}
                  </strong>
                </dd>
              </div>
              <div>
                <dt className="text-muted text-sm">Celular</dt>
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
              <div className="min-w-0">
                <dt className="text-muted text-sm">Correo</dt>
                <dd className="flex items-center gap-1.5">
                  <LuMail aria-hidden="true" className="text-muted size-4 shrink-0" />
                  <a
                    href={`mailto:${r.email}`}
                    className="text-ink font-medium break-all underline-offset-4 hover:underline"
                  >
                    {r.email}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-1.5">
              <p className="text-muted text-sm">Redes sociales (para verificar que es corredora)</p>
              <ul className="flex flex-wrap gap-2">
                {r.social_links.map((url) => (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="border-line text-brand-blue-text hover:bg-surface-2 inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium break-all transition-colors"
                    >
                      <LuExternalLink aria-hidden="true" className="size-4 shrink-0" />
                      {shortUrl(url)}
                      <span className="sr-only"> (se abre en una pestaña nueva)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <blockquote className="bg-surface-2 text-ink flex gap-2 rounded-xl px-4 py-3 text-base break-words">
                <LuLightbulb aria-hidden="true" className="text-muted mt-1 size-4 shrink-0" />
                <span>
                  <span className="text-muted block text-sm">Descripción de interés</span>
                  <span className="whitespace-pre-line">{r.interest}</span>
                </span>
              </blockquote>
              <blockquote className="bg-surface-2 text-ink flex gap-2 rounded-xl px-4 py-3 text-base break-words">
                <LuMessageSquareText
                  aria-hidden="true"
                  className="text-muted mt-1 size-4 shrink-0"
                />
                <span>
                  <span className="text-muted block text-sm">Por qué quiere colaborar</span>
                  <span className="whitespace-pre-line">{r.reason}</span>
                </span>
              </blockquote>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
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
              <div className="flex flex-wrap items-center gap-2">
                <ContactReadToggle id={r.id} read={r.read_at !== null} kind="alianza" />
                <DeleteMessageButton id={r.id} kind="alianza" name={name} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
