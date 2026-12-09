"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuCamera, LuChevronLeft, LuChevronRight, LuMaximize, LuX } from "react-icons/lu";
import PropertyImage from "@/features/properties/property-image";
import { clientEnv } from "@/lib/env/client";
import { useI18n } from "@/lib/i18n/client";
import { publicImageUrl } from "@/lib/storage/keys";

type Img = { id: string; prefix: string; width: number | null; height: number | null };

const EASE = [0.22, 1, 0.36, 1] as const;

// Controles de la galeria: botones redondos en blanco sobre la foto.
const lightControl =
  "flex size-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-md backdrop-blur transition-[background-color,color,transform] duration-200 hover:bg-accent hover:text-white active:scale-90 disabled:pointer-events-none disabled:opacity-0";
// Controles del visor a pantalla completa: vidrio oscuro con borde fino.
const darkControl =
  "flex size-12 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/25 backdrop-blur transition-[background-color,transform] duration-200 hover:bg-white/25 active:scale-90 disabled:pointer-events-none disabled:opacity-0";

/** Precarga la foto grande vecina para que el cambio sea inmediato. */
function usePreload(images: Img[], index: number) {
  useEffect(() => {
    for (const i of [index - 1, index + 1]) {
      const img = images[i];
      if (!img) continue;
      new Image().src = publicImageUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, img.prefix, "large");
    }
  }, [images, index]);
}

/** Foto que entra deslizando desde el lado al que se avanza; se puede arrastrar con el dedo. */
function Slide({
  img,
  alt,
  dir,
  onSwipe,
  fit,
  priority,
  onClick,
}: {
  img: Img;
  alt: string;
  dir: number;
  onSwipe: (d: -1 | 1) => void;
  fit: "cover" | "contain";
  priority?: boolean;
  onClick?: () => void;
}) {
  return (
    <motion.div
      key={img.id}
      className="absolute inset-0"
      initial={{ opacity: 0, x: dir * 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.25}
      onDragEnd={(_, info) => {
        if (info.offset.x < -60) onSwipe(1);
        else if (info.offset.x > 60) onSwipe(-1);
      }}
      onClick={onClick}
    >
      <PropertyImage
        prefix={img.prefix}
        variant="large"
        alt={alt}
        width={img.width}
        height={img.height}
        priority={priority}
        className={`pointer-events-none size-full select-none ${
          fit === "cover" ? "object-cover" : "object-contain"
        }`}
      />
    </motion.div>
  );
}

function Thumbs({
  images,
  index,
  onSelect,
  dark,
}: {
  images: Img[];
  index: number;
  onSelect: (i: number) => void;
  dark?: boolean;
}) {
  const { t } = useI18n();
  const row = useRef<HTMLUListElement>(null);

  // La miniatura activa siempre queda a la vista.
  useEffect(() => {
    const el = row.current?.children[index] as HTMLElement | undefined;
    const box = row.current;
    if (!el || !box) return;
    const left = el.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
    box.scrollTo({ left, behavior: "smooth" });
  }, [index]);

  function scrollRow(dir: -1 | 1) {
    row.current?.scrollBy({ left: dir * (row.current.clientWidth * 0.7), behavior: "smooth" });
  }

  const arrow = dark
    ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
    : "border-line text-ink hover:bg-accent flex size-9 shrink-0 items-center justify-center rounded-full border bg-white transition-colors hover:text-white";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={t("Desplazar miniaturas a la izquierda")}
        onClick={() => scrollRow(-1)}
        className={`${arrow} max-sm:hidden`}
      >
        <LuChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <ul
        ref={row}
        className="flex min-w-0 flex-1 [scrollbar-width:none] gap-2 overflow-x-auto p-1 [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <li key={img.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-label={t("Ver foto {n} de {total}", { n: i + 1, total: images.length })}
              aria-current={i === index ? "true" : undefined}
              className={`block overflow-hidden rounded-2xl transition-all duration-300 ${
                i === index
                  ? dark
                    ? "ring-2 ring-white"
                    : "ring-accent ring-2 ring-offset-2"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              <PropertyImage
                prefix={img.prefix}
                variant="thumb"
                alt={t("Miniatura {n} de {total}", { n: i + 1, total: images.length })}
                width={192}
                height={128}
                className="h-16 w-24 object-cover sm:h-[4.5rem] sm:w-28"
              />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-label={t("Desplazar miniaturas a la derecha")}
        onClick={() => scrollRow(1)}
        className={`${arrow} max-sm:hidden`}
      >
        <LuChevronRight aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

/** Visor a pantalla completa con teclado (flechas y Escape), arrastre y tira de miniaturas. */
function Lightbox({
  images,
  title,
  index,
  dir,
  go,
  select,
  onClose,
}: {
  images: Img[];
  title: string;
  index: number;
  dir: number;
  go: (d: -1 | 1) => void;
  select: (i: number) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  usePreload(images, index);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab") {
        // El foco no sale del visor mientras esta abierto.
        const items = Array.from(
          document.querySelectorAll<HTMLElement>("[data-lightbox] button:not(:disabled)"),
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      opener?.focus();
    };
  }, [go, onClose]);

  const img = images[index];
  if (!img) return null;

  return (
    <motion.div
      data-lightbox
      role="dialog"
      aria-modal="true"
      aria-label={t("Fotos de {title}", { title })}
      className="fixed inset-0 z-[60] flex flex-col bg-[oklch(0.17_0.04_248.5/0.97)] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium tabular-nums ring-1 ring-white/20">
          <LuCamera aria-hidden="true" className="size-4" />
          {index + 1} / {images.length}
        </p>
        <p className="font-display hidden min-w-0 flex-1 truncate text-center text-lg sm:block">
          {title}
        </p>
        <button
          ref={closeRef}
          type="button"
          aria-label={t("Cerrar visor")}
          onClick={onClose}
          className={darkControl}
        >
          <LuX aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 px-4 sm:px-20">
        <div className="relative size-full overflow-hidden rounded-3xl">
          <AnimatePresence initial={false} mode="popLayout">
            <Slide
              key={img.id}
              img={img}
              alt={t("{title}, foto {n} de {total}", { title, n: index + 1, total: images.length })}
              dir={dir}
              onSwipe={go}
              fit="contain"
            />
          </AnimatePresence>
        </div>
        <button
          type="button"
          aria-label={t("Foto anterior")}
          disabled={index === 0}
          onClick={() => go(-1)}
          className={`${darkControl} absolute top-1/2 left-3 -translate-y-1/2 sm:left-6`}
        >
          <LuChevronLeft aria-hidden="true" className="size-6" />
        </button>
        <button
          type="button"
          aria-label={t("Foto siguiente")}
          disabled={index === images.length - 1}
          onClick={() => go(1)}
          className={`${darkControl} absolute top-1/2 right-3 -translate-y-1/2 sm:right-6`}
        >
          <LuChevronRight aria-hidden="true" className="size-6" />
        </button>
      </div>

      <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-8">
        <Thumbs images={images} index={index} onSelect={select} dark />
      </div>
    </motion.div>
  );
}

/**
 * Galeria de la ficha: foto principal con flechas, contador y "Ampliar", tira de miniaturas debajo y
 * visor a pantalla completa al hacer clic.
 */
export default function PropertyGallery({ images, title }: { images: Img[]; title: string }) {
  const { t } = useI18n();
  const [{ index, dir }, setView] = useState({ index: 0, dir: 1 });
  const [open, setOpen] = useState(false);
  const count = images.length;

  const select = useCallback((i: number) => {
    setView((v) => ({ index: i, dir: i >= v.index ? 1 : -1 }));
  }, []);
  const go = useCallback(
    (d: -1 | 1) => {
      setView((v) => {
        const next = Math.min(count - 1, Math.max(0, v.index + d));
        return next === v.index ? v : { index: next, dir: d };
      });
    },
    [count],
  );
  const close = useCallback(() => setOpen(false), []);
  usePreload(images, index);

  const img = images[index];
  if (!img) return null;

  return (
    <section aria-label={t("Fotos de la propiedad")} className="flex flex-col gap-3">
      <div className="bg-surface-2 shadow-soft relative aspect-[3/2] overflow-hidden rounded-[2rem] sm:aspect-[16/10]">
        <AnimatePresence initial={false} mode="popLayout">
          <Slide
            key={img.id}
            img={img}
            alt={t("{title}, foto {n} de {total}", { title, n: index + 1, total: count })}
            dir={dir}
            onSwipe={go}
            fit="cover"
            priority={index === 0}
            onClick={() => setOpen(true)}
          />
        </AnimatePresence>

        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label={t("Foto anterior")}
              disabled={index === 0}
              onClick={() => go(-1)}
              className={`${lightControl} absolute top-1/2 left-4 -translate-y-1/2`}
            >
              <LuChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              aria-label={t("Foto siguiente")}
              disabled={index === count - 1}
              onClick={() => go(1)}
              className={`${lightControl} absolute top-1/2 right-4 -translate-y-1/2`}
            >
              <LuChevronRight aria-hidden="true" className="size-5" />
            </button>
          </>
        ) : null}

        <p className="text-ink absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-semibold tabular-nums shadow-md backdrop-blur">
          <LuCamera aria-hidden="true" className="text-brand-blue-text size-4" />
          {index + 1} / {count}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-brand-blue-text hover:bg-accent absolute right-4 bottom-4 inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-white shadow-md transition-[filter,transform] active:scale-95"
        >
          <LuMaximize aria-hidden="true" className="size-4" />
          {t("Ampliar")}
        </button>
      </div>

      {count > 1 ? <Thumbs images={images} index={index} onSelect={select} /> : null}

      <AnimatePresence>
        {open ? (
          <Lightbox
            images={images}
            title={title}
            index={index}
            dir={dir}
            go={go}
            select={select}
            onClose={close}
          />
        ) : null}
      </AnimatePresence>
    </section>
  );
}
