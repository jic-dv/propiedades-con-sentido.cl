import { redirect } from "next/navigation";

/** Las solicitudes pasaron a ser el modulo Mensajes; se conserva la ruta para enlaces antiguos. */
export default function Page() {
  redirect("/panel/mensajes");
}
