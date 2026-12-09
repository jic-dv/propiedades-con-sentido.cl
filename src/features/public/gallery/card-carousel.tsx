"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LuCamera, LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { useI18n } from "@/lib/i18n/client";
import PropertyImage from "@/features/properties/property-image";

export const roundButton =
  "flex size-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-md backdrop-blur transition-[background-color,color,transform] duration-200 hover:bg-accent hover:text-white active:scale-90";

/**
 * Carrusel de fotos dentro de la tarjeta. Se desliza con el dedo o con las flechas; hacer clic en una
 * foto abre la propiedad. `photos` es el total real (el carrusel carga solo las primeras miniaturas).
 */
export default function CardCarousel({
  images,
  photos,
  title,
  href,
  squarish = false,
}: {
  /** En lista la foto es casi cuadrada. */
  squarish?: boolean;
  images: { prefix: string }[];
  photos: number;
  title: string;
  href: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = images.length > 1;

  function move(dir: -1 | 1) {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="group/carousel relative">
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        onClick={() => router.push(href)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            move(-1);
          }
        }}
        // Region desplazable: se puede enfocar y recorrer con las flechas del teclado.
        tabIndex={0}
        role="region"
        aria-label={t("Fotos de {title}", { title })}
        className={`relative z-20 flex ${squarish ? "aspect-[4/3] sm:aspect-[1/1]" : "aspect-[4/3]"} border-brand-blue cursor-pointer snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain rounded-[1.35rem] border-2 [&::-webkit-scrollbar]:hidden`}
      >
        {images.map((img, i) => (
          <div key={img.prefix} className="size-full shrink-0 snap-center overflow-hidden">
            <PropertyImage
              prefix={img.prefix}
              variant="thumb"
              alt={t("{title}, foto {n}", { title, n: i + 1 })}
              width={480}
              height={360}
              className="size-full object-cover transition-transform duration-700 group-hover/carousel:scale-105"
            />
          </div>
        ))}
      </div>

      {many ? (
        <>
          <button
            type="button"
            aria-label={t("Foto anterior")}
            onClick={() => move(-1)}
            className={`${roundButton} absolute top-1/2 left-2.5 z-30 -translate-y-1/2 ${
              index === 0 ? "pointer-events-none opacity-0" : ""
            }`}
          >
            <LuChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label={t("Foto siguiente")}
            onClick={() => move(1)}
            className={`${roundButton} absolute top-1/2 right-2.5 z-30 -translate-y-1/2 ${
              index >= images.length - 1 ? "pointer-events-none opacity-0" : ""
            }`}
          >
            <LuChevronRight aria-hidden="true" className="size-5" />
          </button>
        </>
      ) : null}

      <span className="pointer-events-none absolute right-3 bottom-3 z-30 inline-flex items-center gap-1.5 rounded-full bg-[oklch(0.2_0.04_248.5/0.72)] px-2.5 py-1 text-xs font-medium text-white tabular-nums backdrop-blur">
        <LuCamera aria-hidden="true" className="size-3.5" />
        <span aria-hidden="true">
          {index + 1} / {photos}
        </span>
        <span className="sr-only">{t("Foto {n} de {total}", { n: index + 1, total: photos })}</span>
      </span>
    </div>
  );
}
