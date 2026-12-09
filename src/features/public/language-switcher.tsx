"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LuCheck, LuChevronDown, LuGlobe } from "react-icons/lu";
import { LANG_META, LANGS, langPath, stripLang } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Misma pagina en otro idioma: se quita el prefijo actual y se agrega el nuevo. */
function useTargets() {
  const pathname = usePathname() ?? "/";
  const base = stripLang(pathname);
  return LANGS.map((l) => ({ lang: l, ...LANG_META[l], href: langPath(l, base) }));
}

/** Selector de idioma de la cabecera (escritorio): español primero, luego ingles, portugues, frances y aleman. */
export default function LanguageSwitcher() {
  const { lang, t } = useI18n();
  const targets = useTargets();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${LANG_META[lang].short} - ${t("Idioma")}`}
        title={t("Idioma")}
        onClick={() => setOpen((o) => !o)}
        className="border-line/80 text-ink hover:border-brand-blue/40 shadow-card inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-white/90 px-3 text-sm font-medium backdrop-blur transition-colors"
      >
        <LuGlobe aria-hidden="true" className="text-brand-blue-text size-4" />
        <span aria-hidden="true">{LANG_META[lang].short}</span>
        <LuChevronDown
          aria-hidden="true"
          className={`text-muted size-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.ul
            id={listId}
            style={{ transformOrigin: "top right" }}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="border-line shadow-soft absolute top-full right-0 z-40 mt-2 w-48 rounded-[1.25rem] border bg-white p-1.5"
          >
            {targets.map((l) => (
              <li key={l.lang}>
                <Link
                  href={l.href}
                  lang={l.htmlLang}
                  hrefLang={l.htmlLang}
                  title={l.label}
                  aria-current={l.lang === lang ? "true" : undefined}
                  onClick={() => setOpen(false)}
                  className="text-ink hover:bg-surface-2 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium transition-colors"
                >
                  {l.label}
                  {l.lang === lang ? (
                    <LuCheck aria-hidden="true" className="text-brand-blue-text size-4" />
                  ) : null}
                </Link>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** Version para el menu movil: los cinco idiomas a la vista. */
export function LanguageInline({ onNavigate }: { onNavigate?: () => void }) {
  const { lang, t } = useI18n();
  const targets = useTargets();
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted flex items-center gap-2 px-1 text-xs font-semibold tracking-widest uppercase">
        <LuGlobe aria-hidden="true" className="size-3.5" />
        {t("Idioma")}
      </p>
      <ul className="flex flex-wrap gap-2">
        {targets.map((l) => (
          <li key={l.lang}>
            <Link
              href={l.href}
              lang={l.htmlLang}
              hrefLang={l.htmlLang}
              title={l.label}
              aria-current={l.lang === lang ? "true" : undefined}
              onClick={onNavigate}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                l.lang === lang
                  ? "bg-brand-blue-text border-brand-blue-text text-white"
                  : "border-line text-ink hover:bg-surface-2 bg-white"
              }`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
