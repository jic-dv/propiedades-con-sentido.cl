"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/client";
import { OPERATION_EVENT } from "./property-explorer";

const itemClass =
  "text-ink hover:text-brand-blue-text inline-flex min-h-14 w-full items-center justify-center text-[0.65rem] font-semibold tracking-[0.1em] uppercase transition-colors sm:text-sm sm:tracking-[0.3em]";

/** Franja bajo el hero: Venta y Arriendo filtran la seccion de propiedades sin recargar la pagina. */
export default function OperationStrip() {
  const { t, path } = useI18n();
  const filter = (operation: "venta" | "arriendo") => () => {
    window.dispatchEvent(new CustomEvent(OPERATION_EVENT, { detail: operation }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("propiedades")
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <nav
      aria-label={t("Operaciones")}
      className="border-line relative border-t bg-white/85 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-6xl items-stretch divide-x divide-[var(--color-line)] px-4">
        <li className="flex-1 text-center">
          <button type="button" onClick={filter("venta")} className={itemClass}>
            {t("Venta")}
          </button>
        </li>
        <li className="flex-1 text-center">
          <button type="button" onClick={filter("arriendo")} className={itemClass}>
            {t("Arriendo")}
          </button>
        </li>
        <li className="flex-1 text-center">
          {/* En pantallas medianas y pequenas la palabra completa no cabe: se abrevia. Sin aria-label: el
              nombre accesible es el texto visible (la variante oculta no se lee) y el title da el nombre completo. */}
          <Link
            href={path("/#administracion")}
            title={t("Administración de arriendos")}
            className={itemClass}
          >
            <abbr title={t("Administración")} className="no-underline md:hidden">
              {t("Admin.")}
            </abbr>
            <span className="hidden md:inline">{t("Administración")}</span>
          </Link>
        </li>
        <li className="flex-1 text-center">
          <Link
            href={path("/#inversiones")}
            title={t("Asesoría para inversionistas")}
            className={itemClass}
          >
            {t("Inversión")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
