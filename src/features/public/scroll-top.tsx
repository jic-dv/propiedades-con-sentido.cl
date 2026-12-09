"use client";

import { useEffect, useState } from "react";
import { LuArrowUp } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";

/** Boton para volver arriba: aparece tras bajar una pantalla y media. */
export default function ScrollTop() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 1.5);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    document.getElementById("contenido")?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label={t("Volver arriba")}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={`border-line text-ink shadow-soft hover:bg-accent fixed bottom-6 left-4 z-40 flex size-12 items-center justify-center rounded-full border bg-white transition-all duration-300 hover:text-white sm:left-6 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <LuArrowUp aria-hidden="true" className="size-5" />
    </button>
  );
}
