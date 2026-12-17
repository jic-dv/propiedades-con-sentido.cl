import { LuBuilding2, LuHouse, LuMail, LuUsers } from "react-icons/lu";
import { langPath, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import NotFoundView from "./not-found-view";

/** 404 de la web pública, en el idioma de la ruta. Va dentro de la cabecera y el pie del sitio. */
export default function PublicNotFound({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const to = (href: string) => langPath(lang, href);
  return (
    <main className="flex flex-1 items-center">
      <NotFoundView
        title={t("Página no encontrada")}
        description={t(
          "La página que buscas no existe, cambió de dirección o la propiedad ya no está disponible.",
        )}
        primary={{ href: to("/"), label: t("Ir al inicio"), icon: LuHouse }}
        secondary={{ href: to("/#propiedades"), label: t("Ver propiedades") }}
        linksTitle={t("O ve directo a")}
        links={[
          { href: to("/#propiedades"), label: t("Propiedades"), icon: LuBuilding2 },
          { href: to("/#nosotros"), label: t("Nosotros"), icon: LuUsers },
          { href: to("/#contacto"), label: t("Contacto"), icon: LuMail },
        ]}
      />
    </main>
  );
}
