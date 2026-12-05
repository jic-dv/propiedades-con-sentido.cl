"use client";

import { useEffect, useRef, useState } from "react";
import { LuCamera, LuTrash2 } from "react-icons/lu";
import { AVATAR_ACCEPT, initialsOf } from "@/lib/storage/avatar";
import {
  TEAM_PHOTO_HINT,
  TEAM_PHOTO_MAX_BYTES,
  TEAM_PHOTO_MAX_INPUT_BYTES,
  TEAM_PHOTO_MAX_INPUT_LABEL,
  TEAM_PHOTO_MAX_PX,
  TEAM_PHOTO_MIN_PX,
  TEAM_PHOTO_SIZE_PX,
} from "@/lib/storage/team-photo";
import AvatarCropper from "@/features/profile/avatar-cropper";
import {
  exportAvatar,
  openAvatarFile,
  type Framing,
  type SquareRules,
} from "@/features/profile/compress-avatar";
import { useToast } from "@/shared/components/ui/toaster";
import { clientEnv } from "@/lib/env/client";

const RULES: SquareRules = {
  size: TEAM_PHOTO_SIZE_PX,
  maxBytes: TEAM_PHOTO_MAX_BYTES,
  filename: "equipo.webp",
  input: {
    maxBytes: TEAM_PHOTO_MAX_INPUT_BYTES,
    label: TEAM_PHOTO_MAX_INPUT_LABEL,
    minSide: TEAM_PHOTO_MIN_PX,
    maxSide: TEAM_PHOTO_MAX_PX,
  },
};

const BTN =
  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors";

/**
 * Foto cuadrada de la persona en "Nuestro equipo". Se elige el archivo (PNG, JPG, JPEG, WEBP o AVIF), se ajusta
 * el encuadre en un cuadrado y se envia con el formulario ya reducida a WebP. Valida resolucion minima y maxima.
 */
export default function TeamPhotoEditor({
  firstName,
  lastName,
  currentKey,
}: {
  firstName?: string;
  lastName?: string;
  /** Foto ya guardada, si existe. */
  currentKey?: string | null;
}) {
  const { notify } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const formFile = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [draft, setDraft] = useState<ImageBitmap | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const saved =
    currentKey && !removed ? `${clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL}/${currentKey}` : null;
  const shown = preview ?? saved;

  function fail(message: string) {
    setError(message);
    notify({ tone: "error", message, key: "team-photo-error" });
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      setDraft(await openAvatarFile(file, RULES.input));
    } catch (err) {
      fail(err instanceof Error ? err.message : "No se pudo procesar la imagen.");
    }
  }

  function closeCropper() {
    draft?.close();
    setDraft(null);
  }

  async function onConfirm(framing: Framing) {
    if (!draft) return;
    try {
      const prepared = await exportAvatar(draft, framing, RULES);
      const transfer = new DataTransfer();
      transfer.items.add(prepared);
      if (formFile.current) formFile.current.files = transfer.files;
      setPreview(URL.createObjectURL(prepared));
      setRemoved(false);
    } catch (err) {
      fail(err instanceof Error ? err.message : "No se pudo procesar la imagen.");
    }
    closeCropper();
  }

  function onRemove() {
    if (formFile.current) formFile.current.value = "";
    setPreview(null);
    setRemoved(true);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
      <div className="border-line bg-accent-soft grid size-40 shrink-0 place-items-center overflow-hidden rounded-2xl border">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shown}
            alt="Vista previa de la foto del equipo"
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true" className="text-brand-blue text-4xl font-semibold">
            {initialsOf(firstName ?? "", lastName) || "?"}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={`${BTN} border-line text-ink hover:bg-surface-2 bg-white`}
          >
            <LuCamera aria-hidden="true" className="size-4" />
            {shown ? "Cambiar imagen" : "Subir imagen"}
          </button>
          {shown ? (
            <button
              type="button"
              onClick={onRemove}
              className={`${BTN} border-line text-danger hover:bg-danger-soft bg-white`}
            >
              <LuTrash2 aria-hidden="true" className="size-4" />
              Quitar imagen
            </button>
          ) : null}
        </div>
        <p className="text-muted max-w-sm text-sm">{TEAM_PHOTO_HINT}</p>
        {error ? (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        ) : null}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept={AVATAR_ACCEPT}
        onChange={onPick}
        aria-label="Elegir imagen del integrante"
        className="sr-only"
        tabIndex={-1}
      />
      <input ref={formFile} type="file" name="photo" className="hidden" tabIndex={-1} />
      <input type="hidden" name="removePhoto" value={removed ? "1" : ""} />
      <AvatarCropper
        bitmap={draft}
        onCancel={closeCropper}
        onConfirm={onConfirm}
        size={TEAM_PHOTO_SIZE_PX}
        shape="square"
        title="Ajusta la imagen"
      />
    </div>
  );
}
