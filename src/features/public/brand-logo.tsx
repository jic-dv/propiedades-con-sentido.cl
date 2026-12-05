import Image from "next/image";

/** Logo oficial (imagen recortada del archivo original). Se muestra identico en todas partes. */
export const LOGO_SRC = "/images/logo/logo-pcs.png";
const LOGO_W = 1169;
const LOGO_H = 330;

/**
 * Logo oficial de Propiedades con Sentido, tal cual viene en el archivo (sin redibujar ni cambiar colores).
 * Debajo va la leyenda "Corredora boutique" entre dos lineas; con `tagline=""` se oculta.
 */
export default function BrandLogo({
  size = "sm",
  className = "",
  tagline = "Corredora boutique",
}: {
  size?: "sm" | "lg";
  className?: string;
  tagline?: string;
  /** Se conserva por compatibilidad con los usos existentes; el logo oficial siempre es el mismo. */
  tone?: "dark" | "light" | "brand";
}) {
  const lg = size === "lg";
  return (
    <span className={`inline-flex w-fit flex-col ${lg ? "gap-2" : "gap-1"} ${className}`.trim()}>
      <Image
        src={LOGO_SRC}
        alt="Propiedades con Sentido, Gestión inmobiliaria"
        width={LOGO_W}
        height={LOGO_H}
        sizes={lg ? "(min-width: 640px) 24rem, 80vw" : "12rem"}
        className={lg ? "h-auto w-[min(24rem,80vw)]" : "h-11 w-auto max-w-44"}
      />
      {tagline ? (
        <span className="flex items-center gap-3" aria-hidden="true">
          <span className="bg-ink/30 h-px flex-1" />
          <span
            className={`text-ink leading-none font-medium whitespace-nowrap uppercase ${lg ? "text-[0.65rem] tracking-[0.28em] sm:text-xs" : "text-[0.52rem] tracking-[0.2em]"}`}
          >
            {tagline}
          </span>
          <span className="bg-ink/30 h-px flex-1" />
        </span>
      ) : null}
    </span>
  );
}

export function BrandMark({ className = "size-10" }: { className?: string }) {
  const d = "M0 -21 L21 0 L0 21 L-21 0 Z";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <g strokeLinejoin="round" strokeWidth="5">
        <path
          d={d}
          transform="translate(50 26)"
          fill="var(--color-brand-blue)"
          stroke="var(--color-brand-blue)"
        />
        <path
          d={d}
          transform="translate(26 50)"
          fill="var(--color-brand-orange)"
          stroke="var(--color-brand-orange)"
        />
        <path
          d={d}
          transform="translate(74 50)"
          fill="var(--color-brand-green)"
          stroke="var(--color-brand-green)"
        />
        <path
          d={d}
          transform="translate(50 74)"
          fill="var(--color-brand-pink)"
          stroke="var(--color-brand-pink)"
        />
      </g>
      <path d="M50 31 L65 45 H60 V62 H40 V45 H35 Z" fill="white" />
    </svg>
  );
}
