import { BrandMark } from "@/features/public/brand-logo";

/**
 * Pantalla de carga del CRM: se ve mientras el servidor verifica la sesión y arma el panel (justo después de
 * ingresar o al recargar). Solo CSS, sin JavaScript, para que aparezca en el primer instante.
 */
export default function PanelSplash() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="from-accent-soft/60 fixed inset-0 z-50 grid place-items-center bg-gradient-to-b to-white"
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative grid size-28 place-items-center">
          {/* Anillo con los colores del logo girando alrededor de la marca. */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full [background:conic-gradient(from_0deg,var(--color-brand-blue),var(--color-brand-green),var(--color-brand-orange),var(--color-pcs-fuchsia),var(--color-brand-blue))] [mask:radial-gradient(farthest-side,transparent_calc(100%-4px),#000_calc(100%-3px))] motion-safe:animate-spin"
            style={{ animationDuration: "1.4s" }}
          />
          <span className="grid size-20 place-items-center rounded-full bg-white shadow-lg motion-safe:animate-pulse">
            <BrandMark className="size-12" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="font-display text-ink text-xl">Propiedades con Sentido</p>
          <p className="text-muted text-sm">Preparando tu panel...</p>
        </div>
      </div>
    </div>
  );
}
