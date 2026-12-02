"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import type { IconType } from "react-icons";
import { LuHouse, LuMenu, LuMessageCircle, LuSparkles, LuUsers, LuX } from "react-icons/lu";
import BrandLogo, { BrandMark } from "./brand-logo";

export const NAV: { href: string; label: string; icon: IconType; tint: string }[] = [
  { href: "/#propiedades", label: "Propiedades", icon: LuHouse, tint: "text-brand-blue-text" },
  { href: "/#servicios", label: "Servicios", icon: LuSparkles, tint: "text-brand-orange" },
  { href: "/#nosotros", label: "Nosotros", icon: LuUsers, tint: "text-brand-green" },
];

// Seccion visible -> enlace que se marca. Administracion e inversiones son parte de Servicios.
const SECTION_TO_NAV: Record<string, string> = {
  propiedades: "/#propiedades",
  servicios: "/#servicios",
  administracion: "/#servicios",
  inversiones: "/#servicios",
  nosotros: "/#nosotros",
  contacto: "/#contacto",
};

/** Cabecera fija con navegacion por secciones. `home`: marca el enlace de la seccion visible. */
export default function SiteHeader({ home }: { home: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!home) return;
    // La seccion que cruza la franja central de la pantalla es la activa.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(SECTION_TO_NAV[entry.target.id] ?? null);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of Object.keys(SECTION_TO_NAV)) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [home]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const contactActive = active === "/#contacto";

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 ${
        scrolled || !home
          ? "border-line/70 border-b bg-white/85 shadow-[0_8px_30px_-18px_oklch(0.27_0.08_265/0.35)] backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center"
          aria-label={home ? "Propiedades con Sentido, inicio" : undefined}
        >
          {home ? <BrandMark className="size-10" /> : <BrandLogo />}
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="border-line/80 shadow-card flex items-center gap-1 rounded-full border bg-white/80 p-1.5 backdrop-blur">
            {NAV.map(({ href, label, icon: Icon, tint }) => {
              const current = active === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "location" : undefined}
                    className={`group inline-flex min-h-10 items-center gap-2 rounded-full py-1 pr-4 pl-1.5 text-sm font-medium transition-all duration-300 ${
                      current ? "bg-accent text-white shadow-md" : "text-ink hover:bg-surface-2"
                    }`}
                  >
                    <span
                      className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                        current
                          ? "bg-white/15 text-white"
                          : `bg-surface-2 ${tint} group-hover:bg-white`
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/#contacto"
            aria-current={contactActive ? "location" : undefined}
            className="bg-accent group hidden min-h-11 items-center gap-2 rounded-full py-1 pr-5 pl-1.5 text-sm font-medium text-white shadow-md transition-all hover:brightness-125 md:inline-flex"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:rotate-12">
              <LuMessageCircle aria-hidden="true" className="size-4" />
            </span>
            Contáctanos
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
            className="border-line text-ink flex min-h-11 items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium shadow-sm md:hidden"
          >
            {open ? (
              <LuX aria-hidden="true" className="size-4" />
            ) : (
              <LuMenu aria-hidden="true" className="size-4" />
            )}
            Menú
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id={menuId}
          aria-label="Principal"
          className="border-line shadow-soft mx-4 mb-3 rounded-[1.75rem] border bg-white p-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {[
              ...NAV,
              {
                href: "/#contacto",
                label: "Contacto",
                icon: LuMessageCircle,
                tint: "text-brand-pink",
              },
            ].map(({ href, label, icon: Icon, tint }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active === href ? "location" : undefined}
                  className="text-ink hover:bg-surface flex min-h-12 items-center gap-3 rounded-2xl px-3 text-base font-medium"
                >
                  <span
                    className={`bg-surface-2 flex size-9 items-center justify-center rounded-full ${tint}`}
                  >
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
