"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Button from "@/shared/components/ui/button";
import { MAX_IMAGES_PER_PROPERTY, UPLOAD_HEADERS } from "@/lib/storage/keys";
import {
  confirmImageUploadsAction,
  deleteImageAction,
  reorderImagesAction,
  requestImageUploadsAction,
} from "./image-actions";
import { ACCEPTED_TYPES, compressImage } from "./compress-image";
import PropertyImage from "./property-image";

export type ManagedImage = {
  id: string;
  prefix: string;
  width: number | null;
  height: number | null;
};

const BATCH = 6;

async function put(url: string, blob: Blob): Promise<void> {
  const res = await fetch(url, { method: "PUT", headers: UPLOAD_HEADERS, body: blob });
  if (!res.ok) throw new Error("No se pudo subir un archivo.");
}

export default function ImageManager({
  propertyId,
  images,
}: {
  propertyId: string;
  images: ManagedImage[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [, startTransition] = useTransition();
  const [order, setOrder] = useState<string[] | null>(null);

  const byId = new Map(images.map((i) => [i.id, i]));
  const shown = (order ?? images.map((i) => i.id)).filter((id) => byId.has(id));
  const remaining = MAX_IMAGES_PER_PROPERTY - images.length;

  async function onFiles(files: File[]) {
    setErrors([]);
    const accepted = files.slice(0, Math.max(0, remaining));
    const problems: string[] = [];
    if (files.length > accepted.length) {
      problems.push(`Solo caben ${remaining} imágenes más (máximo ${MAX_IMAGES_PER_PROPERTY}).`);
    }
    setBusy(true);
    let done = 0;
    for (let start = 0; start < accepted.length; start += BATCH) {
      const batch = accepted.slice(start, start + BATCH);
      setProgress(`Procesando ${done + 1}-${done + batch.length} de ${accepted.length}...`);
      const prepared: { file: File; data: Awaited<ReturnType<typeof compressImage>> }[] = [];
      for (const file of batch) {
        try {
          prepared.push({ file, data: await compressImage(file) });
        } catch (e) {
          problems.push(`${file.name}: ${e instanceof Error ? e.message : "no se pudo procesar"}`);
        }
      }
      if (prepared.length === 0) continue;

      const ticket = await requestImageUploadsAction({
        propertyId,
        files: prepared.map((p) => ({ large: p.data.large.size, thumb: p.data.thumb.size })),
      });
      if (!ticket.ok) {
        problems.push(ticket.message);
        break;
      }
      const uploaded: { imageId: string; width: number; height: number }[] = [];
      await Promise.all(
        prepared.map(async (p, i) => {
          const t = ticket.tickets[i];
          if (!t) return;
          try {
            await Promise.all([put(t.urls.large, p.data.large), put(t.urls.thumb, p.data.thumb)]);
            uploaded.push({ imageId: t.imageId, width: p.data.width, height: p.data.height });
          } catch {
            problems.push(`${p.file.name}: falló la subida.`);
          }
        }),
      );
      if (uploaded.length > 0) {
        const res = await confirmImageUploadsAction({ propertyId, images: uploaded });
        if (!res.ok) problems.push(res.message);
      }
      done += batch.length;
    }
    setProgress(null);
    setBusy(false);
    setErrors(problems);
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  function applyOrder(next: string[]) {
    setOrder(next);
    startTransition(async () => {
      const res = await reorderImagesAction({ propertyId, imageIds: next });
      if (!res.ok) setErrors([res.message ?? "No se pudo reordenar."]);
      setOrder(null);
      router.refresh();
    });
  }

  function move(index: number, to: number) {
    const next = [...shown];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(to, 0, item);
    applyOrder(next);
  }

  function remove(id: string) {
    if (!window.confirm("¿Eliminar esta imagen? No se puede deshacer.")) return;
    startTransition(async () => {
      const res = await deleteImageAction({ propertyId, imageId: id });
      if (!res.ok) setErrors([res.message ?? "No se pudo eliminar."]);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="imagenes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="imagenes" className="text-lg font-semibold">
            Imágenes
          </h2>
          <p className="text-muted text-sm">
            {images.length} de {MAX_IMAGES_PER_PROPERTY}. La primera es la portada. Se optimizan en
            tu navegador antes de subir.
          </p>
        </div>
        <div>
          <input
            ref={inputRef}
            id="files"
            type="file"
            multiple
            accept={ACCEPTED_TYPES.join(",")}
            className="sr-only"
            disabled={busy || remaining <= 0}
            onChange={(e) => void onFiles(Array.from(e.target.files ?? []))}
          />
          <label
            htmlFor="files"
            className={`bg-accent inline-flex min-h-11 cursor-pointer items-center rounded-lg px-4 text-sm font-medium text-white ${busy || remaining <= 0 ? "pointer-events-none opacity-60" : ""}`}
          >
            Subir imágenes
          </label>
        </div>
      </div>

      <div role="status" aria-live="polite" className="text-sm">
        {progress}
      </div>
      {errors.length > 0 ? (
        <ul role="alert" className="text-danger list-disc pl-5 text-sm">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      ) : null}

      {shown.length === 0 ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          Aún no hay imágenes.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((id, index) => {
            const img = byId.get(id)!;
            return (
              <li key={id} className="border-line overflow-hidden rounded-lg border bg-white">
                <div className="relative">
                  <PropertyImage
                    prefix={img.prefix}
                    variant="thumb"
                    alt={`Imagen ${index + 1}`}
                    width={img.width ? Math.min(img.width, 480) : 480}
                    height={
                      img.height
                        ? Math.round(
                            (img.height / (img.width ?? 1)) * Math.min(img.width ?? 480, 480),
                          )
                        : 320
                    }
                    className="aspect-[3/2] w-full object-cover"
                  />
                  {index === 0 ? (
                    <span className="bg-ink absolute top-2 left-2 rounded px-2 py-0.5 text-xs text-white">
                      Portada
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1 p-2">
                  <Button
                    variant="secondary"
                    className="min-h-9 px-2 text-xs"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`Mover imagen ${index + 1} antes`}
                  >
                    ←
                  </Button>
                  <Button
                    variant="secondary"
                    className="min-h-9 px-2 text-xs"
                    disabled={index === shown.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`Mover imagen ${index + 1} después`}
                  >
                    →
                  </Button>
                  {index !== 0 ? (
                    <Button
                      variant="secondary"
                      className="min-h-9 px-2 text-xs"
                      onClick={() => move(index, 0)}
                    >
                      Portada
                    </Button>
                  ) : null}
                  <Button
                    variant="danger"
                    className="min-h-9 px-2 text-xs"
                    onClick={() => remove(id)}
                    aria-label={`Eliminar imagen ${index + 1}`}
                  >
                    Eliminar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
