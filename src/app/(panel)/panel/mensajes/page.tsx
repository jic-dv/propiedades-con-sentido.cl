import { redirect } from "next/navigation";

/** El modulo Mensajes se unifico en Solicitudes de contacto; se conserva la ruta para enlaces antiguos. */
export default function Page() {
  redirect("/panel/solicitudes-contacto?tab=propiedades");
}
