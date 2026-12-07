import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <p className="text-muted">La página que buscas no existe o ya no está disponible.</p>
      <Link href="/#propiedades" title="Ver propiedades" className="underline">
        Ver propiedades
      </Link>
    </main>
  );
}
