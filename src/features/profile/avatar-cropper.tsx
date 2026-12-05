"use client";

import { useEffect, useRef, useState } from "react";
import { LuCheck, LuZoomIn, LuZoomOut } from "react-icons/lu";
import { AVATAR_SIZE_PX } from "@/lib/storage/avatar";
import Modal from "@/shared/components/ui/modal";
import {
  DEFAULT_FRAMING,
  MAX_ZOOM,
  clampFraming,
  drawAvatar,
  type Framing,
} from "./compress-avatar";

const STEP = 12;

/**
 * Vista de ajuste previa al guardado: se arrastra la imagen para encuadrarla y se acerca con el control de
 * zoom. El circulo muestra como se vera el avatar. Tambien se mueve con las flechas y se acerca con + y -.
 */
export default function AvatarCropper({
  bitmap,
  busy = false,
  onCancel,
  onConfirm,
  size = AVATAR_SIZE_PX,
  shape = "circle",
  title = "Ajusta tu foto",
  help,
}: {
  /** Lado del cuadrado de trabajo (px). */
  size?: number;
  /** "circle" muestra la mascara de avatar; "square" encuadra una foto cuadrada. */
  shape?: "circle" | "square";
  title?: string;
  help?: string;
  bitmap: ImageBitmap | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (framing: Framing) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [framing, setFraming] = useState<Framing>(DEFAULT_FRAMING);

  // Cada imagen nueva empieza centrada y sin zoom.
  const [current, setCurrent] = useState(bitmap);
  if (current !== bitmap) {
    setCurrent(bitmap);
    setFraming(DEFAULT_FRAMING);
  }

  const apply = (next: Framing) => bitmap && setFraming(clampFraming(bitmap, next, size));

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx && bitmap) drawAvatar(ctx, bitmap, framing, size);
  }, [bitmap, framing, size]);

  function onKey(e: React.KeyboardEvent) {
    const move: Record<string, [number, number]> = {
      ArrowLeft: [STEP, 0],
      ArrowRight: [-STEP, 0],
      ArrowUp: [0, STEP],
      ArrowDown: [0, -STEP],
    };
    const m = move[e.key];
    if (m) {
      e.preventDefault();
      apply({ ...framing, x: framing.x + m[0], y: framing.y + m[1] });
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      apply({ ...framing, zoom: framing.zoom + 0.1 });
    } else if (e.key === "-") {
      e.preventDefault();
      apply({ ...framing, zoom: framing.zoom - 0.1 });
    }
  }

  return (
    <Modal open={bitmap !== null} onClose={onCancel} title={title} size="md">
      <p className="text-muted text-sm">
        {help ??
          (shape === "circle"
            ? "Arrastra para encuadrar y usa el zoom. Así se verá dentro del círculo."
            : "Arrastra para encuadrar y usa el zoom. Así se verá dentro de la tarjeta cuadrada.")}
      </p>
      <div
        className="mx-auto"
        style={{ width: Math.min(size, 360), height: Math.min(size, 360), maxWidth: "100%" }}
      >
        <div
          role="group"
          tabIndex={0}
          aria-label="Encuadre de la foto. Usa las flechas para mover y más o menos para el zoom."
          onKeyDown={onKey}
          className="focus-visible:outline-accent relative size-full touch-none overflow-hidden rounded-xl bg-white outline-offset-2 select-none"
        >
          <canvas
            ref={canvas}
            width={size}
            height={size}
            data-testid="avatar-crop-canvas"
            className="size-full cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { px: e.clientX, py: e.clientY, x: framing.x, y: framing.y };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const k = size / e.currentTarget.getBoundingClientRect().width;
              apply({
                ...framing,
                x: d.x + (e.clientX - d.px) * k,
                y: d.y + (e.clientY - d.py) * k,
              });
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          />
          {/* Mascara: oscurece lo que queda fuera del circulo del avatar; la foto cuadrada se ve completa. */}
          {shape === "circle" ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(255,255,255,0.72)] ring-2 ring-white"
            />
          ) : (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-white/80 ring-inset"
            />
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <LuZoomOut aria-hidden="true" className="text-muted size-5 shrink-0" />
        <input
          type="range"
          aria-label="Zoom"
          min={1}
          max={MAX_ZOOM}
          step={0.05}
          value={framing.zoom}
          onChange={(e) => apply({ ...framing, zoom: Number(e.target.value) })}
          className="accent-brand-blue w-full"
        />
        <LuZoomIn aria-hidden="true" className="text-muted size-5 shrink-0" />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="border-line text-ink hover:bg-surface-2 min-h-11 rounded-full border px-5 text-sm font-medium transition-colors disabled:opacity-60"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => onConfirm(clampFraming(bitmap!, framing, size))}
          disabled={busy || !bitmap}
          className="bg-brand-blue hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white transition-colors disabled:opacity-60"
        >
          <LuCheck aria-hidden="true" className="size-4" />
          {busy ? "Guardando..." : "Guardar foto"}
        </button>
      </div>
    </Modal>
  );
}
