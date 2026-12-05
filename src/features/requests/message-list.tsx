import { CLIENT_STATUS_LABEL, CLIENT_STATUS_TONE } from "@/features/clients/constants";
import Badge from "@/shared/components/ui/badge";
import { LuMessageSquareText } from "react-icons/lu";
import MessageActions, { MessageContact, MessageMenu } from "./message-actions";
import { PropertyCell } from "./property-cell";
import type { RequestRow } from "./queries";

const fullName = (r: { first_name: string; last_name: string | null }) =>
  `${r.first_name} ${r.last_name ?? ""}`.trim();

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

/** Mensajes de contacto: quien escribio, cuando, a que propiedad y que dijo, con sus acciones. */
export default function MessageList({
  rows,
  showBroker,
}: {
  rows: RequestRow[];
  showBroker: boolean;
}) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const isNew = r.read_at === null;
        const name = fullName(r);
        return (
          <li
            key={r.id}
            className={`border-line shadow-card flex flex-col gap-4 rounded-2xl border border-l-4 bg-white p-4 sm:p-5 ${
              isNew ? "border-l-red-500" : "border-l-transparent"
            }`}
          >
            <header className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="bg-accent grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white sm:size-11"
              >
                {name.charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="font-medium break-words">
                    {name}
                    {isNew ? <span className="sr-only"> (mensaje nuevo)</span> : null}
                  </h3>
                  <Badge tone={CLIENT_STATUS_TONE[r.status]}>{CLIENT_STATUS_LABEL[r.status]}</Badge>
                </div>
                <p className="text-muted text-xs capitalize sm:text-sm">
                  {when(r.created_at)}
                  {showBroker && r.owner ? (
                    <span className="normal-case">
                      {" · Para "}
                      <strong className="text-pcs-green font-semibold">{fullName(r.owner)}</strong>
                    </span>
                  ) : null}
                </p>
                <MessageContact email={r.email} phone={r.phone} />
              </div>
              <MessageMenu id={r.id} read={!isNew} name={name} />
            </header>

            {r.property ? (
              <PropertyCell p={r.property} />
            ) : (
              <p className="text-muted flex items-center gap-2 text-sm">
                <LuMessageSquareText aria-hidden="true" className="size-4 shrink-0" />
                Contacto general, sin propiedad
              </p>
            )}

            <blockquote className="bg-surface-2 rounded-xl p-3 text-sm leading-relaxed break-words whitespace-pre-line sm:p-4">
              {r.message?.trim() ? (
                r.message
              ) : (
                <span className="text-muted">Sin mensaje escrito.</span>
              )}
            </blockquote>

            <MessageActions
              id={r.id}
              firstName={r.first_name}
              email={r.email}
              phone={r.phone}
              status={r.status}
              propertyTitle={r.property?.title ?? null}
            />
          </li>
        );
      })}
    </ul>
  );
}
