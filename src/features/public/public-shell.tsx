import Link from "next/link";
import { Suspense } from "react";
import Assistant from "./assistant/assistant";
import BrandLogo from "./brand-logo";
import { MotionProvider, Reveal } from "./motion/reveal";
import ScrollTop from "./scroll-top";
import SiteHeader from "./site-header";
import SmoothAnchors from "./smooth-anchors";

const FOOTER_NAV = [
  { href: "/#propiedades", label: "Propiedades" },
  { href: "/#servicios", label: "Servicios" },
  { href: "/#administracion", label: "Administración de arriendos" },
  { href: "/#inversiones", label: "Inversiones" },
  { href: "/#nosotros", label: "Nosotros" },
  { href: "/#contacto", label: "Contacto" },
];

const footerLink =
  "text-ink/80 hover:text-ink inline-flex min-h-10 items-center text-sm transition-colors";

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
      <SiteHeader home={home} />
      <div id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <MotionProvider>{children}</MotionProvider>
      </div>
      <footer className="bg-surface-2 border-line relative overflow-hidden border-t">
        <div
          aria-hidden="true"
          className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
        />
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
          <Reveal className="flex flex-col gap-4">
            <BrandLogo />
            <p className="font-display text-ink max-w-xs text-xl italic">
              Una marca boutique. Un equipo que te acompaña.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <nav aria-label="Secciones" className="flex flex-col">
              <p className="text-muted mb-2 text-xs font-semibold tracking-[0.25em] uppercase">
                Explorar
              </p>
              {FOOTER_NAV.map((n) => (
                <Link key={n.href} href={n.href} className={footerLink}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </Reveal>
          <Reveal delay={0.2}>
            <nav aria-label="Legal" className="flex flex-col">
              <p className="text-muted mb-2 text-xs font-semibold tracking-[0.25em] uppercase">
                Legal
              </p>
              <Link href="/terminos" className={footerLink}>
                Términos
              </Link>
              <Link href="/privacidad" className={footerLink}>
                Privacidad
              </Link>
              <Link href="/ingresar" className={footerLink}>
                Acceso corredores
              </Link>
            </nav>
          </Reveal>
        </div>
        <p className="border-line text-muted border-t py-5 text-center text-xs">
          © Propiedades con Sentido · Gestión inmobiliaria
        </p>
      </footer>
      <SmoothAnchors />
      <ScrollTop />
      <Suspense fallback={null}>
        <Assistant />
      </Suspense>
    </>
  );
}
