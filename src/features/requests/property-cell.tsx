import Link from "next/link";
import { LuBuilding2 } from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, formatPrice } from "@/features/properties/constants";
import PropertyImage from "@/features/properties/property-image";
import type { RequestRow } from "./queries";

type PropertyInfo = NonNullable<RequestRow["property"]>;

/** Propiedad consultada: foto, titulo, tipo y operacion, comuna y precio, con enlace a su ficha en el CRM. */
export function PropertyCell({ p }: { p: PropertyInfo }) {
  const cover = [...p.cover].sort((a, b) => a.position - b.position)[0];
  return (
    <Link
      href={`/panel/propiedades/${p.id}`}
      className="border-line hover:border-accent/40 hover:bg-accent-soft/50 flex w-full max-w-full items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 transition-colors sm:w-fit sm:min-w-64"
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
