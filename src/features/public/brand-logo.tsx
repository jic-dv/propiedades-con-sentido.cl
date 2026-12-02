// Logo recreado en vector: marca de cuatro rombos con casa y texto real (accesible y nitido en cualquier tamano).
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

/** Variante compacta (cabecera, pie) o completa con la leyenda de corredora boutique (portada). */
export default function BrandLogo({
  size = "sm",
  tone = "dark",
}: {
  size?: "sm" | "lg";
  /** "light": texto blanco para fondos azules (panel). */
  tone?: "dark" | "light";
}) {
  const lg = size === "lg";
  const light = tone === "light";
  return (
    <span className="inline-flex items-center gap-3">
      <BrandMark className={lg ? "size-20 sm:size-24" : "size-10"} />
      <span className="flex flex-col leading-none">
        <span
          className={`${light ? "text-white" : "text-ink"} leading-[0.95] font-semibold tracking-wide uppercase ${lg ? "text-2xl sm:text-4xl" : "text-sm"}`}
        >
          Propiedades
        </span>
        <span
          className={`${light ? "text-white" : "text-brand-blue-text"} leading-[0.95] font-extrabold tracking-wide uppercase ${lg ? "mt-0.5 text-3xl sm:text-5xl" : "-mt-px text-base"}`}
        >
          con sentido
        </span>
        <span
          className={`${light ? "text-white/80" : "text-ink"} leading-none font-medium uppercase ${lg ? "mt-1.5 text-xs tracking-[0.35em] sm:text-sm" : "mt-1 hidden text-[0.6rem] tracking-[0.3em] sm:block"}`}
        >
          Gestión inmobiliaria
        </span>
      </span>
    </span>
  );
}
