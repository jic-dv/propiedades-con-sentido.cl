"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LuCamera, LuTrash2 } from "react-icons/lu";
import { AVATAR_ACCEPT, AVATAR_HINT, initialsOf } from "@/lib/storage/avatar";
import Avatar from "@/shared/components/ui/avatar";
import { useToast } from "@/shared/components/ui/toaster";
import { removeAvatarAction, setAvatarAction } from "./actions";
import AvatarCropper from "./avatar-cropper";
import { exportAvatar, openAvatarFile, type Framing } from "./compress-avatar";

const BTN =
  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-60";

/**
 * Foto de perfil: muestra la imagen o, si no hay, las iniciales. Elegir un archivo lo reduce en el navegador
 * (cuadrado WebP de pocos KB) y, segun `mode`, lo guarda al instante en la cuenta propia ("instant") o lo deja
 * dentro del formulario para enviarlo junto con el resto de los datos ("form").
 */
export default function AvatarEditor({
  mode,
  firstName,
  lastName,
  avatarKey,
  inputName = "avatar",
}: {
  mode: "instant" | "form";
  firstName: string;
  lastName?: string | null;
  avatarKey?: string | null;
  inputName?: string;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const formFile = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  // React reinicia el formulario tras enviarlo: la vista previa se limpia junto con el archivo.
  useEffect(() => {
    const form = formFile.current?.form;
    if (!form) return;
    const onReset = () => setPreview(null);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const showPhoto = mode === "form" ? preview !== null : Boolean(avatarKey);

  // Imagen elegida y pendiente de ajustar: no se guarda hasta confirmar en la vista de ajuste.
  const [draft, setDraft] = useState<ImageBitmap | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      setDraft(await openAvatarFile(file));
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo procesar la imagen.";
      setError(message);
      notify({ tone: "error", message, key: "avatar-error" });
    }
  }

  function closeCropper() {
    draft?.close();
    setDraft(null);
  }

  async function onConfirm(framing: Framing) {
    if (!draft) return;
    let prepared: File;
    try {
      prepared = await exportAvatar(draft, framing);
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo procesar la imagen.";
      setError(message);
      notify({ tone: "error", message, key: "avatar-error" });
      closeCropper();
      return;
    }
    closeCropper();
    if (mode === "form") {
      // La imagen reducida viaja en un campo de archivo del propio formulario.
      const transfer = new DataTransfer();
      transfer.items.add(prepared);
      if (formFile.current) formFile.current.files = transfer.files;
      setPreview(URL.createObjectURL(prepared));
      return;
    }
    start(async () => {
      const body = new FormData();
      body.set("avatar", prepared);
      const res = await setAvatarAction(body);
      if (!res.ok) setError(res.message);
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: "avatar-set" });
      router.refresh();
    });
  }

  function onRemove() {
    setError(null);
    if (mode === "form") {
      if (formFile.current) formFile.current.value = "";
      setPreview(null);
      return;
    }
    start(async () => {
      const res = await removeAvatarAction();
      notify({ tone: res.ok ? "success" : "error", message: res.message, key: "avatar-del" });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5" aria-busy={pending}>
      {mode === "form" && preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="size-24 shrink-0 rounded-full object-cover" />
      ) : mode === "form" ? (
        <span
          aria-hidden="true"
          className="bg-brand-blue grid size-24 shrink-0 place-items-center rounded-full text-3xl font-semibold text-white"
        >
          {initialsOf(firstName, lastName) || "?"}
        </span>
      ) : (
        <Avatar
          avatarKey={avatarKey}
          firstName={firstName}
          lastName={lastName}
          className="size-24 text-3xl"
        />
      )}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => fileInput.current?.click()}
            className={`${BTN} border-line text-ink hover:bg-surface-2 bg-white`}
          >
            <LuCamera aria-hidden="true" className="size-4" />
            {showPhoto ? "Cambiar foto" : "Subir foto"}
          </button>
          {showPhoto ? (
            <button
              type="button"
              disabled={pending}
              onClick={onRemove}
              className={`${BTN} border-line text-danger hover:bg-danger-soft bg-white`}
            >
              <LuTrash2 aria-hidden="true" className="size-4" />
              Quitar foto
            </button>
          ) : null}
        </div>
        <p className="text-muted text-xs">{AVATAR_HINT}</p>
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
        aria-label="Elegir foto de perfil"
        className="sr-only"
        tabIndex={-1}
      />
      <AvatarCropper bitmap={draft} onCancel={closeCropper} onConfirm={onConfirm} />
      {mode === "form" ? (
        <input ref={formFile} type="file" name={inputName} className="hidden" tabIndex={-1} />
      ) : null}
    </div>
  );
}
