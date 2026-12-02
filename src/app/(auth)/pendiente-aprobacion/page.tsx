import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOutAction } from "@/features/auth/actions";
import { getAuthUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Cuenta pendiente de aprobación" };

async function Status() {
  const user = await getAuthUser();
  if (!user) redirect("/ingresar");
  if (user.status === "active") redirect("/panel");
  if (user.status === "disabled") redirect("/ingresar?motivo=deshabilitada");

  return (
    <>
      <p>
        Hola, {user.firstName}. Tu correo está confirmado. Un administrador debe aprobar tu cuenta
        antes de que puedas usar el panel. Te avisaremos cuando esté lista.
      </p>
      <form action={signOutAction}>
        <button
          type="submit"
          className="min-h-11 rounded-md border border-neutral-900 px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Cerrar sesión
        </button>
      </form>
    </>
  );
}

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Cuenta pendiente de aprobación</h1>
      <Suspense>
        <Status />
      </Suspense>
    </>
  );
}
