import Link from "next/link";
import type { IconType } from "react-icons";
import { LuArrowRight, LuCheck, LuClipboardCheck, LuTrendingUp } from "react-icons/lu";
import { Reveal, RevealItem } from "./motion/reveal";
import { DEFAULT_LANG, langPath, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { getSectionT } from "./localized";
import { getSection } from "./queries";
import ServiceTabs, { type ServiceTabItem } from "./service-tabs";
import type { ServiceTab } from "./service-tab-store";

// Un color del logo por paso (azul, naranja, verde y fucsia #FC3C86); del quinto en adelante se repiten.
const STEP_DOTS = ["bg-brand-blue", "bg-brand-orange", "bg-brand-green", "bg-pcs-fuchsia"] as const;

const SERVICES: {
  id: ServiceTab;
  label: string;
  icon: IconType;
  tone: "light" | "dark";
}[] = [
  {
    id: "administracion",
    label: "Administración de arriendos",
    icon: LuClipboardCheck,
    tone: "light",
  },
  { id: "inversiones", label: "Asesoría para inversionistas", icon: LuTrendingUp, tone: "dark" },
];

/** Contenido de un servicio (CMS): presentacion, que incluye y cuatro pasos. "dark" invierte los colores. */
async function SpecialtyPanel({
  id,
  label,
  icon: Icon,
  tone,
  lang,
}: {
  id: ServiceTab;
  label: string;
  icon: IconType;
  tone: "light" | "dark";
  lang: Lang;
}) {
  const t = getT(lang);
  const [hero, includes, steps] = await Promise.all([
    getSectionT(lang, id, "hero"),
    getSectionT(lang, id, "includes"),
    getSectionT(lang, id, "steps"),
  ]);
  const items = (includes.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  // Solo se muestran los pasos con título (se editan en el CRM); se numeran de corrido.
  const stepNumbers = [1, 2, 3, 4, 5, 6].filter((n) => steps.content[`s${n}_title`]?.trim());
  const dark = tone === "dark";
  const muted = dark ? "text-white/75" : "text-ink/75";
  const titleId = `${id}-titulo`;

  return (
    <Reveal
      className={`relative isolate overflow-hidden rounded-[2.5rem] px-6 py-12 sm:px-12 sm:py-16 ${
        dark ? "bg-accent text-white" : "border-line shadow-card text-ink border bg-white"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute -top-24 -right-24 -z-10 size-80 rounded-full blur-3xl ${
          dark ? "bg-brand-blue/30" : "bg-brand-orange/10"
        }`}
      />
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-6">
          <Reveal delay={0.05}>
            <p
              className={`flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase ${
                dark ? "text-white/85" : "text-brand-blue-text"
              }`}
            >
              <span
                className={`flex size-9 items-center justify-center rounded-xl ${
                  dark ? "bg-white/10" : "bg-accent-soft text-accent"
                }`}
              >
                <Icon aria-hidden="true" className="size-4.5" />
              </span>
              {t(label)}
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2
              id={titleId}
              className="font-display text-3xl leading-tight font-medium text-balance sm:text-[2.6rem]"
            >
              {hero.content.title}
            </h2>
          </Reveal>
          {hero.content.intro ? (
            <Reveal delay={0.15}>
              <p className={`max-w-xl text-lg leading-relaxed ${muted}`}>{hero.content.intro}</p>
            </Reveal>
          ) : null}
          {includes.visible && items.length ? (
            <div className="flex flex-col gap-3">
              <Reveal delay={0.2}>
                <h3 className={`text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
                  {includes.content.title}
                </h3>
              </Reveal>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {items.map((item, i) => (
                  <RevealItem
                    key={item}
                    delay={0.22 + i * 0.06}
                    y={14}
                    className="flex items-start gap-2.5"
                  >
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                        dark ? "text-accent bg-white" : "bg-accent text-white"
                      }`}
                    >
                      <LuCheck aria-hidden="true" className="size-3" />
                    </span>
                    <span className={dark ? "text-white/90" : "text-ink/85"}>{item}</span>
                  </RevealItem>
                ))}
              </ul>
            </div>
          ) : null}
          <Reveal delay={0.35}>
            <Link
              href={langPath(lang, "/#contacto")}
              title={t("Conversemos sobre tu caso")}
              className={`group inline-flex min-h-12 w-fit items-center gap-3 rounded-full py-1.5 pr-1.5 pl-6 text-sm font-medium transition-all ${
                dark
                  ? "text-accent bg-white hover:bg-white/90"
                  : "bg-brand-blue-text hover:bg-accent text-white"
              }`}
            >
              {t("Conversemos")}
              <span
                className={`flex size-9 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 ${
                  dark ? "bg-accent text-white" : "text-accent bg-white"
                }`}
              >
                <LuArrowRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          </Reveal>
        </div>

        {steps.visible ? (
          <Reveal
            x={28}
            y={0}
            delay={0.2}
            className={`flex flex-col gap-5 rounded-[2rem] p-6 sm:p-8 ${
              dark ? "bg-white/[0.06] ring-1 ring-white/15" : "bg-surface"
            }`}
          >
            <h3 className="font-display text-2xl">{steps.content.title}</h3>
            <ol className="relative flex flex-col gap-6">
              <span
                aria-hidden="true"
                className={`absolute top-2 bottom-2 left-[1.15rem] w-px ${
                  dark ? "bg-white/20" : "bg-line"
                }`}
              />
              {stepNumbers.map((n, i) => (
                <RevealItem key={n} delay={0.3 + i * 0.1} className="relative flex gap-4">
                  <span
                    aria-hidden="true"
                    className={`${STEP_DOTS[i % STEP_DOTS.length]} relative flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ring-4 ${
                      dark ? "ring-accent" : "ring-surface"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-1 pt-1">
                    <p className="font-semibold">{steps.content[`s${n}_title`]}</p>
                    <p className={`text-sm leading-relaxed ${muted}`}>
                      {steps.content[`s${n}_text`]}
                    </p>
                  </div>
                </RevealItem>
              ))}
            </ol>
          </Reveal>
        ) : null}
      </div>
    </Reveal>
  );
}

/**
 * Seccion con pestanas: Administracion de arriendos (activa por defecto) e Inversiones. Los enlaces
 * /#administracion y /#inversiones llegan aqui: el segundo abre su pestana.
 */
export default async function Specialties({ lang = DEFAULT_LANG }: { lang?: Lang }) {
  const t = getT(lang);
  const visible = await Promise.all(SERVICES.map((s) => getSection(s.id, "hero")));
  const tabs: ServiceTabItem[] = SERVICES.filter((_, i) => visible[i]!.visible).map((s) => ({
    id: s.id,
    label: t(s.label),
    panel: <SpecialtyPanel {...s} lang={lang} />,
  }));
  if (tabs.length === 0) return null;

  return (
    <section id="administracion" aria-label={t("Servicios especializados")} className="relative">
      {/* Ancla de la segunda pestana: /#inversiones se desplaza hasta el inicio de la seccion. */}
      <span id="inversiones" aria-hidden="true" className="absolute top-0 left-0" />
      <ServiceTabs tabs={tabs} />
    </section>
  );
}
