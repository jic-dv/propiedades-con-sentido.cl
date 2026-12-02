import { redirect } from "next/navigation";

/** El modulo de solicitudes ahora es una pestana de Clientes; se conserva la ruta para enlaces antiguos. */
export default function Page() {
  redirect("/panel/clientes?tab=solicitudes");
}
