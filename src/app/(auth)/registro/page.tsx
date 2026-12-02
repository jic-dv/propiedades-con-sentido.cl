import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import RedirectIfSignedIn from "@/features/auth/components/redirect-if-signed-in";
import SignUpForm from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Crear cuenta de corredor</h1>
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <SignUpForm />
      <p className="text-sm">
        ¿Ya tienes cuenta?{" "}
        <Link href="/ingresar" className="underline">
          Ingresa
        </Link>
      </p>
    </>
  );
}
