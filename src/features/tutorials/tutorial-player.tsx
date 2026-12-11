"use client";

import { useState } from "react";
import { LuArrowLeft, LuArrowRight, LuCirclePlay, LuListVideo } from "react-icons/lu";
import { I18nProvider } from "@videojs/react/i18n";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import "@videojs/react/video/skin.css";

export type TutorialItem = {
  id: string;
  /** Seccion de la lista (por ejemplo "Para ejecutivos"); la numeracion se reinicia en cada una. */
  group: string;
  number: number;
  title: string;
  description: string;
  src: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Reproductor de tutoriales: video grande con los controles completos de Video.js (reproducir y pausar, adelantar
 * y retroceder, volumen, velocidad, pantalla completa, imagen en imagen y atajos de teclado) y, al lado, la lista
 * ordenada de videos. Al terminar uno puede pasar solo al siguiente.
 */
export default function TutorialPlayer({
  items,
  initialId,
}: {
  items: TutorialItem[];
  /** Video con el que abre (desde ?video=<id>); si no existe, el primero. */
  initialId?: string;
}) {
  const [activeId, setActiveId] = useState(
    () => items.find((t) => t.id === initialId)?.id ?? items[0]?.id ?? "",
  );
  // El primer video no arranca solo; los siguientes si, porque la persona ya hizo clic.
  const [autoplay, setAutoplay] = useState(false);
  const [autoNext, setAutoNext] = useState(true);

  const index = Math.max(
    0,
    items.findIndex((t) => t.id === activeId),
  );
  const active = items[index];
  const groupTotal = items.filter((t) => t.group === active?.group).length;
  const grouped = new Set(items.map((t) => t.group)).size > 1;
  const prev = items[index - 1];
  const next = items[index + 1];

  function select(id: string, play = true) {
    setActiveId(id);
    setAutoplay(play);
    const url = new URL(window.location.href);
    url.searchParams.set("video", id);
    window.history.replaceState(null, "", url);
  }

  if (!active) return null;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="Reproductor" className="flex min-w-0 flex-col gap-4">
        <div className="border-line shadow-soft overflow-hidden rounded-3xl border bg-black">
          <I18nProvider locale="es">
            <VideoPlayer>
              <VideoSkin style={{ width: "100%", aspectRatio: "16 / 9" }}>
                <Video
                  key={active.id}
                  src={active.src}
                  playsInline
                  preload="metadata"
                  autoPlay={autoplay}
                  onEnded={() => {
                    if (autoNext && next) select(next.id);
                  }}
                />
              </VideoSkin>
            </VideoPlayer>
          </I18nProvider>
        </div>

        <div className="flex flex-col gap-3 px-1">
          <p className="text-brand-blue-text text-xs font-semibold tracking-[0.2em] uppercase">
            {grouped ? `${active.group} · ` : ""}Video {pad(active.number)} de {pad(groupTotal)}
          </p>
          <h2 className="font-display text-ink text-2xl leading-tight sm:text-3xl">
            {active.title}
          </h2>
          <p className="text-ink/75 max-w-2xl text-base">{active.description}</p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!prev}
              onClick={() => prev && select(prev.id)}
              className="border-line text-ink hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full border bg-white px-5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <LuArrowLeft aria-hidden="true" className="size-4" />
              Anterior
            </button>
            <button
              type="button"
              disabled={!next}
              onClick={() => next && select(next.id)}
              className="bg-brand-blue-text hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
              <LuArrowRight aria-hidden="true" className="size-4" />
            </button>
            <label className="text-ink ml-auto inline-flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoNext}
                onChange={(e) => setAutoNext(e.target.checked)}
                className="accent-brand-blue-text size-4"
              />
              Pasar al siguiente al terminar
            </label>
          </div>

          <p className="text-muted text-xs">
            Atajos: espacio pausa o reproduce · ← → adelantan o retroceden 10 s · ↑ ↓ el volumen · M
            silencia · F pantalla completa · &lt; &gt; la velocidad.
          </p>
        </div>
      </section>

      <aside
        aria-label="Lista de videos"
        className="border-line shadow-card flex min-w-0 flex-col rounded-3xl border bg-white lg:sticky lg:top-6"
      >
        <h3 className="border-line text-ink flex items-center gap-2 border-b px-5 py-4 text-sm font-semibold">
          <LuListVideo aria-hidden="true" className="text-brand-blue-text size-4" />
          Lista de videos
          <span className="text-muted ml-auto text-xs font-normal">{items.length} tutoriales</span>
        </h3>
        <ol className="flex max-h-[34rem] flex-col gap-1 overflow-y-auto p-2">
          {items.map((t, i) => {
            const current = t.id === active.id;
            return (
              <li key={t.id}>
                {grouped && items[i - 1]?.group !== t.group ? (
                  <p
                    className={`text-muted px-3 pb-1 text-xs font-semibold tracking-[0.15em] uppercase ${i === 0 ? "" : "pt-4"}`}
                  >
                    {t.group}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => select(t.id)}
                  aria-current={current ? "true" : undefined}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors ${
                    current
                      ? "bg-accent-soft border-[var(--sb-bg,var(--color-brand-blue))]"
                      : "hover:bg-surface-2 border-transparent"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-semibold ${
                      current ? "bg-brand-blue-text text-white" : "bg-surface-2 text-ink"
                    }`}
                  >
                    {current ? <LuCirclePlay className="size-5" /> : pad(t.number)}
                  </span>
                  <span className="min-w-0">
                    <span className="text-ink block text-sm leading-snug font-medium">
                      {t.title}
                    </span>
                    {current ? (
                      <span className="text-brand-blue-text mt-0.5 block text-xs font-medium">
                        Reproduciendo
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}
