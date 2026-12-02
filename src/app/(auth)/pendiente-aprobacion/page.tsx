import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOutAction } from "@/features/auth/actions";
import { getAuthUser } from "@/lib/auth/dal";
import { buttonClasses } from "@/shared/components/ui/button";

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
        antes de que puedas usar el panel. Vuelve a ingresar más tarde: cuando esté aprobada,
        entrarás directo al panel.
      </p>
      <form action={signOutAction}>
        <button type="submit" className={buttonClasses("secondary")}>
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
