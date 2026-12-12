"use client";

import { useRef, useState } from "react";
import { LuPlay } from "react-icons/lu";
import type { Video } from "@/features/cms/video";
import { useI18n } from "@/lib/i18n/client";

/** Un video de testimonio: reproductor propio (pausa, volumen, pantalla completa) o el del servicio. */
export default function TestimonialVideo({
  video,
  cover,
  name,
}: {
  video: Video;
  cover: string | null;
  name: string;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  // Vertical u horizontal: los archivos lo dicen al cargar; los incrustados, según el servicio.
  const [ratio, setRatio] = useState(video.kind === "embed" && !video.vertical ? 16 / 9 : 9 / 16);
  const poster = cover ?? (video.kind === "file" ? video.poster : null);
  const label = name || t("Testimonio de cliente");

  const play = () => {
    setStarted(true);
    void ref.current?.play().catch(() => setStarted(false));
  };

  /** Solo suena un testimonio a la vez. */
  const pauseOthers = () => {
    document.querySelectorAll<HTMLVideoElement>("#testimonios video").forEach((other) => {
      if (other !== ref.current) other.pause();
    });
  };

  // Antes de reproducir: sombra inferior, botón con pulso y el nombre (o "Testimonio de cliente").
  const overlay = started ? null : (
    <button
      type="button"
      onClick={play}
      aria-label={`${t("Reproducir video")}: ${label}`}
      className="group absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-black/75 via-black/10 to-transparent p-5 text-left"
    >
      <span className="absolute inset-0 grid place-items-center">
        <span className="relative grid size-16 place-items-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-white/40 motion-safe:animate-ping"
          />
          <span className="text-accent relative grid size-16 place-items-center rounded-full bg-white shadow-xl transition-transform duration-300 group-hover:scale-110">
            <LuPlay aria-hidden="true" className="ml-1 size-7 fill-current" />
          </span>
        </span>
      </span>
      <span className="relative flex w-full items-center gap-2 text-sm font-medium text-white">
        <span aria-hidden="true" className="bg-brand-orange size-2 rotate-45 rounded-[2px]" />
        <span className="truncate">{label}</span>
      </span>
    </button>
  );

  return (
    <div
      style={{ aspectRatio: ratio }}
      className="bg-ink relative w-full overflow-hidden rounded-[1.95rem]"
    >
      {video.kind === "file" ? (
        <>
          <video
            ref={ref}
            // Sin portada, el fragmento hace que el navegador muestre el primer cuadro.
            src={poster ? video.src : `${video.src}#t=0.1`}
            poster={poster ?? undefined}
            controls={started}
            playsInline
            preload={poster ? "none" : "metadata"}
            aria-label={label}
            onPlay={() => {
              setStarted(true);
              pauseOthers();
            }}
            onLoadedMetadata={(e) => {
              const { videoWidth: w, videoHeight: h } = e.currentTarget;
              if (w && h) setRatio(w / h);
            }}
            className="size-full object-cover"
          />
          {overlay}
        </>
      ) : cover && !started ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" loading="lazy" className="size-full object-cover" />
          {overlay}
        </>
      ) : (
        <iframe
          src={started ? `${video.src}${video.src.includes("?") ? "&" : "?"}autoplay=1` : video.src}
          title={label}
          loading="lazy"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          className="size-full"
        />
      )}
    </div>
  );
}
