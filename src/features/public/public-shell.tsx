import Link from "next/link";
import { Suspense } from "react";
import { LuArrowUpRight, LuMenu } from "react-icons/lu";
import Assistant from "./assistant/assistant";
import BrandLogo, { BrandMark } from "./brand-logo";
import ScrollTop from "./scroll-top";

const linkClass =
  "text-ink hover:text-brand-blue-text relative inline-flex min-h-11 items-center px-3 text-sm font-medium transition-colors after:absolute after:inset-x-3 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100";

const NAV = [
  { href: "/#nosotros", label: "Nosotros" },
  { href: "/#servicios", label: "Servicios" },
  { href: "/#propiedades", label: "Propiedades" },
  { href: "/administracion", label: "Administración" },
  { href: "/inversiones", label: "Inversiones" },
];

const ctaClass =
  "bg-accent inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white shadow-sm transition-all hover:brightness-125";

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
      <header className="border-line/70 sticky top-0 z-30 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center"
            aria-label={home ? "Propiedades con Sentido, inicio" : undefined}
          >
            {home ? <BrandMark className="size-10" /> : <BrandLogo />}
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={linkClass}>
                {n.label}
              </Link>
            ))}
            <Link href="/#contacto" className={`${ctaClass} ml-3`}>
              Contáctanos
              <LuArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </nav>
          <details className="group relative lg:hidden">
            <summary className="border-line text-ink flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium shadow-sm [&::-webkit-details-marker]:hidden">
              <LuMenu aria-hidden="true" className="size-4" />
              Menú
            </summary>
            <nav
              aria-label="Principal"
              className="shadow-soft border-line absolute right-0 mt-2 flex w-64 flex-col rounded-3xl border bg-white p-3"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={linkClass}>
                  {n.label}
                </Link>
              ))}
              <Link href="/#contacto" className={`${ctaClass} mt-2`}>
                Contáctanos
              </Link>
            </nav>
          </details>
        </div>
      </header>
      <div id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </div>
      <footer className="bg-surface-2 border-line relative overflow-hidden border-t">
        <div
          aria-hidden="true"
          className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
        />
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <BrandLogo />
            <p className="font-display text-ink max-w-xs text-xl italic">
              Una marca boutique. Un equipo que te acompaña.
            </p>
          </div>
          <nav aria-label="Secciones" className="flex flex-col">
            <p className="text-muted mb-2 text-xs font-semibold tracking-[0.25em] uppercase">
              Explorar
            </p>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={footerLink}>
                {n.label}
              </Link>
            ))}
            <Link href="/#contacto" className={footerLink}>
              Contacto
            </Link>
          </nav>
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
        </div>
        <p className="border-line text-muted border-t py-5 text-center text-xs">
          © Propiedades con Sentido · Gestión inmobiliaria
        </p>
      </footer>
      <ScrollTop />
      <Suspense fallback={null}>
        <Assistant />
      </Suspense>
    </>
  );
}
