import type { IconType } from "react-icons";
import {
  LuGem,
  LuHeartHandshake,
  LuNetwork,
  LuReceipt,
  LuTarget,
  LuUserRound,
} from "react-icons/lu";
import { Reveal, RevealItem } from "./motion/reveal";
import { type Lang, DEFAULT_LANG } from "@/lib/i18n/config";
import { getSectionT } from "./localized";

// Icono y color de marca por razon, en el orden del CMS (p1..p6).
const REASONS: { icon: IconType; tile: string }[] = [
  { icon: LuUserRound, tile: "bg-brand-blue/10 text-brand-blue-text" },
  { icon: LuGem, tile: "bg-pcs-fuchsia/10 text-pcs-fuchsia" },
  { icon: LuReceipt, tile: "bg-brand-green/12 text-pcs-green" },
  { icon: LuNetwork, tile: "bg-brand-orange/12 text-pcs-orange" },
  { icon: LuTarget, tile: "bg-brand-blue/10 text-brand-blue-text" },
  { icon: LuHeartHandshake, tile: "bg-pcs-fuchsia/10 text-pcs-fuchsia" },
];

/** Propuesta de valor (CMS): por que elegir la corredora, en seis razones. */
export default async function ValueProposition({ lang = DEFAULT_LANG }: { lang?: Lang }) {
  const section = await getSectionT(lang, "inicio", "value_prop");
  if (!section.visible) return null;
  const c = section.content;
  const reasons = REASONS.map((r, i) => ({
    ...r,
    n: i + 1,
    title: c[`p${i + 1}_title`] ?? "",
    text: c[`p${i + 1}_text`] ?? "",
  })).filter((r) => r.title);
  if (reasons.length === 0) return null;

  return (
    <section
      id="propuesta-de-valor"
      aria-labelledby="propuesta-titulo"
      className="relative overflow-hidden bg-white"
    >
      <span
        aria-hidden="true"
        className="bg-pcs-fuchsia/8 absolute -top-40 -right-40 size-[28rem] rounded-full blur-3xl"
      />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-20 sm:py-24">
        <div className="flex max-w-2xl flex-col gap-4">
          {c.eyebrow ? (
            <Reveal>
              <p className="text-brand-blue-text flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase">
                <span aria-hidden="true" className="bg-pcs-fuchsia h-px w-8" />
                {c.eyebrow}
              </p>
            </Reveal>
          ) : null}
          <Reveal delay={0.08}>
            <h2
              id="propuesta-titulo"
              className="font-display text-ink text-3xl leading-tight font-medium text-balance sm:text-5xl"
            >
              {c.title}
            </h2>
          </Reveal>
          {c.intro ? (
            <Reveal delay={0.14}>
              <p className="text-ink/75 text-lg leading-relaxed">{c.intro}</p>
            </Reveal>
          ) : null}
        </div>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {reasons.map((r, i) => (
            <RevealItem
              key={r.n}
              delay={0.1 + i * 0.07}
              className="group border-line shadow-card hover:shadow-soft relative flex flex-col gap-4 rounded-[1.75rem] border bg-white p-6 transition-[box-shadow,translate] duration-300 hover:-translate-y-0.5 sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <span className={`${r.tile} flex size-12 items-center justify-center rounded-2xl`}>
                  <r.icon aria-hidden="true" className="size-6" />
                </span>
                <span
                  aria-hidden="true"
                  className="font-display text-muted text-2xl leading-none tabular-nums"
                >
                  {String(r.n).padStart(2, "0")}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-ink text-lg font-semibold">{r.title}</h3>
                {r.text ? <p className="text-muted leading-relaxed">{r.text}</p> : null}
              </div>
            </RevealItem>
          ))}
        </ol>
      </div>
    </section>
  );
}
