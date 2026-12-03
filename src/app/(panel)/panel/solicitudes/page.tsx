import { redirect } from "next/navigation";

/** Las solicitudes pasaron a ser el modulo Solicitudes de contacto; se conserva la ruta para enlaces antiguos. */
export default function Page() {
  redirect("/panel/solicitudes-contacto?tab=propiedades");
}
