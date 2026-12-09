"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Suspense, useEffect, useId, useState } from "react";
import type { IconType } from "react-icons";
import { LuArrowUpRight, LuHouse, LuMessageCircle, LuSparkles, LuUsers } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";
import BrandLogo, { BrandMark } from "./brand-logo";
import LanguageSwitcher, { LanguageInline } from "./language-switcher";

export const NAV: {
  href: string;
  label: string;
  hint: string;
  icon: IconType;
  tint: string;
}[] = [
  {
    href: "/#propiedades",
    label: "Propiedades",
    hint: "Venta y arriendo",
    icon: LuHouse,
    tint: "text-brand-blue-text",
  },
  {
    href: "/#servicios",
    label: "Servicios",
    hint: "Cómo te acompañamos",
    icon: LuSparkles,
    tint: "text-brand-orange",
  },
  {
    href: "/#nosotros",
    label: "Nosotros",
    hint: "Conoce a la corredora",
    icon: LuUsers,
    tint: "text-brand-green",
  },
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

const EASE = [0.22, 1, 0.36, 1] as const;

/** Hamburguesa que se transforma en X: la linea de arriba y la de abajo se cruzan, la del medio se retira. */
function MenuIcon({ open }: { open: boolean }) {
  const line = "absolute left-0 h-0.5 w-5 rounded-full";
  const spring = { type: "spring", stiffness: 420, damping: 30 } as const;
  const tone = open ? "bg-white" : "bg-ink";
  return (
    <span aria-hidden="true" className="relative block h-3.5 w-5">
      <motion.span
        className={`${line} ${tone} transition-colors`}
        initial={false}
        animate={open ? { top: 6, rotate: 45 } : { top: 0, rotate: 0 }}
        transition={spring}
      />
      <motion.span
        className={`${line} ${tone} top-[6px] origin-center transition-colors`}
        initial={false}
        animate={open ? { opacity: 0, scaleX: 0.2 } : { opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.18 }}
      />
      <motion.span
        className={`${line} ${tone} transition-colors`}
        initial={false}
        animate={open ? { top: 6, rotate: -45 } : { top: 12, rotate: 0 }}
        transition={spring}
      />
    </span>
  );
}

/** Cabecera fija con navegacion por secciones. `home`: marca el enlace de la seccion visible. */
export default function SiteHeader({
  home,
  account,
  accountMobile,
}: {
  home: boolean;
  /** Menu "Ir a mi cuenta" (escritorio y movil), armado en el servidor porque lee la sesion. */
  account?: React.ReactNode;
  accountMobile?: React.ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const { t, path } = useI18n();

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

  // Menu abierto: Escape lo cierra y la pagina de fondo no se desplaza.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const contactActive = active === "/#contacto";
  const solid = scrolled || !home || open;

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="overlay"
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 bg-[oklch(0.2_0.05_248.5/0.4)] backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        ) : null}
      </AnimatePresence>

      <header
        className={`sticky top-0 z-30 transition-all duration-300 ${
          solid
            ? "border-line/70 border-b bg-white/90 shadow-[0_8px_30px_-18px_oklch(0.27_0.08_248.5/0.35)] backdrop-blur-md"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href={path("/")}
            title={t("Propiedades con Sentido, inicio")}
            onClick={() => setOpen(false)}
            className="inline-flex min-h-11 items-center"
          >
            <BrandLogo />
          </Link>

          <nav aria-label={t("Principal")} className="hidden lg:block">
            <ul className="border-line/80 shadow-card flex items-center gap-1 rounded-full border bg-white/80 p-1.5 backdrop-blur">
              {NAV.map(({ href, label, icon: Icon, tint }) => {
                const current = active === href;
                return (
                  <li key={href}>
                    <Link
                      href={path(href)}
                      title={t(label)}
                      aria-current={current ? "location" : undefined}
                      className={`group inline-flex min-h-10 items-center gap-2 rounded-full py-1 pr-4 pl-1.5 text-base font-medium transition-all duration-300 ${
                        current
                          ? "bg-brand-blue-text text-white shadow-md"
                          : "text-ink hover:bg-surface-2"
                      }`}
                    >
                      <span
                        className={`flex size-7 items-center justify-center rounded-full transition-colors ${
                          current
                            ? "bg-white/15 text-white"
                            : `bg-surface-2 ${tint} group-hover:bg-white`
                        }`}
                      >
                        <Icon aria-hidden="true" className="icon-hover size-4" />
                      </span>
                      {t(label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden lg:block">
              {/* usePathname exige Suspense: sin él, regenerar una ficha en el servidor deja la página vacía. */}
              <Suspense fallback={<span className="inline-block h-11 w-[4.5rem]" />}>
                <LanguageSwitcher />
              </Suspense>
            </div>
            <div className="hidden lg:block">{account}</div>
            <Link
              href={path("/#contacto")}
              title={t("Contáctanos")}
              aria-current={contactActive ? "location" : undefined}
              className="bg-brand-blue-text group hover:bg-accent hidden min-h-11 items-center gap-2 rounded-full py-1 pr-5 pl-1.5 text-base font-medium text-white shadow-md transition-all lg:inline-flex"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:rotate-12">
                <LuMessageCircle aria-hidden="true" className="size-4" />
              </span>
              {t("Contáctanos")}
            </Link>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? t("Cerrar menú") : t("Abrir menú")}
              onClick={() => setOpen((o) => !o)}
              className={`flex size-12 items-center justify-center rounded-full border shadow-sm transition-colors duration-300 lg:hidden ${
                open
                  ? "bg-brand-blue border-brand-blue"
                  : "border-line/80 hover:border-brand-blue/40 bg-white"
              }`}
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open ? (
            <motion.nav
              key="panel"
              id={menuId}
              aria-label={t("Principal")}
              style={{ transformOrigin: "top right" }}
              className="border-line shadow-soft absolute inset-x-3 top-full mt-2 overflow-hidden rounded-[2rem] border bg-white lg:hidden"
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <div
                aria-hidden="true"
                className="from-brand-blue via-brand-green to-brand-pink h-1 bg-gradient-to-r"
              />
              <BrandMark className="pointer-events-none absolute -right-8 -bottom-10 size-44 opacity-[0.05]" />
              <ul className="relative flex flex-col gap-1 p-3">
                {NAV.map(({ href, label, hint, icon: Icon, tint }, i) => {
                  const current = active === href;
                  return (
                    <motion.li
                      key={href}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + i * 0.07, duration: 0.4, ease: EASE }}
                    >
                      <Link
                        href={path(href)}
                        title={t(label)}
                        onClick={() => setOpen(false)}
                        aria-current={current ? "location" : undefined}
                        className={`group flex min-h-[4.25rem] items-center gap-4 rounded-[1.4rem] px-3 transition-colors ${
                          current ? "bg-accent-soft" : "hover:bg-surface"
                        }`}
                      >
                        <span
                          className={`bg-surface-2 flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-105 group-active:scale-95 ${tint}`}
                        >
                          <Icon aria-hidden="true" className="icon-hover size-5" />
                        </span>
                        <span className="flex flex-1 flex-col leading-tight">
                          <span className="font-display text-ink text-[1.45rem]">{t(label)}</span>
                          <span className="text-muted text-sm">{t(hint)}</span>
                        </span>
                        <LuArrowUpRight
                          aria-hidden="true"
                          className="text-muted size-5 transition-transform duration-300 group-hover:rotate-45"
                        />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
              <motion.div
                className="relative flex flex-col gap-3 px-5 pt-2 pb-5"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + NAV.length * 0.07, duration: 0.4, ease: EASE }}
              >
                <Suspense fallback={null}>
                  <LanguageInline onNavigate={() => setOpen(false)} />
                </Suspense>
                {accountMobile}
                <Link
                  href={path("/#contacto")}
                  title={t("Contáctanos")}
                  onClick={() => setOpen(false)}
                  className="bg-brand-blue-text group shadow-soft flex min-h-14 items-center justify-between gap-3 rounded-full py-1.5 pr-1.5 pl-6 text-base font-medium text-white"
                >
                  {t("Contáctanos")}
                  <span className="text-accent flex size-11 items-center justify-center rounded-full bg-white transition-transform duration-300 group-hover:rotate-12">
                    <LuMessageCircle aria-hidden="true" className="size-5" />
                  </span>
                </Link>
                <p className="font-display text-muted text-center text-base italic">
                  {t("Una marca boutique. Un equipo que te acompaña.")}
                </p>
              </motion.div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>
    </>
  );
}
