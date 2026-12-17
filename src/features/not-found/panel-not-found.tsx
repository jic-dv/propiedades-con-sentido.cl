import { LuHouse } from "react-icons/lu";
import { NAV_ITEMS } from "@/features/panel/nav";
import { can, requireActiveUser } from "@/lib/auth/dal";
import BackButton from "./back-button";
import NotFoundView from "./not-found-view";

/** 404 del panel: lleva solo a las secciones a las que esta persona tiene acceso. */
export default async function PanelNotFound() {
  const user = await requireActiveUser();
  const links = NAV_ITEMS.filter(
    (i) => i.href !== "/panel" && (!i.anyOf || i.anyOf.some((p) => can(user, p))),
  )
    .slice(0, 4)
    .map(({ href, label }) => ({ href, label }));
  return (
    <NotFoundView
      title="Página no encontrada"
      description="Este registro o sección no existe, fue eliminado o no tienes acceso a él. Revisa el enlace o vuelve al panel."
      primary={{ href: "/panel", label: "Ir al resumen", icon: LuHouse }}
      extra={<BackButton fallback="/panel" label="Volver atrás" />}
      linksTitle="Secciones frecuentes"
      links={links}
    />
  );
}
