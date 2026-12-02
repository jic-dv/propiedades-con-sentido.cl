import Link from "next/link";
import { CLIENT_STATUS_LABEL, CLIENT_STATUS_TONE } from "@/features/clients/constants";
import { LuBuilding2, LuMessageSquareText } from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import Badge from "@/shared/components/ui/badge";
import CopyButton from "@/shared/components/ui/copy-button";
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

type PropertyInfo = NonNullable<RequestRow["property"]>;

/** Propiedad consultada: foto, titulo, tipo y operacion, comuna y precio, con enlace a su ficha en el CRM. */
function PropertyCell({ p }: { p: PropertyInfo }) {
  const cover = [...p.cover].sort((a, b) => a.position - b.position)[0];
  return (
    <Link
      href={`/panel/propiedades/${p.id}`}
      className="border-line hover:border-accent/40 hover:bg-accent-soft/50 flex min-w-64 items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 transition-colors"
    >
      {cover ? (
        <PropertyImage
          prefix={cover.storage_key}
          variant="thumb"
          alt=""
          width={112}
          height={112}
          className="size-14 shrink-0 rounded-full object-cover ring-2 ring-white"
        />
      ) : (
        <span className="bg-surface-2 text-muted grid size-14 shrink-0 place-items-center rounded-full">
          <LuBuilding2 aria-hidden="true" className="size-5" />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-1 font-medium">{p.title}</span>
        <span className="text-muted text-xs">
          {TYPE_LABEL[p.type]} en {OPERATION_LABEL[p.operation].toLowerCase()}
          {p.commune?.name ? ` · ${p.commune.name}` : ""}
        </span>
        <span className="text-accent text-xs font-semibold">
          {formatPrice(p.price, p.currency)}
        </span>
      </span>
    </Link>
  );
}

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
              Correo
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Teléfono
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
                {r.email ? (
                  <div className="flex items-center gap-1">
                    <a href={`mailto:${r.email}`} className="break-all underline">
                      {r.email}
                    </a>
                    <CopyButton value={r.email} label="Correo" />
                  </div>
                ) : (
                  <span className="text-muted">-</span>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {r.phone ? (
                  <div className="flex items-center gap-1">
                    <a href={`tel:+${phoneDigits(r.phone)}`} className="underline">
                      {formatPhoneDisplay(r.phone)}
                    </a>
                    <CopyButton value={formatPhoneDisplay(r.phone)} label="Teléfono" />
                  </div>
                ) : (
                  <span className="text-muted">-</span>
                )}
              </td>
              <td className="px-4 py-3">
                {r.property ? (
                  <PropertyCell p={r.property} />
                ) : (
                  <span className="text-muted flex items-center gap-2 text-xs">
                    <LuMessageSquareText aria-hidden="true" className="size-4" />
                    Contacto general, sin propiedad
                  </span>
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
