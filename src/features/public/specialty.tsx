import Link from "next/link";
import type { IconType } from "react-icons";
import { LuArrowRight, LuCheck } from "react-icons/lu";
import { getSection } from "./queries";

const STEP_DOTS = ["bg-brand-blue", "bg-brand-orange", "bg-brand-green"] as const;

/**
 * Servicio destacado del home (administracion, inversiones) con contenido del CMS: presentacion,
 * que incluye y tres pasos. "dark" invierte los colores para alternar el ritmo de la pagina.
 */
export default async function Specialty({
  id,
  pageKey,
  label,
  icon: Icon,
  tone,
}: {
  id: string;
  pageKey: string;
  label: string;
  icon: IconType;
  tone: "light" | "dark";
}) {
  const [hero, includes, steps] = await Promise.all([
    getSection(pageKey, "hero"),
    getSection(pageKey, "includes"),
    getSection(pageKey, "steps"),
  ]);
  if (!hero.visible) return null;
  const items = (includes.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const dark = tone === "dark";
  const muted = dark ? "text-white/75" : "text-ink/75";
  const titleId = `${id}-titulo`;

  return (
    <section id={id} aria-labelledby={titleId}>
      <div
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
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-6">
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
              {label}
            </p>
            <h2
              id={titleId}
              className="font-display text-3xl leading-tight font-medium text-balance sm:text-[2.6rem]"
            >
              {hero.content.title}
            </h2>
            {hero.content.intro ? (
              <p className={`max-w-xl text-lg leading-relaxed ${muted}`}>{hero.content.intro}</p>
            ) : null}
            {includes.visible && items.length ? (
              <div className="flex flex-col gap-3">
                <h3 className={`text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
                  {includes.content.title}
                </h3>
                <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                          dark ? "text-accent bg-white" : "bg-accent text-white"
                        }`}
                      >
                        <LuCheck aria-hidden="true" className="size-3" />
                      </span>
                      <span className={dark ? "text-white/90" : "text-ink/85"}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <Link
              href="/#contacto"
              className={`group inline-flex min-h-12 w-fit items-center gap-3 rounded-full py-1.5 pr-1.5 pl-6 text-sm font-medium transition-all ${
                dark
                  ? "text-accent bg-white hover:bg-white/90"
                  : "bg-accent text-white hover:brightness-125"
              }`}
            >
              Conversemos
              <span
                className={`flex size-9 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 ${
                  dark ? "bg-accent text-white" : "text-accent bg-white"
                }`}
              >
                <LuArrowRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          </div>

          {steps.visible ? (
            <div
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
                {[1, 2, 3].map((n) => (
                  <li key={n} className="relative flex gap-4">
                    <span
                      aria-hidden="true"
                      className={`${STEP_DOTS[n - 1]} relative flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ring-4 ${
                        dark ? "ring-accent" : "ring-surface"
                      }`}
                    >
                      {n}
                    </span>
                    <div className="flex flex-col gap-1 pt-1">
                      <p className="font-semibold">{steps.content[`s${n}_title`]}</p>
                      <p className={`text-sm leading-relaxed ${muted}`}>
                        {steps.content[`s${n}_text`]}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
