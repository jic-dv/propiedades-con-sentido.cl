"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANG, langPath, LANG_META, type Lang } from "./config";
import { createT, type Messages, type T } from "./translate";

type I18n = {
  lang: Lang;
  t: T;
  /** Ruta de la web publica en el idioma actual. */
  path: (href: string) => string;
  numberLocale: string;
};

const fallback: I18n = {
  lang: DEFAULT_LANG,
  t: createT(undefined),
  path: (href) => href,
  numberLocale: LANG_META[DEFAULT_LANG].numberLocale,
};

const Ctx = createContext<I18n>(fallback);

/** Entrega idioma y traducciones a los componentes de cliente. En español no viaja ninguna traduccion. */
export function I18nProvider({
  lang,
  messages,
  children,
}: {
  lang: Lang;
  messages: Messages;
  children: React.ReactNode;
}) {
  const value = useMemo<I18n>(
    () => ({
      lang,
      t: createT(messages),
      path: (href) => langPath(lang, href),
      numberLocale: LANG_META[lang].numberLocale,
    }),
    [lang, messages],
  );
  return <Ctx value={value}>{children}</Ctx>;
}

export function useI18n(): I18n {
  return useContext(Ctx);
}
