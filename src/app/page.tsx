import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-3xl font-semibold">Sitio en construcción</h1>
      <p>
        <Link href="/ingresar" className="underline">
          Acceso para corredores
        </Link>
      </p>
    </main>
  );
}
