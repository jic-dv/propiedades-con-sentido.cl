import type { Metadata } from "next";
import Link from "next/link";
import RequestResetForm from "@/features/auth/components/request-reset-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Recuperar contraseña</h1>
      <RequestResetForm />
      <p className="text-sm">
        <Link href="/ingresar" className="underline">
          Volver a ingresar
        </Link>
      </p>
    </>
  );
}
