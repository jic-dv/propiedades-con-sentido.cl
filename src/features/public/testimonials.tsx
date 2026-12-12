import Link from "next/link";
import { LuArrowRight, LuQuote } from "react-icons/lu";
import { TESTIMONIAL_SLOTS } from "@/features/cms/registry";
import { parseVideoUrl } from "@/features/cms/video";
import { clientEnv } from "@/lib/env/client";
import { langPath, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { getSectionT } from "./localized";
import { Reveal, RevealItem } from "./motion/reveal";
import TestimonialVideo from "./testimonial-video";

// Marco de cada video con dos colores del logo; se repiten si hay más de cuatro.
const FRAMES = [
  "from-brand-blue to-brand-green",
  "from-brand-orange to-pcs-fuchsia",
  "from-brand-green to-brand-blue",
  "from-pcs-fuchsia to-brand-orange",
] as const;
const BADGES = ["bg-brand-blue", "bg-brand-orange", "bg-brand-green", "bg-pcs-fuchsia"] as const;

/** Videos de clientes, editables en el CRM (Contenidos > Reseñas). Sin videos no se muestra. */
export default async function Testimonials({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const { visible, content } = await getSectionT(lang, "resenas", "testimonios");
  const videos = TESTIMONIAL_SLOTS.flatMap((n) => {
    const video = parseVideoUrl(content[`v${n}_url`] ?? "");
    const cover = content[`v${n}_cover`];
    return video
      ? [
          {
            n,
            video,
            name: content[`v${n}_name`] ?? "",
            cover: cover ? `${clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL}/${cover}` : null,
          },
        ]
      : [];
  });
  if (!visible || videos.length === 0) return null;
  const count = String(videos.length).padStart(2, "0");

  return (
    <section
      id="testimonios"
      aria-labelledby="testimonios-titulo"
      className="bg-accent relative isolate overflow-hidden text-white"
    >
      {/* Fondo: luces con los colores de la marca y una trama de puntos muy suave. */}
      <span
        aria-hidden="true"
        className="bg-brand-blue/35 absolute -top-40 -left-32 -z-10 size-[34rem] rounded-full blur-3xl"
      />
      <span
        aria-hidden="true"
        className="bg-pcs-fuchsia/20 absolute top-1/3 -right-40 -z-10 size-[30rem] rounded-full blur-3xl"
      />
      <span
        aria-hidden="true"
        className="bg-brand-orange/20 absolute -bottom-48 left-1/3 -z-10 size-[28rem] rounded-full blur-3xl"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px] opacity-[0.07]"
      />
      <LuQuote
        aria-hidden="true"
        className="absolute top-10 right-6 -z-10 size-40 rotate-180 text-white/[0.05] sm:size-64 lg:top-16 lg:right-16"
      />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-14 px-4 py-20 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <Reveal x={-24} y={0} className="flex flex-col gap-6">
          <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.3em] text-white/85 uppercase">
            <span aria-hidden="true" className="bg-brand-orange h-px w-8" />
            {t("Historias reales")}
          </p>
          <h2
            id="testimonios-titulo"
            className="font-display text-4xl leading-[1.05] font-medium text-balance sm:text-6xl"
          >
            {content.title}
          </h2>
          {content.intro ? (
            <p className="max-w-md text-lg leading-relaxed text-white/80">{content.intro}</p>
          ) : null}
          <div className="flex items-center gap-4">
            <span className="font-display text-brand-orange text-5xl leading-none tabular-nums">
              {count}
            </span>
            <span className="max-w-[12rem] text-sm leading-snug text-white/75">
              {videos.length === 1
                ? t("cliente cuenta su experiencia en video")
                : t("clientes cuentan su experiencia en video")}
            </span>
          </div>
          <Link
            href={langPath(lang, "/#contacto")}
            title={t("Conversemos sobre tu propiedad")}
            className="group text-accent inline-flex min-h-12 w-fit items-center gap-3 rounded-full bg-white py-1.5 pr-1.5 pl-6 text-sm font-semibold transition-colors hover:bg-white/90"
          >
            {t("Conversemos sobre tu propiedad")}
            <span className="bg-accent flex size-9 items-center justify-center rounded-full text-white transition-transform group-hover:translate-x-0.5">
              <LuArrowRight aria-hidden="true" className="size-4" />
            </span>
          </Link>
        </Reveal>

        {/* En el celular se desliza de lado; desde sm, en fila y escalonados. */}
        <ul className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-5 overflow-x-auto px-4 pt-6 pb-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-7 sm:overflow-visible sm:px-0 sm:pb-14 lg:justify-end">
          {videos.map((v, i) => {
            const wide = v.video.kind === "embed" && !v.video.vertical;
            return (
              <RevealItem
                key={v.n}
                delay={0.15 + i * 0.12}
                className={`relative shrink-0 snap-center ${
                  wide ? "w-[88%] sm:w-full sm:max-w-[34rem]" : "w-[78%] sm:w-[17.5rem]"
                } ${i % 2 === 1 ? "sm:translate-y-12" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`${BADGES[i % BADGES.length]} font-display absolute -top-5 -left-3 z-10 grid size-12 place-items-center rounded-2xl text-lg text-white shadow-lg ring-4 ring-[var(--color-accent)] ${
                    i % 2 === 1 ? "rotate-6" : "-rotate-6"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div
                  className={`bg-gradient-to-br ${FRAMES[i % FRAMES.length]} rounded-[2.1rem] p-[3px] shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)]`}
                >
                  <TestimonialVideo video={v.video} cover={v.cover} name={v.name} />
                </div>
              </RevealItem>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
