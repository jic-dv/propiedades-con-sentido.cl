import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import VerifyLinkForm from "@/features/auth/components/verify-link-form";
import { verifyLinkSchema } from "@/lib/auth/schemas";

export const metadata: Metadata = { title: "Confirmar", robots: { index: false, follow: false } };

async function Confirm({
  searchParams,
}: {
  searchParams: PageProps<"/auth/confirmar">["searchParams"];
}) {
  const params = await searchParams;
  const parsed = verifyLinkSchema.safeParse({
    tokenHash: typeof params.token_hash === "string" ? params.token_hash : undefined,
    type: typeof params.type === "string" ? params.type : undefined,
  });

  if (!parsed.success) {
    return (
      <>
        <p role="alert">El enlace no es válido o ya fue utilizado.</p>
        <Link href="/ingresar" className="underline">
          Ir a ingresar
        </Link>
      </>
    );
  }
  return <VerifyLinkForm tokenHash={parsed.data.tokenHash} type={parsed.data.type} />;
}

export default function Page({ searchParams }: PageProps<"/auth/confirmar">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold">Confirma para continuar</h1>
      <Suspense>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
