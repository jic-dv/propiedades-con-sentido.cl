import { BrandMark } from "./brand-logo";
import { Reveal, RevealItem } from "./motion/reveal";
import { type Lang, DEFAULT_LANG } from "@/lib/i18n/config";
import { getSectionT } from "./localized";

// Barra de color sobre cada pilar, como en la presentacion de la marca: azul, fucsia y verde.
const BARS = ["bg-brand-blue", "bg-pcs-fuchsia", "bg-brand-green"] as const;

/** Vision de mercado (CMS): la frase de la corredora y sus tres pilares, sobre el azul de la marca. */
export default async function MarketVision({ lang = DEFAULT_LANG }: { lang?: Lang }) {
  const section = await getSectionT(lang, "inicio", "vision");
  if (!section.visible || !section.content.statement) return null;
  const c = section.content;
  const pillars = [1, 2, 3]
    .map((n) => ({ n, title: c[`v${n}_title`] ?? "", text: c[`v${n}_text`] ?? "" }))
    .filter((p) => p.title);

  return (
    <section
      id="vision"
      aria-labelledby="vision-titulo"
      className="bg-accent relative isolate overflow-hidden text-white"
    >
      <span
        aria-hidden="true"
        className="bg-brand-blue/40 absolute -top-32 -left-24 -z-10 size-96 rounded-full blur-3xl"
      />
      <span
        aria-hidden="true"
        className="bg-pcs-fuchsia/20 absolute -right-24 -bottom-40 -z-10 size-96 rounded-full blur-3xl"
      />
      <BrandMark className="pointer-events-none absolute -right-16 -bottom-16 -z-10 size-72 opacity-[0.07] sm:size-96" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-20 sm:gap-16 sm:py-24">
        <div className="flex max-w-3xl flex-col gap-5">
          {c.eyebrow ? (
            <Reveal>
              <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.3em] text-white/85 uppercase">
                <span aria-hidden="true" className="bg-pcs-fuchsia h-px w-8" />
                {c.eyebrow}
              </p>
            </Reveal>
          ) : null}
          <Reveal delay={0.08}>
            <h2
              id="vision-titulo"
              className="font-display text-3xl leading-tight font-medium text-balance sm:text-5xl"
            >
              {c.statement}
            </h2>
          </Reveal>
        </div>

        {pillars.length ? (
          <ul className="grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/15">
            {pillars.map((p, i) => (
              <RevealItem
                key={p.n}
                delay={0.15 + i * 0.1}
                y={16}
                className="flex flex-col gap-4 sm:px-8 sm:first:pl-0 sm:last:pr-0"
              >
                <span aria-hidden="true" className={`${BARS[i]} h-1 w-14 rounded-full`} />
                <h3 className="font-display text-2xl leading-tight font-medium sm:text-3xl">
                  {p.title}
                </h3>
                {p.text ? <p className="leading-relaxed text-white/80">{p.text}</p> : null}
              </RevealItem>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
