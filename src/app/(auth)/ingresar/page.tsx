import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import RedirectIfSignedIn from "@/features/auth/components/redirect-if-signed-in";
import FormMessage from "@/features/auth/components/form-message";
import SignInForm from "@/features/auth/components/sign-in-form";
import { safeNextPath } from "@/lib/auth/safe-redirect";

export const metadata: Metadata = { title: "Ingresar" };

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  "contrasena-actualizada": {
    ok: true,
    text: "Tu contraseña fue actualizada. Ya puedes ingresar.",
  },
  deshabilitada: { ok: false, text: "Tu cuenta está deshabilitada. Contacta al administrador." },
};

async function SignIn({ searchParams }: { searchParams: PageProps<"/ingresar">["searchParams"] }) {
  const params = await searchParams;
  const pick = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const notice = NOTICES[pick(params.mensaje) ?? pick(params.motivo) ?? ""];
  const rawNext = pick(params.siguiente);
  const next = rawNext ? safeNextPath(rawNext) : undefined;

  return (
    <>
      {notice ? <FormMessage ok={notice.ok} message={notice.text} /> : null}
      <SignInForm next={next} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/ingresar">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Ingresar al panel</h1>
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense>
        <SignIn searchParams={searchParams} />
      </Suspense>
      <p className="text-sm">
        ¿Aún no tienes cuenta?{" "}
        <Link href="/registro" className="underline">
          Regístrate
        </Link>
      </p>
    </>
  );
}
