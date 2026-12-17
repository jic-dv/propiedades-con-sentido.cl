import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { LuArrowRight } from "react-icons/lu";
import { BrandMark } from "@/features/public/brand-logo";

export type NotFoundLink = { href: string; label: string; icon?: IconType };

/** El "404" de la marca: el cero es el logo. Se escala con el tamaño de letra del contenedor. */
function Code({ small }: { small: boolean }) {
  const digit = "from-brand-blue to-brand-green bg-gradient-to-b bg-clip-text text-transparent";
  return (
    <p
      aria-hidden="true"
      className={`font-display flex items-center justify-center gap-[0.04em] leading-none font-semibold select-none ${
        small ? "text-[5.5rem]" : "text-[clamp(6rem,26vw,12rem)]"
      }`}
    >
      <span className={digit}>4</span>
      <BrandMark className="size-[0.78em] motion-safe:animate-[nf-float_6s_ease-in-out_infinite]" />
      <span className={digit}>4</span>
    </p>
  );
}

/**
 * Página "no encontrada" de la marca. Sirve a la web pública, al panel y al ingreso: cambian los textos,
 * las acciones y los accesos rápidos, no la estructura. Es de servidor y no depende de ningún dato.
 */
export default function NotFoundView({
  title,
  description,
  primary,
  secondary,
  links = [],
  linksTitle,
  extra,
  small = false,
  headingId = "nf-titulo",
}: {
  title: string;
  description: string;
  primary: NotFoundLink;
  secondary?: NotFoundLink | ReactNode;
  links?: NotFoundLink[];
  linksTitle?: string;
  /** Acción adicional (por ejemplo "Volver atrás", que necesita el navegador). */
  extra?: ReactNode;
  /** Versión compacta, para dentro de una tarjeta. */
  small?: boolean;
  headingId?: string;
}) {
  const PrimaryIcon = primary.icon;
  return (
    <section
      aria-labelledby={headingId}
      className={`relative isolate flex w-full flex-col items-center text-center motion-safe:animate-[auth-in_0.6s_cubic-bezier(0.22,1,0.36,1)_both] ${
        small ? "gap-4" : "mx-auto max-w-2xl gap-6 px-4 py-12 sm:gap-8 sm:py-20"
      }`}
    >
      {small ? null : (
        <div
          aria-hidden="true"
          className="from-brand-blue/10 via-brand-green/5 absolute inset-x-0 -top-6 -z-10 h-72 rounded-full bg-gradient-to-b to-transparent blur-3xl"
        />
      )}
      <Code small={small} />
      <div className="flex flex-col items-center gap-2">
        <h1
          id={headingId}
          className={`font-display text-ink leading-tight ${small ? "text-2xl" : "text-3xl sm:text-4xl"}`}
        >
          {title}
        </h1>
        <p
          className={`text-muted max-w-prose text-pretty ${small ? "text-sm" : "text-base sm:text-lg"}`}
        >
          {description}
        </p>
      </div>

      <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Link
          href={primary.href}
          className="bg-brand-blue-text hover:bg-accent shadow-card inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-colors"
        >
          {PrimaryIcon ? <PrimaryIcon aria-hidden="true" className="size-4" /> : null}
          {primary.label}
        </Link>
        {secondary && typeof secondary === "object" && "href" in secondary ? (
          <Link
            href={(secondary as NotFoundLink).href}
            className="border-line text-ink hover:bg-surface-2 inline-flex min-h-12 items-center justify-center rounded-full border bg-white px-6 text-sm font-semibold transition-colors"
          >
            {(secondary as NotFoundLink).label}
          </Link>
        ) : (
          secondary
        )}
        {extra}
      </div>

      {links.length > 0 ? (
        <nav aria-label={linksTitle} className="flex w-full flex-col items-center gap-3">
          {linksTitle ? (
            <p className="text-muted text-xs font-semibold tracking-wider uppercase">
              {linksTitle}
            </p>
          ) : null}
          <ul className="grid w-full gap-2 sm:grid-cols-2">
            {links.map(({ href, label, icon: Icon }) => (
              <li key={href + label}>
                <Link
                  href={href}
                  className="group border-line text-ink hover:border-brand-blue/40 hover:bg-brand-blue/[0.04] flex min-h-12 items-center gap-3 rounded-2xl border bg-white px-4 text-left text-sm font-medium transition-colors"
                >
                  {Icon ? (
                    <span className="bg-accent-soft text-brand-blue-text grid size-8 shrink-0 place-items-center rounded-full">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                  ) : null}
                  <span className="flex-1">{label}</span>
                  <LuArrowRight
                    aria-hidden="true"
                    className="text-muted size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </section>
  );
}
