import { Suspense } from "react";
import AccountMenu from "./account-menu";
import Assistant from "./assistant/assistant";
import { MotionProvider } from "./motion/reveal";
import ScrollTop from "./scroll-top";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";
import SmoothAnchors from "./smooth-anchors";

/** Reserva el sitio del boton de cuenta mientras se lee la sesion, para que la cabecera no salte. */
function AccountSkeleton() {
  return (
    <span aria-hidden="true" className="bg-surface-2 block h-11 w-44 animate-pulse rounded-full" />
  );
}

/** `home`: en la portada el logo grande vive en el hero, la cabecera solo lleva la marca pequena y el menu. */
export default function PublicShell({
  children,
  home = false,
}: {
  children: React.ReactNode;
  home?: boolean;
}) {
  return (
    <>
      <a
        href="#contenido"
        className="bg-ink sr-only rounded px-3 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Saltar al contenido
      </a>
      <SiteHeader
        home={home}
        account={
          <Suspense fallback={<AccountSkeleton />}>
            <AccountMenu variant="dropdown" />
          </Suspense>
        }
        accountMobile={
          <Suspense fallback={null}>
            <AccountMenu variant="inline" />
          </Suspense>
        }
      />
      <div id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <MotionProvider>{children}</MotionProvider>
      </div>
      <Suspense fallback={null}>
        <SiteFooter />
      </Suspense>
      <SmoothAnchors />
      <ScrollTop />
      <Suspense fallback={null}>
        <Assistant />
      </Suspense>
    </>
  );
}
