"use client";

import { useRef, useState, useTransition } from "react";
import { LuImagePlus, LuPlus, LuTrash2 } from "react-icons/lu";
import { inputClass } from "@/shared/components/ui/input-class";
import { clientEnv } from "@/lib/env/client";
import { uploadCoverAction } from "./actions";
import { COVER_MAX_BYTES, COVER_MAX_PX } from "./cover";
import type { FieldDef } from "./registry";
import { parseVideoUrl, VIDEO_URL_MAX } from "./video";

const BTN =
  "border-line inline-flex min-h-10 items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium transition-colors hover:bg-surface-2";

/** Reduce la imagen elegida a WebP (lado mayor 1280 px) antes de subirla. */
async function toWebp(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, COVER_MAX_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(
    Math.round(bitmap.width * scale),
    Math.round(bitmap.height * scale),
  );
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5, 0.35]) {
    const blob = await canvas.convertToBlob({ type: "image/webp", quality });
    if (blob.size <= COVER_MAX_BYTES) return new File([blob], "portada.webp", { type: blob.type });
  }
  throw new Error("La imagen es demasiado pesada incluso reducida.");
}

/** Vista previa del enlace: confirma que el video se puede reproducir antes de guardarlo. */
function Preview({ url }: { url: string }) {
  const video = parseVideoUrl(url);
  const [failed, setFailed] = useState(false);
  if (!url.trim()) return null;
  if (!video) {
    return (
      <p role="alert" className="text-danger text-sm">
        Este enlace no es un video reconocido.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="bg-ink mx-auto flex w-full justify-center overflow-hidden rounded-xl">
        {video.kind === "file" ? (
          <video
            src={video.src}
            poster={video.poster ?? undefined}
            controls
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            className="max-h-72 w-full"
          />
        ) : (
          <iframe
            src={video.src}
            title={`Vista previa (${video.provider})`}
            allow="fullscreen; picture-in-picture; encrypted-media"
            className={video.vertical ? "aspect-[9/16] h-80" : "aspect-video w-full"}
          />
        )}
      </div>
      {failed ? (
        <p role="alert" className="text-danger text-sm">
          El enlace parece correcto, pero el video no se pudo cargar. Revisa que sea público.
        </p>
      ) : (
        <p className="text-muted text-sm">
          {video.provider}: reprodúcelo aquí para comprobar que funciona.
        </p>
      )}
    </div>
  );
}

function Slot({
  number,
  fields,
  value,
  errors,
  onRemove,
}: {
  number: number;
  fields: FieldDef[];
  value: (key: string) => string;
  errors?: Record<string, string[] | undefined>;
  onRemove: () => void;
}) {
  const [urlKey, nameKey, coverKey] = fields.map((f) => f.key) as [string, string, string];
  const [url, setUrl] = useState(() => value(urlKey));
  const [cover, setCover] = useState(() => value(coverKey));
  const [error, setError] = useState<string | null>(null);
  const [uploading, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const pick = (file: File) =>
    start(async () => {
      setError(null);
      try {
        const data = new FormData();
        data.set("file", await toWebp(file));
        const result = await uploadCoverAction(data);
        if (result.key) setCover(result.key);
        else setError(result.error ?? "No se pudo subir la imagen.");
      } catch {
        setError("No se pudo leer la imagen.");
      }
    });

  return (
    <fieldset className="border-line shadow-card flex flex-col gap-4 rounded-2xl border bg-white p-4">
      <legend className="sr-only">Video {number}</legend>
      <div className="flex items-center justify-between gap-3">
        <p aria-hidden="true" className="font-semibold">
          Video {number}
        </p>
        <button type="button" onClick={onRemove} className={`${BTN} text-danger`}>
          <LuTrash2 aria-hidden="true" className="size-4" />
          Quitar video
        </button>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Enlace del video
        <input
          name={urlKey}
          type="url"
          inputMode="url"
          maxLength={VIDEO_URL_MAX}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          aria-invalid={errors?.[urlKey] ? true : undefined}
          className={`${inputClass} font-normal`}
        />
      </label>
      {errors?.[urlKey] ? <p className="text-danger text-sm">{errors[urlKey]?.[0]}</p> : null}
      <Preview key={url} url={url} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nombre o frase (opcional)
        <input
          name={nameKey}
          maxLength={80}
          defaultValue={value(nameKey)}
          placeholder="Ej: Familia Pérez, venta en Ñuñoa"
          className={`${inputClass} font-normal`}
        />
      </label>
      <input type="hidden" name={coverKey} value={cover} />
      <div className="flex flex-wrap items-center gap-3">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`${clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL}/${cover}`}
            alt="Portada elegida"
            className="border-line h-24 w-24 rounded-xl border object-cover"
          />
        ) : null}
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className={BTN}
        >
          <LuImagePlus aria-hidden="true" className="size-4" />
          {uploading ? "Subiendo..." : cover ? "Cambiar portada" : "Subir portada (opcional)"}
        </button>
        {cover ? (
          <button type="button" onClick={() => setCover("")} className={BTN}>
            Quitar portada
          </button>
        ) : null}
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          aria-label={`Elegir portada del video ${number}`}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) pick(file);
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Lista de videos: se muestran los que tienen enlace y se agregan más con un botón. */
export default function VideoSlots({
  fields,
  value,
  errors,
}: {
  fields: FieldDef[];
  value: (key: string) => string;
  errors?: Record<string, string[] | undefined>;
}) {
  const groups = [...new Set(fields.map((f) => f.group!))];
  const of = (g: number) => fields.filter((f) => f.group === g);
  const [open, setOpen] = useState(() => {
    const filled = groups.filter((g) => value(of(g)[0]!.key));
    return filled.length ? filled : [groups[0]!];
  });
  const free = groups.find((g) => !open.includes(g));

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-ink text-xl">Videos</h2>
      {groups.map((g) =>
        open.includes(g) ? (
          <Slot
            key={g}
            number={open.indexOf(g) + 1}
            fields={of(g)}
            value={value}
            errors={errors}
            onRemove={() => setOpen((list) => list.filter((x) => x !== g))}
          />
        ) : (
          // Quitado: se envían vacíos para borrarlo al guardar.
          of(g).map((f) => <input key={f.key} type="hidden" name={f.key} value="" />)
        ),
      )}
      {free ? (
        <button
          type="button"
          onClick={() => setOpen((list) => [...list, free].sort((a, b) => a - b))}
          className={`${BTN} w-fit`}
        >
          <LuPlus aria-hidden="true" className="size-4" />
          Agregar video
        </button>
      ) : null}
    </div>
  );
}
