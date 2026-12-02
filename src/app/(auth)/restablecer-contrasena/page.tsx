import type { Metadata } from "next";
import UpdatePasswordForm from "@/features/auth/components/update-password-form";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Elige una nueva contraseña</h1>
      <UpdatePasswordForm />
    </>
  );
}
