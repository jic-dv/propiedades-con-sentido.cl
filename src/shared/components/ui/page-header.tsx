import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";

export default function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Boton para volver a la pagina de origen (todas las paginas internas lo traen). */
  back?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col gap-3">
      {back ? (
        <Link
          href={back.href}
          className="border-line text-ink hover:bg-surface-2 inline-flex min-h-10 w-fit items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium transition-colors"
        >
          <LuArrowLeft aria-hidden="true" className="size-4" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-ink text-3xl leading-tight tracking-tight sm:text-4xl">
            {title}
          </h1>
          <span
            aria-hidden="true"
            className="from-brand-blue via-brand-green to-brand-pink h-[3px] w-14 rounded-full bg-gradient-to-r"
          />
          {description ? <p className="text-muted mt-1 max-w-prose">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
