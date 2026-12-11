"use client";

import { motion, useDragControls } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  LuChevronLeft,
  LuChevronRight,
  LuExpand,
  LuGripVertical,
  LuStar,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import { ActionButton } from "@/shared/components/ui/action-icon";
import ConfirmDialog from "@/shared/components/ui/confirm-dialog";
import { useToast } from "@/shared/components/ui/toaster";
import { clientEnv } from "@/lib/env/client";
import { publicImageUrl } from "@/lib/storage/keys";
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

const nowMs = () => performance.now();

const BATCH = 6;

async function put(url: string, blob: Blob): Promise<void> {
  const res = await fetch(url, { method: "PUT", headers: UPLOAD_HEADERS, body: blob });
  if (!res.ok) throw new Error("No se pudo subir un archivo.");
}

/** Visor a pantalla completa con flechas y Escape. */
function Lightbox({
  images,
  index,
  onIndex,
  onClose,
}: {
  images: ManagedImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const img = images[index];
  const prev = () => onIndex((index - 1 + images.length) % images.length);
  const next = () => onIndex((index + 1) % images.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length);
      if (e.key === "ArrowRight") onIndex((index + 1) % images.length);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, images.length, onIndex, onClose]);
  if (!img) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Imagen ${index + 1} de ${images.length}`}
      className="fixed inset-0 z-[1100] grid place-items-center bg-black/90 p-4"
      onClick={onClose}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={publicImageUrl(clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL, img.prefix, "large")}
        alt={`Imagen ${index + 1}`}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] max-w-full rounded-lg object-contain shadow-2xl"
      />
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
      >
        <LuX aria-hidden="true" className="size-5" />
      </button>
      {images.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Imagen anterior"
            className="absolute left-4 grid size-11 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
          >
            <LuChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Imagen siguiente"
            className="absolute right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
          >
            <LuChevronRight aria-hidden="true" className="size-5" />
          </button>
        </>
      ) : null}
    </div>,
    document.body,
  );
}

/** Tarjeta de imagen: se arrastra para reordenar, se amplia al pasar el cursor y tiene acciones con icono. */
function Tile({
  img,
  index,
  total,
  onDrag,
  onDrop,
  onCover,
  onRemove,
  onOpen,
  registerRef,
}: {
  img: ManagedImage;
  index: number;
  total: number;
  onDrag: (id: string, point: { x: number; y: number }) => void;
  onDrop: () => void;
  onCover: (id: string) => void;
  onRemove: (id: string) => void;
  onOpen: (index: number) => void;
  registerRef: (id: string, el: HTMLLIElement | null) => void;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  return (
    <motion.li
      ref={(el) => registerRef(img.id, el)}
      layout
      transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.7 }}
      drag
      dragControls={controls}
      dragListener={false}
      dragSnapToOrigin
      dragElastic={0}
      dragMomentum={false}
      onDragStart={() => setDragging(true)}
      onDrag={(_, info) => onDrag(img.id, info.point)}
      onDragEnd={() => {
        setDragging(false);
        onDrop();
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || (e.target as HTMLElement).closest("button")) return;
        controls.start(e);
      }}
      style={{ zIndex: dragging ? 30 : 0 }}
      animate={{ scale: dragging ? 1.04 : 1 }}
      className={`group/tile border-line relative cursor-grab rounded-xl border bg-white select-none active:cursor-grabbing ${
        dragging ? "shadow-2xl ring-2 ring-[var(--color-accent)]" : "shadow-card"
      }`}
    >
      <div className="relative overflow-hidden rounded-t-[0.7rem]">
        <PropertyImage
          prefix={img.prefix}
          variant="thumb"
          alt={`Imagen ${index + 1}`}
          width={img.width ? Math.min(img.width, 480) : 480}
          height={
            img.height
              ? Math.round((img.height / (img.width ?? 1)) * Math.min(img.width ?? 480, 480))
              : 320
          }
          className="pointer-events-none aspect-[3/2] w-full object-cover transition-[filter] duration-300 group-hover/tile:brightness-75"
        />
        {index === 0 ? (
          <span className="bg-accent absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-white shadow">
            <LuStar aria-hidden="true" className="size-3" />
            Portada
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onOpen(index)}
          aria-label={`Ampliar imagen ${index + 1}`}
          className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/tile:opacity-100 focus-visible:opacity-100"
        >
          <span className="grid size-11 place-items-center rounded-full bg-white/90 text-[var(--color-accent)] shadow-lg">
            <LuExpand aria-hidden="true" className="size-5" />
          </span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-1 p-1.5">
        <button
          type="button"
          aria-label={`Arrastrar imagen ${index + 1} para cambiar su orden`}
          onPointerDown={(e) => controls.start(e)}
          className="text-muted hover:bg-surface-2 grid size-9 cursor-grab touch-none place-items-center rounded-full active:cursor-grabbing"
        >
          <LuGripVertical aria-hidden="true" className="size-4" />
        </button>
        <span className="text-muted text-xs tabular-nums">
          {index + 1} / {total}
        </span>
        <div className="flex">
          {index !== 0 ? (
            <ActionButton label="Hacer portada" icon={LuStar} onClick={() => onCover(img.id)} />
          ) : null}
          <ActionButton
            label="Eliminar"
            icon={LuTrash2}
            tone="danger"
            onClick={() => onRemove(img.id)}
          />
        </div>
      </div>
    </motion.li>
  );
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
  const [deleting, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [order, setOrder] = useState<string[] | null>(null);
  const { notify } = useToast();

  const byId = new Map(images.map((i) => [i.id, i]));
  const shown = (order ?? images.map((i) => i.id)).filter((id) => byId.has(id));
  const remaining = MAX_IMAGES_PER_PROPERTY - images.length;

  async function onFiles(files: File[]) {
    setErrors([]);
    const accepted = files.slice(0, Math.max(0, remaining));
    const problems: string[] = [];
    if (files.length > accepted.length) {
      notify({
        tone: "error",
        title: "Límite de fotos",
        message: `El límite máximo de fotos por propiedad es ${MAX_IMAGES_PER_PROPERTY}.`,
        key: "images-limit",
      });
    }
    setBusy(true);
    let done = 0;
    let saved = 0;
    if (accepted.length > 0)
      notify({
        tone: "success",
        title: "Subiendo imágenes",
        message: `Procesando ${accepted.length} ${accepted.length === 1 ? "imagen" : "imágenes"}. No cierres la página.`,
        key: "images-uploading",
      });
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
        else saved += res.saved;
      }
      done += batch.length;
    }
    setProgress(null);
    setBusy(false);
    setErrors(problems);
    if (saved > 0)
      notify({
        tone: "success",
        title: saved === 1 ? "Imagen subida" : "Imágenes subidas",
        message:
          saved === 1
            ? "Se subió 1 imagen a la propiedad."
            : `Se subieron ${saved} imágenes a la propiedad.`,
        key: `images-uploaded-${saved}-${Date.now()}`,
      });
    if (problems.length > 0)
      notify({
        tone: "error",
        title: saved > 0 ? "Algunas imágenes no se subieron" : "No se pudo subir",
        items: problems.slice(0, 5),
        key: `images-problems-${problems.join("|")}`,
      });
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  const tiles = useRef(new Map<string, HTMLLIElement>());
  const registerRef = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) tiles.current.set(id, el);
    else tiles.current.delete(id);
  }, []);
  const liveOrder = useRef<string[]>([]);
  const lockUntil = useRef(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const closeViewer = useCallback(() => setViewer(null), []);

  function persist(next: string[]) {
    const unchanged = next.every((id, i) => id === images[i]?.id);
    if (unchanged) {
      setOrder(null);
      return;
    }
    setOrder(next);
    startTransition(async () => {
      const res = await reorderImagesAction({ propertyId, imageIds: next });
      if (!res.ok) setErrors([res.message ?? "No se pudo reordenar."]);
      else
        notify({
          tone: "success",
          message: "Orden de las imágenes guardado.",
          key: "images-order",
        });
      setOrder(null);
      router.refresh();
    });
  }

  // Mientras se arrastra, la tarjeta que queda bajo el cursor cede su lugar con una animacion suave.
  function onDrag(id: string, point: { x: number; y: number }) {
    if (nowMs() < lockUntil.current) return;
    const base = liveOrder.current.length ? liveOrder.current : shown;
    const from = base.indexOf(id);
    const px = point.x - window.scrollX;
    const py = point.y - window.scrollY;
    for (const [other, el] of tiles.current) {
      if (other === id) continue;
      const r = el.getBoundingClientRect();
      if (px > r.left && px < r.right && py > r.top && py < r.bottom) {
        const to = base.indexOf(other);
        if (from < 0 || to < 0 || to === from) return;
        const next = [...base];
        next.splice(from, 1);
        next.splice(to, 0, id);
        liveOrder.current = next;
        lockUntil.current = nowMs() + 220;
        setOrder(next);
        return;
      }
    }
  }

  function onDrop() {
    const next = liveOrder.current;
    liveOrder.current = [];
    if (next.length) persist(next);
  }

  function makeCover(id: string) {
    persist([id, ...shown.filter((x) => x !== id)]);
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteImageAction({ propertyId, imageId: id });
      if (!res.ok) setErrors([res.message ?? "No se pudo eliminar."]);
      notify(
        res.ok
          ? { tone: "success", message: "Imagen eliminada.", key: `image-deleted-${id}` }
          : { tone: "error", message: res.message ?? "No se pudo eliminar." },
      );
      setToDelete(null);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="imagenes" className="flex flex-col gap-4">
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Eliminar imagen"
        pending={deleting}
        confirmLabel="Sí, eliminar imagen"
        onConfirm={() => toDelete && remove(toDelete)}
      >
        <p>Vas a eliminar esta imagen de la propiedad. No se puede deshacer.</p>
      </ConfirmDialog>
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
            className={`bg-brand-blue inline-flex min-h-11 cursor-pointer items-center rounded-lg px-4 text-sm font-medium text-white ${busy || remaining <= 0 ? "pointer-events-none opacity-60" : ""}`}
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
        <>
          <p className="text-muted text-xs">
            Arrastra las imágenes para cambiar su orden. La primera es la portada.
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((id, index) => (
              <Tile
                key={id}
                img={byId.get(id)!}
                index={index}
                total={shown.length}
                onDrag={onDrag}
                onDrop={onDrop}
                onCover={makeCover}
                onRemove={setToDelete}
                onOpen={setViewer}
                registerRef={registerRef}
              />
            ))}
          </ul>
          {viewer !== null ? (
            <Lightbox
              images={shown.map((id) => byId.get(id)!)}
              index={Math.min(viewer, shown.length - 1)}
              onIndex={setViewer}
              onClose={closeViewer}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
