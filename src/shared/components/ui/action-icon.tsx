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

function Tip({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-accent pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover/act:opacity-100 group-focus-visible/act:opacity-100"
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
