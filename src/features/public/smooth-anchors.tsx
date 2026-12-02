"use client";

import { useEffect } from "react";
import { isServiceTab, setServiceTab } from "./service-tab-store";

/** Desplaza suave hasta una seccion del home. Devuelve false si la seccion no esta en la pagina. */
export function scrollToSection(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  // Administracion e Inversiones comparten seccion: se elige la pestana antes de desplazarse.
  if (isServiceTab(id)) setServiceTab(id);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
  return true;
}

/**
 * Un solo oyente para todos los enlaces "/#seccion" de la web: en el home desplaza suave hasta la
 * seccion (la cabecera fija se respeta con scroll-padding-top). Desde otra pagina, el enlace navega
 * normalmente al home y el navegador baja a la seccion.
 */
export default function SmoothAnchors() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a[href^='/#']");
      if (!a || window.location.pathname !== "/") return;
      const id = a.getAttribute("href")!.slice(2);
      if (id && scrollToSection(id)) e.preventDefault();
    };
    // En captura: se adelanta al manejador de Link, que respeta defaultPrevented.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
