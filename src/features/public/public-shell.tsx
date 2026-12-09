import { Suspense } from "react";
import { DEFAULT_LANG, LANG_META, type Lang } from "@/lib/i18n/config";
import { I18nProvider } from "@/lib/i18n/client";
import { getMessages, getT } from "@/lib/i18n/server";
import AccountMenu from "./account-menu";
import Assistant from "./assistant/assistant";
import { MotionProvider } from "./motion/reveal";
import ScrollTop from "./scroll-top";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";
import SmoothAnchors from "./smooth-anchors";

/**
 * `home`: en la portada el logo grande vive en el hero, la cabecera solo lleva la marca pequena y el menu.
 * `lang`: idioma de la pagina; los componentes de cliente reciben sus traducciones por contexto.
 */
export default function PublicShell({
  children,
  home = false,
  lang = DEFAULT_LANG,
}: {
  children: React.ReactNode;
  home?: boolean;
  lang?: Lang;
}) {
  const t = getT(lang);
  return (
    <I18nProvider lang={lang} messages={getMessages(lang)}>
      {/* El <html> es compartido con el panel (siempre en español): el idioma de esta pagina se declara aqui. */}
      <div lang={LANG_META[lang].htmlLang} className="contents">
        <a
          href="#contenido"
          title={t("Saltar al contenido")}
          className="bg-ink sr-only rounded px-3 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          {t("Saltar al contenido")}
        </a>
        <SiteHeader
          home={home}
          account={<AccountMenu variant="dropdown" />}
          accountMobile={<AccountMenu variant="inline" />}
        />
        <div id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          <MotionProvider>{children}</MotionProvider>
        </div>
        <Suspense fallback={null}>
          <SiteFooter lang={lang} />
        </Suspense>
        <SmoothAnchors />
        <ScrollTop />
        <Suspense fallback={null}>
          <Assistant />
        </Suspense>
      </div>
    </I18nProvider>
  );
}
