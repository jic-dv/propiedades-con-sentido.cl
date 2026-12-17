import { Suspense } from "react";
import { LuHouse, LuLogIn } from "react-icons/lu";
import BackButton from "@/features/not-found/back-button";
import NotFoundView from "@/features/not-found/not-found-view";
import PublicNotFound from "@/features/not-found/public-not-found";
import RootSwitch from "@/features/not-found/root-switch";
import BrandLogo from "@/features/public/brand-logo";
import PublicShell from "@/features/public/public-shell";

/** URL que no existe en ninguna parte: dentro de /panel se ve como el panel y en el resto, como la web pública. */
export default function NotFound() {
  const site = (
    <PublicShell>
      <PublicNotFound lang="es" />
    </PublicShell>
  );
  const panel = (
    <main className="bg-surface flex min-h-screen flex-1 flex-col items-center justify-center gap-4 px-4 py-10">
      <BrandLogo />
      <NotFoundView
        title="Página no encontrada"
        description="Esta sección del panel no existe. Revisa el enlace o vuelve al resumen."
        primary={{ href: "/panel", label: "Ir al resumen", icon: LuHouse }}
        secondary={{ href: "/ingresar", label: "Ingresar", icon: LuLogIn }}
        extra={<BackButton fallback="/panel" label="Volver atrás" />}
      />
    </main>
  );
  return (
    <Suspense fallback={site}>
      <RootSwitch panel={panel} site={site} />
    </Suspense>
  );
}
