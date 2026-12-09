import Image from "next/image";

/** Logo oficial (imagen recortada del archivo original). Se muestra identico en todas partes. */
export const LOGO_SRC = "/images/logo/logo-pcs.png";
const LOGO_W = 1169;
const LOGO_H = 330;

/**
 * Logo oficial de Propiedades con Sentido, tal cual viene en el archivo (sin redibujar ni cambiar colores).
 * Las lineas son bordes (no fondos) para que tambien salgan al imprimir. Debajo va la leyenda "Corredora boutique" entre dos lineas; con `tagline=""` se oculta.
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
  // Todo se dibuja en proporcion al ancho del logo (unidades cqw del contenedor), tomando como referencia el
  // logo grande de la portada: la leyenda mide 3,125% del ancho, con 0,28em entre letras, y las lineas
  // laterales quedan separadas por esa misma medida. Asi la "G" de "Gestion" cae siempre sobre la segunda "r"
  // de "Corredora", sea cual sea el tamano.
  return (
    <span
      className={`@container inline-flex flex-col ${lg ? "w-[min(24rem,80vw)]" : "w-[10.5rem]"} ${className}`.trim()}
    >
      <Image
        src={LOGO_SRC}
        alt="Propiedades con Sentido, Gestión inmobiliaria"
        title="Propiedades con Sentido"
        width={LOGO_W}
        height={LOGO_H}
        sizes={lg ? "(min-width: 640px) 24rem, 80vw" : "10.5rem"}
        className="h-auto w-full"
      />
      {tagline ? (
        <span className="mt-[2.083cqw] flex items-center gap-[3.125cqw]" aria-hidden="true">
          <span className="border-ink/30 h-0 flex-1 border-t" />
          <span className="text-ink text-[3.6cqw] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase">
            {tagline}
          </span>
          <span className="border-ink/30 h-0 flex-1 border-t" />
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
