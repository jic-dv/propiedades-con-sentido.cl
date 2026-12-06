import Link from "next/link";
import type { ComponentProps } from "react";
import type { IconType } from "react-icons";

type Tone = "default" | "danger";

const BASE =
  "group/act relative grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2";
const TONES: Record<Tone, string> = {
  default: "text-accent hover:bg-accent hover:text-white",
  danger: "text-danger hover:bg-danger hover:text-white",
};

// El tooltip no existe en el layout hasta que se muestra (`hidden`): con solo opacidad 0 seguia ocupando
// espacio y, en la ultima columna de una tabla, sobresalia y creaba un scroll horizontal. Se alinea al
// borde derecho del boton para crecer hacia la izquierda y no salirse de la tabla.
function Tip({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-accent pointer-events-none absolute -top-9 right-0 z-20 hidden rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white shadow-md group-hover/act:block group-focus-visible/act:block"
    >
      {label}
    </span>
  );
}

export function ActionLink({
  href,
  label,
  icon: Icon,
  tone = "default",
  ...rest
}: { href: string; label: string; icon: IconType; tone?: Tone } & Omit<
  ComponentProps<typeof Link>,
  "href" | "children"
>) {
  return (
    <Link href={href} aria-label={label} className={`${BASE} ${TONES[tone]}`} {...rest}>
      <Icon aria-hidden="true" className="size-[1.05rem]" />
      <Tip label={label} />
    </Link>
  );
}

export function ActionButton({
  label,
  icon: Icon,
  tone = "default",
  ...rest
}: { label: string; icon: IconType; tone?: Tone } & Omit<ComponentProps<"button">, "children">) {
  return (
    <button type="button" aria-label={label} className={`${BASE} ${TONES[tone]}`} {...rest}>
      <Icon aria-hidden="true" className="size-[1.05rem]" />
      <Tip label={label} />
    </button>
  );
}
