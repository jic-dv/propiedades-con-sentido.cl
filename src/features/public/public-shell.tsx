import Link from "next/link";
import BrandLogo, { BrandMark } from "./brand-logo";

const linkClass =
  "text-ink hover:text-brand-blue-text inline-flex min-h-11 items-center px-3 text-sm font-medium transition-colors";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/#nosotros", label: "Nosotros" },
  { href: "/propiedades", label: "Propiedades" },
  { href: "/#servicios", label: "Servicios" },
];

const ctaClass =
  "bg-accent inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium text-white transition-all hover:brightness-125";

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
        className="bg-ink sr-only rounded px-3 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <header className="border-line sticky top-0 z-30 border-b bg-white/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center"
            aria-label={home ? "Propiedades con Sentido, inicio" : undefined}
          >
            {home ? <BrandMark className="size-10" /> : <BrandLogo />}
          </Link>
          <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={linkClass}>
                {n.label}
              </Link>
            ))}
            <Link href="/#contacto" className={`${ctaClass} ml-2`}>
              Contáctanos
            </Link>
          </nav>
          <details className="group relative md:hidden">
            <summary className="border-line text-ink flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
              Menú
            </summary>
            <nav
              aria-label="Principal"
              className="shadow-soft border-line absolute right-0 mt-2 flex w-60 flex-col rounded-2xl border bg-white p-2"
            >
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={linkClass}>
                  {n.label}
                </Link>
              ))}
              <Link href="/#contacto" className={`${ctaClass} mt-1`}>
                Contáctanos
              </Link>
            </nav>
          </details>
        </div>
      </header>
      <div id="contenido" className="flex flex-1 flex-col">
        {children}
      </div>
      <footer className="border-line bg-surface-2 border-t">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <BrandLogo />
            <p className="text-muted max-w-xs text-sm">
              Una marca boutique. Un equipo que te acompaña.
            </p>
          </div>
          <nav aria-label="Secciones" className="flex flex-col text-sm">
            <p className="text-ink mb-1 font-semibold">Explorar</p>
            {NAV.slice(1).map((n) => (
              <Link key={n.href} href={n.href} className={`${linkClass} -ml-3`}>
                {n.label}
              </Link>
            ))}
            <Link href="/administracion" className={`${linkClass} -ml-3`}>
              Administración
            </Link>
            <Link href="/inversiones" className={`${linkClass} -ml-3`}>
              Inversiones
            </Link>
            <Link href="/#contacto" className={`${linkClass} -ml-3`}>
              Contacto
            </Link>
          </nav>
          <nav aria-label="Legal" className="flex flex-col text-sm">
            <p className="text-ink mb-1 font-semibold">Legal</p>
            <Link href="/terminos" className={`${linkClass} -ml-3`}>
              Términos
            </Link>
            <Link href="/privacidad" className={`${linkClass} -ml-3`}>
              Privacidad
            </Link>
            <Link href="/ingresar" className={`${linkClass} text-muted -ml-3`}>
              Acceso corredores
            </Link>
          </nav>
        </div>
        <p className="border-line text-muted border-t py-4 text-center text-xs">
          © Propiedades con Sentido
        </p>
      </footer>
    </>
  );
}
