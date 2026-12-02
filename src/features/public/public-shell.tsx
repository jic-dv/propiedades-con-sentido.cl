import Link from "next/link";

const linkClass = "inline-flex min-h-11 items-center px-2 text-sm hover:underline";

export default function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="bg-ink sr-only rounded px-3 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <header className="border-line border-b bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold">
            Propiedades con Sentido
          </Link>
          <nav aria-label="Principal" className="flex flex-wrap items-center gap-1">
            <Link href="/propiedades" className={linkClass}>
              Propiedades
            </Link>
            <Link href="/#contacto" className={linkClass}>
              Contacto
            </Link>
            <Link href="/ingresar" className={`${linkClass} text-muted`}>
              Acceso corredores
            </Link>
          </nav>
        </div>
      </header>
      <div id="contenido" className="flex flex-1 flex-col">
        {children}
      </div>
      <footer className="border-line bg-surface-2 border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm">
          <p className="text-muted">© Propiedades con Sentido</p>
          <nav aria-label="Legal" className="flex gap-1">
            <Link href="/terminos" className={linkClass}>
              Términos
            </Link>
            <Link href="/privacidad" className={linkClass}>
              Privacidad
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
