"use client";

import { motion, useDragControls } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import {
  LuChevronLeft,
  LuChevronRight,
  LuExpand,
  LuGripVertical,
  LuImagePlus,
  LuLoaderCircle,
  LuRefreshCw,
  LuStar,
  LuTriangleAlert,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import { ActionButton } from "@/shared/components/ui/action-icon";
import Switch from "@/shared/components/ui/switch";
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
import { moveId, resolveOrder } from "./image-order";
import {
  browserStore,
  runUploadQueue,
  RetryableError,
  type ItemState,
  type QueueItem,
  withUploadLock,
} from "./upload-queue";
import PropertyImage from "./property-image";
import { loadWatermark, WATERMARK_SRC } from "./watermark";

export type ManagedImage = {
  id: string;
  prefix: string;
  width: number | null;
  height: number | null;
};

const subscribeNothing = () => () => {};

function readWatermarkChoice(userId: string): boolean {
  try {
    return localStorage.getItem(`pcs:watermark:${userId}`) === "1";
  } catch {
    return false;
  }
}

const STATE_LABEL: Record<ItemState, string> = {
  "en-cola": "En cola",
  optimizando: "Optimizando",
  subiendo: "Subiendo",
  guardando: "Guardando",
  error: "Pendiente",
};

type Pending = { id: string; name: string; state: ItemState; message?: string };

/** Esqueleto de una foto que todavia se esta subiendo (o que quedo pendiente). */
function PendingTile({ item, onDiscard }: { item: Pending; onDiscard: (id: string) => void }) {
  const failed = item.state === "error";
  return (
    <li
      data-pending={item.state}
      className={`border-line shadow-card flex flex-col overflow-hidden rounded-xl border bg-white ${failed ? "border-warn/60" : ""}`}
    >
      <div
        className={`grid aspect-[3/2] w-full place-items-center gap-1 p-2 text-center ${failed ? "bg-warn-soft" : "bg-surface-2 animate-pulse motion-reduce:animate-none"}`}
      >
        {failed ? (
          <LuTriangleAlert aria-hidden="true" className="text-warn size-6" />
        ) : (
          <LuLoaderCircle
            aria-hidden="true"
            className="text-brand-blue-text size-6 animate-spin motion-reduce:animate-none"
          />
        )}
        <span className="text-ink text-xs font-medium">{STATE_LABEL[item.state]}</span>
      </div>
      <div className="flex items-center justify-between gap-1 p-1.5">
        <span
          className="text-muted min-w-0 truncate pl-2 text-xs"
          title={item.message ?? item.name}
        >
          {item.name}
        </span>
        {failed ? (
          <ActionButton
            label="Quitar de la cola"
            icon={LuX}
            tone="danger"
            onClick={() => onDiscard(item.id)}
          />
        ) : (
          <span className="size-9" />
        )}
      </div>
    </li>
  );
}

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

/** Espera antes de que una pulsacion en pantalla tactil pase a mover la foto (un deslizamiento sigue desplazando). */
const LONG_PRESS_MS = 250;

/** Tarjeta de imagen: se arrastra entera para reordenar, se amplia al pasar el cursor y tiene acciones con icono. */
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
  onDrop: (id: string, point: { x: number; y: number }) => void;
  onCover: (id: string) => void;
  onRemove: (id: string) => void;
  onOpen: (index: number) => void;
  registerRef: (id: string, el: HTMLLIElement | null) => void;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const card = useRef<HTMLLIElement | null>(null);
  /** El gesto movio (o tomo) la foto: el clic que viene despues no debe ampliarla. */
  const moved = useRef(false);
  /** Hay un arrastre en curso: motion puede avisar un movimiento atrasado despues de soltar. */
  const active = useRef(false);
  const held = useRef(false);
  const cancelPress = useRef(() => {});

  // Con la foto tomada en pantalla tactil, el dedo la mueve en vez de desplazar la pagina.
  useEffect(() => {
    const el = card.current;
    const block = (e: TouchEvent) => {
      if (held.current) e.preventDefault();
    };
    el?.addEventListener("touchmove", block, { passive: false });
    return () => {
      el?.removeEventListener("touchmove", block);
      cancelPress.current();
    };
  }, []);

  function onPointerDown(e: React.PointerEvent) {
    moved.current = false;
    const button = (e.target as HTMLElement).closest("button");
    // Los botones de accion no arrastran; el que cubre la imagen (ampliar) si.
    if (e.button !== 0 || (button && !button.dataset.dragSurface)) return;
    if (e.pointerType !== "touch") {
      controls.start(e);
      return;
    }
    const event = e.nativeEvent;
    const stop = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      if (held.current) {
        held.current = false;
        setDragging(false);
      }
    };
    const onMove = (m: PointerEvent) => {
      if (!held.current && Math.hypot(m.clientX - event.clientX, m.clientY - event.clientY) > 8)
        stop();
    };
    const timer = setTimeout(() => {
      held.current = true;
      moved.current = true;
      setDragging(true);
      controls.start(event);
    }, LONG_PRESS_MS);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    cancelPress.current = stop;
  }

  return (
    <motion.li
      ref={(el) => {
        card.current = el;
        registerRef(img.id, el);
      }}
      layout
      transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.7 }}
      drag
      dragControls={controls}
      dragListener={false}
      dragSnapToOrigin
      dragElastic={0}
      dragMomentum={false}
      onDragStart={() => {
        active.current = true;
        moved.current = true;
        setDragging(true);
      }}
      onDrag={(_, info) => {
        if (active.current) onDrag(img.id, info.point);
      }}
      onDragEnd={(_, info) => {
        active.current = false;
        setDragging(false);
        onDrop(img.id, info.point);
      }}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => {
        if (held.current) e.preventDefault();
      }}
      style={{ zIndex: dragging ? 30 : 0 }}
      animate={{ scale: dragging ? 1.04 : 1 }}
      className={`group/tile border-line relative cursor-grab rounded-xl border bg-white transition-shadow select-none [-webkit-touch-callout:none] active:cursor-grabbing ${
        dragging
          ? "shadow-2xl ring-2 ring-[var(--color-accent)]"
          : "shadow-card hover:shadow-xl hover:ring-2 hover:ring-[var(--color-accent)]/50"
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
          className="pointer-events-none aspect-[3/2] w-full object-cover transition-opacity duration-200 group-hover/tile:opacity-75"
        />
        {index === 0 ? (
          <span className="bg-accent absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-white shadow">
            <LuStar aria-hidden="true" className="size-3" />
            Portada
          </span>
        ) : null}
        <button
          type="button"
          data-drag-surface="true"
          onClick={(e) => {
            // e.detail es 0 cuando se activa con el teclado.
            if (e.detail === 0 || !moved.current) onOpen(index);
          }}
          aria-label={`Ampliar imagen ${index + 1}`}
          className="absolute inset-0 grid cursor-grab place-items-center opacity-0 transition-opacity duration-200 group-hover/tile:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
        >
          <span className="grid size-11 place-items-center rounded-full bg-white/90 text-[var(--color-accent)] shadow-lg">
            <LuExpand aria-hidden="true" className="size-5" />
          </span>
          <span className="absolute bottom-2 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white [@media(hover:none)]:hidden">
            Arrastra para mover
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
  userId,
  images,
}: {
  propertyId: string;
  userId: string;
  images: ManagedImage[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [store] = useState(browserStore);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);
  const [total, setTotal] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleting, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [order, setOrder] = useState<string[] | null>(null);
  const { notify } = useToast();
  // La preferencia se recuerda en este equipo. Por defecto las fotos se suben sin marca.
  const remembered = useSyncExternalStore(
    subscribeNothing,
    () => readWatermarkChoice(userId),
    () => false,
  );
  const [chosen, setWatermark] = useState<boolean | null>(null);
  const watermark = chosen ?? remembered;
  function chooseWatermark(value: boolean) {
    setWatermark(value);
    try {
      localStorage.setItem(`pcs:watermark:${userId}`, value ? "1" : "0");
    } catch {
      // sin almacenamiento solo dura esta visita
    }
  }

  const byId = new Map(images.map((i) => [i.id, i]));
  const shown = resolveOrder(
    images.map((i) => i.id),
    order,
  );
  const remaining = MAX_IMAGES_PER_PROPERTY - images.length - pending.length;
  const failed = pending.filter((p) => p.state === "error").length;

  const running = useRef(false);
  /** Fotos elegidas que todavia se estan guardando en el navegador. */
  const writing = useRef(new Set<string>());
  const again = useRef(false);

  /** Sube todo lo que haya en la cola. Si se agregan fotos mientras tanto, se hace otra pasada. */
  const run = useCallback(async () => {
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setBusy(true);
    setErrors([]);
    let saved = 0;
    let offline = false;
    const problems: string[] = [];
    try {
      await withUploadLock(propertyId, async () => {
        do {
          again.current = false;
          const items = await store.all(userId, propertyId);
          // Otra pestaña (o esta misma antes de recargar) pudo subir algunas mientras se esperaba el turno.
          const left = new Set(items.map((i) => i.id));
          setPending((list) => list.filter((p) => left.has(p.id) || writing.current.has(p.id)));
          if (items.length === 0) break;
          const result = await runUploadQueue(items, {
            store,
            isOnline: () => navigator.onLine,
            compress: async (i) => {
              let mark: ImageBitmap | null = null;
              if (i.watermark) {
                mark = await loadWatermark().catch(() => {
                  throw new RetryableError("No se pudo cargar la marca de agua. Reintenta.");
                });
              }
              return compressImage(new File([i.file], i.name, { type: i.type }), mark);
            },
            requestTickets: (files) => requestImageUploadsAction({ propertyId, files }),
            put,
            confirm: (uploaded) => confirmImageUploadsAction({ propertyId, images: uploaded }),
            onState: (id, state, message) =>
              setPending((list) => list.map((p) => (p.id === id ? { ...p, state, message } : p))),
            onSaved: (ids) => setPending((list) => list.filter((p) => !ids.includes(p.id))),
          });
          saved += result.saved;
          problems.push(...result.rejected.map((r) => `${r.name}: ${r.message}`));
          if (result.message) problems.push(result.message);
          offline = result.offline;
          if (result.offline) {
            problems.push(
              "Se perdió la conexión. Las fotos quedaron guardadas y se reanudarán solas.",
            );
            break;
          }
        } while (again.current);
      });
    } finally {
      running.current = false;
      setBusy(false);
    }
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
    // Sin conexion no se refresca: Next recargaria la pagina entera y el navegador mostraria "sin internet".
    if (saved > 0 && !offline && navigator.onLine) router.refresh();
  }, [store, userId, propertyId, notify, router]);

  // Al entrar (o al volver tras una recarga) se retoman las fotos que quedaron a medias; y al volver internet.
  // Sin marca de "ya se hizo": Next conserva la pagina oculta y al volver a ella hay que mirar la cola otra vez.
  useEffect(() => {
    let active = true;
    void store.all(userId, propertyId).then((items) => {
      if (!active || running.current || items.length === 0) return;
      setPending(items.map((i) => ({ id: i.id, name: i.name, state: "en-cola" })));
      setTotal(items.length);
      notify({
        tone: "warning",
        title: "Retomando la subida",
        message: `Quedaban ${items.length} fotos pendientes.`,
        key: "images-resume",
      });
      void run();
    });
    return () => {
      active = false;
    };
  }, [store, userId, propertyId, notify, run]);
  useEffect(() => {
    const onOnline = () => void run();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [run]);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function onFiles(files: File[]) {
    const accepted = files.slice(0, Math.max(0, remaining));
    if (files.length > accepted.length) {
      notify({
        tone: "error",
        title: "Límite de fotos",
        message: `El límite máximo de fotos por propiedad es ${MAX_IMAGES_PER_PROPERTY}.`,
        key: "images-limit",
      });
    }
    if (inputRef.current) inputRef.current.value = "";
    if (accepted.length === 0) return;
    const now = Date.now();
    const items: QueueItem[] = accepted.map((file, i) => ({
      id: crypto.randomUUID(),
      userId,
      propertyId,
      name: file.name,
      file,
      type: file.type,
      addedAt: now + i,
      watermark,
    }));
    setPending((list) => [
      ...list,
      ...items.map((i) => ({ id: i.id, name: i.name, state: "en-cola" as const })),
    ]);
    setTotal((t) => (pending.length === 0 ? items.length : t + items.length));
    notify({
      tone: "success",
      title: "Subiendo imágenes",
      message: `Procesando ${items.length} ${items.length === 1 ? "imagen" : "imágenes"}. Si la página se cierra, se retoman al volver.`,
      key: `images-uploading-${now}`,
    });
    // Primero se guardan todas en el navegador: desde aqui, una recarga ya no las pierde.
    items.forEach((i) => writing.current.add(i.id));
    for (const item of items) {
      await store.put(item);
      writing.current.delete(item.id);
    }
    await run();
  }

  async function discard(id: string) {
    await store.remove([id]);
    setPending((list) => list.filter((p) => p.id !== id));
  }

  const tiles = useRef(new Map<string, HTMLLIElement>());
  const registerRef = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) tiles.current.set(id, el);
    else tiles.current.delete(id);
  }, []);
  const liveOrder = useRef<string[]>([]);
  const [viewer, setViewer] = useState<number | null>(null);
  const closeViewer = useCallback(() => setViewer(null), []);

  function persist(next: string[]) {
    // Se muestra el orden elegido desde ya y se mantiene: solo se deshace si el servidor lo rechaza.
    setOrder(next);
    if (next.every((id, i) => id === images[i]?.id)) return;
    startTransition(async () => {
      const failedReorder = (message: string) => {
        setOrder(null);
        setErrors([message]);
        notify({ tone: "error", message, key: "images-order-error" });
      };
      try {
        const res = await reorderImagesAction({ propertyId, imageIds: next });
        if (!res.ok) failedReorder(res.message ?? "No se pudo reordenar.");
        else
          notify({
            tone: "success",
            message: "Orden de las imágenes guardado.",
            key: "images-order",
          });
      } catch {
        failedReorder("Sin conexión: el orden no se guardó.");
      }
    });
  }

  // Mientras se arrastra, las demas ceden su lugar. Se mira la casilla de la cuadricula bajo el cursor (posicion
  // de maquetacion, que las animaciones en curso no alteran): asi la foto queda justo donde se suelta.
  function onDrag(id: string, point: { x: number; y: number }) {
    const base = liveOrder.current.length ? liveOrder.current : shown;
    const px = point.x - window.scrollX;
    const py = point.y - window.scrollY;
    const slots = [...tiles.current.values()]
      .map((el) => {
        const parent = (el.offsetParent ?? document.body).getBoundingClientRect();
        return {
          left: parent.left + el.offsetLeft,
          top: parent.top + el.offsetTop,
          width: el.offsetWidth,
          height: el.offsetHeight,
        };
      })
      .sort((x, y) => x.top - y.top || x.left - y.left);
    const to = slots.findIndex(
      (r) => px > r.left && px < r.left + r.width && py > r.top && py < r.top + r.height,
    );
    const next = moveId(base, id, to);
    if (next === base) return;
    liveOrder.current = next;
    setOrder(next);
  }

  function onDrop(id: string, point: { x: number; y: number }) {
    onDrag(id, point);
    const next = liveOrder.current;
    liveOrder.current = [];
    if (next.length) persist(next);
  }

  function makeCover(id: string) {
    persist([id, ...shown.filter((x) => x !== id)]);
  }

  function remove(id: string) {
    startTransition(async () => {
      try {
        const res = await deleteImageAction({ propertyId, imageId: id });
        if (!res.ok) setErrors([res.message ?? "No se pudo eliminar."]);
        notify(
          res.ok
            ? { tone: "success", message: "Imagen eliminada.", key: `image-deleted-${id}` }
            : { tone: "error", message: res.message ?? "No se pudo eliminar." },
        );
        router.refresh();
      } catch {
        notify({ tone: "error", message: "Sin conexión: la imagen no se eliminó." });
      }
      setToDelete(null);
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
            className="peer sr-only"
            disabled={remaining <= 0}
            onChange={(e) => void onFiles(Array.from(e.target.files ?? []))}
          />
          <label
            htmlFor="files"
            className={`bg-brand-blue hover:bg-ink peer-focus-visible:ring-brand-blue inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-medium text-white shadow-sm transition-[background-color,box-shadow] duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 hover:shadow-md ${remaining <= 0 ? "pointer-events-none opacity-60" : ""}`}
          >
            <LuImagePlus aria-hidden="true" className="size-4" />
            Subir imágenes
          </label>
        </div>
      </div>

      <div className="border-line shadow-card flex flex-col gap-3 rounded-2xl border bg-white p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <Switch
            checked={watermark}
            onChange={chooseWatermark}
            label="¿Publicar las fotos con marca de agua?"
            description={
              watermark
                ? "Las fotos que subas desde ahora llevarán el logo abajo a la derecha."
                : "Las fotos se subirán sin logo."
            }
          />
          <p className="text-muted mt-2 text-xs">
            Elígelo antes de subir: no cambia las fotos que ya están cargadas.
          </p>
        </div>
        {/* Vista previa de como quedara una foto. */}
        <div
          aria-hidden="true"
          className="from-brand-blue/70 to-ink relative aspect-[3/2] w-40 shrink-0 self-center overflow-hidden rounded-lg bg-gradient-to-br"
        >
          <Image
            src={WATERMARK_SRC}
            alt=""
            width={104}
            height={41}
            unoptimized
            className={`absolute right-1.5 bottom-1.5 h-auto w-20 transition-opacity duration-300 ${watermark ? "opacity-85" : "opacity-0"}`}
          />
          <span className="absolute top-1.5 left-2 text-[0.65rem] font-medium text-white">
            Vista previa
          </span>
        </div>
      </div>

      {pending.length > 0 ? (
        <div className="border-line shadow-card flex flex-col gap-2 rounded-2xl border bg-white p-4">
          <div role="status" aria-live="polite" className="text-ink text-sm font-medium">
            {busy
              ? `Subiendo fotos: ${Math.max(0, total - pending.length)} de ${total} listas. Puedes seguir en esta página.`
              : `${pending.length} ${pending.length === 1 ? "foto pendiente" : "fotos pendientes"} de subir. Siguen guardadas en este equipo.`}
          </div>
          <div
            role="progressbar"
            aria-label="Progreso de la subida"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.max(0, total - pending.length)}
            className="bg-surface-2 h-2 overflow-hidden rounded-full"
          >
            <div
              className="from-brand-blue to-brand-green h-full rounded-full bg-gradient-to-r transition-[width] duration-500"
              style={{ width: `${total ? ((total - pending.length) / total) * 100 : 0}%` }}
            />
          </div>
          {!busy && failed > 0 ? (
            <div>
              <button
                type="button"
                onClick={() => void run()}
                className="bg-brand-blue-text inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-white"
              >
                <LuRefreshCw aria-hidden="true" className="size-4" />
                Reintentar
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {errors.length > 0 ? (
        <ul role="alert" className="text-danger list-disc pl-5 text-sm">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      ) : null}

      {shown.length === 0 && pending.length === 0 ? (
        <p className="border-line text-muted rounded-2xl border border-dashed p-8 text-center">
          Aún no hay imágenes.
        </p>
      ) : (
        <>
          <p className="text-muted text-xs">
            Arrastra una foto para cambiar su orden (en el celular, mantenla presionada). La primera
            es la portada.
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
            {pending.map((item) => (
              <PendingTile key={item.id} item={item} onDiscard={(id) => void discard(id)} />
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
