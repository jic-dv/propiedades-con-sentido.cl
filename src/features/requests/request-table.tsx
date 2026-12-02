import Link from "next/link";
import { CLIENT_STATUS_LABEL, CLIENT_STATUS_TONE } from "@/features/clients/constants";
import Badge from "@/shared/components/ui/badge";
import { formatPhoneDisplay, phoneDigits } from "@/shared/lib/phone";
import RequestDetail from "./request-detail";
import type { RequestRow } from "./queries";

const fullName = (r: { first_name: string; last_name: string | null }) =>
  `${r.first_name} ${r.last_name ?? ""}`.trim();

const when = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Santiago",
  });

const whenLong = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Santiago",
  });

/** Tabla de solicitudes. `showBroker` agrega la columna del corredor (solo para quien ve todas). */
export default function RequestTable({
  rows,
  showBroker,
}: {
  rows: RequestRow[];
  showBroker: boolean;
}) {
  return (
    <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Solicitudes de propiedades</caption>
        <thead className="bg-accent text-white">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Fecha
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Solicitante
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Contacto
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Propiedad
            </th>
            {showBroker ? (
              <th scope="col" className="px-4 py-3 font-medium">
                Corredor
              </th>
            ) : null}
            <th scope="col" className="px-4 py-3 font-medium">
              Mensaje
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Estado
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              <span className="sr-only">Detalle</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-line border-t align-top">
              <td className="text-muted px-4 py-3 whitespace-nowrap">{when(r.created_at)}</td>
              <td className="px-4 py-3">
                <Link href={`/panel/clientes/${r.id}`} className="font-medium underline">
                  {fullName(r)}
                </Link>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  {r.email ? (
                    <a href={`mailto:${r.email}`} className="underline">
                      {r.email}
                    </a>
                  ) : null}
                  {r.phone ? (
                    <a href={`tel:+${phoneDigits(r.phone)}`} className="underline">
                      {formatPhoneDisplay(r.phone)}
                    </a>
                  ) : null}
                </div>
              </td>
              <td className="px-4 py-3">
                {r.property ? (
                  <Link href={`/panel/propiedades/${r.property.id}`} className="underline">
                    {r.property.title}
                  </Link>
                ) : (
                  <span className="text-muted">Consulta general</span>
                )}
              </td>
              {showBroker ? (
                <td className="px-4 py-3">{r.owner ? fullName(r.owner) : "-"}</td>
              ) : null}
              <td className="text-muted max-w-xs px-4 py-3">
                <p className="line-clamp-2">{r.message ?? "-"}</p>
              </td>
              <td className="px-4 py-3">
                <Badge tone={CLIENT_STATUS_TONE[r.status]}>{CLIENT_STATUS_LABEL[r.status]}</Badge>
              </td>
              <td className="px-4 py-3">
                <RequestDetail
                  detail={{
                    id: r.id,
                    name: fullName(r),
                    email: r.email,
                    phone: r.phone,
                    message: r.message,
                    when: whenLong(r.created_at),
                    status: CLIENT_STATUS_LABEL[r.status],
                    property: r.property ? { id: r.property.id, title: r.property.title } : null,
                    broker: r.owner ? fullName(r.owner) : null,
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
