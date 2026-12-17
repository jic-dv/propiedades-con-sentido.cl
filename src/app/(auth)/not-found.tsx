import { LuLogIn } from "react-icons/lu";
import NotFoundView from "@/features/not-found/not-found-view";

export default function NotFound() {
  return (
    <NotFoundView
      small
      title="Enlace no válido"
      description="Esta página de acceso no existe o el enlace ya no sirve. Vuelve a ingresar para continuar."
      primary={{ href: "/ingresar", label: "Ir a ingresar", icon: LuLogIn }}
      secondary={{ href: "/", label: "Volver al sitio" }}
    />
  );
}
