"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  FaFileExcel,
  FaFileImage,
  FaFileLines,
  FaFilePdf,
  FaFilePowerpoint,
  FaFileWord,
  FaFolder,
} from "react-icons/fa6";
import { LuEllipsisVertical, LuLink } from "react-icons/lu";
import type { IconType } from "react-icons";
import Button from "@/shared/components/ui/button";
import { inputClass } from "@/shared/components/ui/input-class";
import Modal from "@/shared/components/ui/modal";
import {
  FILE_TYPES,
  FOLDER_COLORS,
  FOLDER_COLOR_HEX,
  FOLDER_COLOR_LABEL,
  normalizeUrl,
  type FileKind,
  type FolderColor,
} from "./constants";
import { flattenFolders, type DriveFolder } from "./model";

const KIND_ICON: Record<FileKind, { icon: IconType; color: string; label: string }> = {
  pdf: { icon: FaFilePdf, color: "#dc2626", label: "PDF" },
  word: { icon: FaFileWord, color: "#2563eb", label: "Word" },
  excel: { icon: FaFileExcel, color: "#16a34a", label: "Excel" },
  powerpoint: { icon: FaFilePowerpoint, color: "#ea580c", label: "PowerPoint" },
  texto: { icon: FaFileLines, color: "#6b7280", label: "Texto" },
  imagen: { icon: FaFileImage, color: "#7c3aed", label: "Imagen" },
};

/** Icono segun el formato del archivo (color representativo: rojo PDF, azul Word, verde Excel...). */
export function FileIcon({ ext, className = "size-5" }: { ext: string; className?: string }) {
  const kind = KIND_ICON[FILE_TYPES[ext]?.kind ?? "texto"];
  const Icon = kind.icon;
  return (
    <Icon aria-hidden="true" className={`${className} shrink-0`} style={{ color: kind.color }} />
  );
}

export function fileKindLabel(ext: string) {
  return KIND_ICON[FILE_TYPES[ext]?.kind ?? "texto"].label;
}

export function FolderIcon({
  color,
  className = "size-5",
}: {
  color: FolderColor;
  className?: string;
}) {
  return (
    <FaFolder
      aria-hidden="true"
      className={`${className} shrink-0`}
      style={{ color: FOLDER_COLOR_HEX[color] }}
    />
  );
}

export type MenuEntry = {
  label: string;
  icon: IconType;
  onSelect: () => void;
  tone?: "danger";
};

/** Menu de acciones de una fila o tarjeta: se posiciona con `fixed` para no quedar cortado por la tabla. */
export function RowMenu({ label, entries }: { label: string; entries: MenuEntry[] }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !button.current) return;
    const r = button.current.getBoundingClientRect();
    const width = 208;
    const height = entries.length * 44 + 8;
    const top = r.bottom + height > window.innerHeight ? Math.max(8, r.top - height) : r.bottom + 4;
    setPos({ top, left: Math.min(Math.max(8, r.right - width), window.innerWidth - width - 8) });
  }, [open, entries.length]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const away = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="text-muted hover:bg-surface-2 hover:text-ink grid size-10 place-items-center rounded-full transition-colors"
      >
        <LuEllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      {open
        ? createPortal(
            <div
              ref={menu}
              id={id}
              role="menu"
              aria-label={label}
              style={{ top: pos.top, left: pos.left }}
              className="border-line shadow-card fixed z-[60] w-52 rounded-2xl border bg-white p-1"
            >
              {entries.map((e) => (
                <button
                  key={e.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    e.onSelect();
                  }}
                  className={`hover:bg-surface-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors ${
                    e.tone === "danger" ? "text-danger" : "text-ink"
                  }`}
                >
                  <e.icon aria-hidden="true" className="size-4 shrink-0" />
                  {e.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-1 flex flex-wrap justify-end gap-2">{children}</div>;
}

/** Dialogo de un solo campo de nombre: crear carpeta y renombrar carpetas o archivos. */
export function NameDialog({
  open,
  onClose,
  title,
  label,
  initial,
  submitLabel,
  suffix,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  label: string;
  initial: string;
  submitLabel: string;
  /** Extension fija del archivo, solo informativa. */
  suffix?: string;
  pending: boolean;
  onSubmit: (name: string) => void;
}) {
  const id = useId();
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {open ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const value = String(new FormData(e.currentTarget).get("name") ?? "");
            onSubmit(value);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-medium">
              {label}
            </label>
            <div className="flex items-center gap-2">
              <input
                id={id}
                name="name"
                defaultValue={initial}
                maxLength={100}
                required
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                className={`${inputClass} flex-1`}
              />
              {suffix ? <span className="text-muted text-sm">.{suffix}</span> : null}
            </div>
          </div>
          <DialogActions>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : submitLabel}
            </Button>
          </DialogActions>
        </form>
      ) : null}
    </Modal>
  );
}

/** Icono de un link (azul de marca), igual de grande que el de archivo. */
export function LinkIcon({ className = "size-5" }: { className?: string }) {
  return <LuLink aria-hidden="true" className={`${className} text-brand-blue-text shrink-0`} />;
}

/** Crear o editar un link: titulo y direccion. La direccion se valida igual en el navegador y en el servidor. */
export function LinkDialog({
  open,
  onClose,
  title,
  initialName,
  initialUrl,
  submitLabel,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  initialName: string;
  initialUrl: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: (value: { name: string; url: string }) => void;
}) {
  const nameId = useId();
  const urlId = useId();
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {open ? (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name") ?? "");
            const check = normalizeUrl(String(data.get("url") ?? ""));
            if (!check.ok) {
              setError(check.message);
              return;
            }
            setError(null);
            onSubmit({ name, url: check.url });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={nameId} className="text-sm font-medium">
              Título
            </label>
            <input
              id={nameId}
              name="name"
              defaultValue={initialName}
              maxLength={100}
              required
              autoFocus
              placeholder="Ej: Portal de contribuciones SII"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={urlId} className="text-sm font-medium">
              Dirección (URL)
            </label>
            <input
              id={urlId}
              name="url"
              type="text"
              inputMode="url"
              defaultValue={initialUrl}
              maxLength={2000}
              required
              autoComplete="off"
              placeholder="https://www.ejemplo.cl"
              aria-invalid={error ? true : undefined}
              className={inputClass}
            />
            {error ? (
              <p role="alert" className="text-danger text-xs">
                {error}
              </p>
            ) : (
              <p className="text-muted text-xs">Solo direcciones http o https.</p>
            )}
          </div>
          <DialogActions>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : submitLabel}
            </Button>
          </DialogActions>
        </form>
      ) : null}
    </Modal>
  );
}

export function ColorDialog({
  folder,
  onClose,
  pending,
  onPick,
}: {
  folder: DriveFolder | null;
  onClose: () => void;
  pending: boolean;
  onPick: (color: FolderColor) => void;
}) {
  return (
    <Modal open={Boolean(folder)} onClose={onClose} title="Organizar el color">
      {folder ? (
        <div role="radiogroup" aria-label="Color de la carpeta" className="grid grid-cols-4 gap-3">
          {FOLDER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={folder.color === c}
              aria-label={FOLDER_COLOR_LABEL[c]}
              disabled={pending}
              onClick={() => onPick(c)}
              className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-medium transition-colors ${
                folder.color === c
                  ? "border-brand-blue bg-surface-2"
                  : "border-line hover:bg-surface-2"
              }`}
            >
              <FolderIcon color={c} className="size-7" />
              {FOLDER_COLOR_LABEL[c]}
            </button>
          ))}
        </div>
      ) : null}
    </Modal>
  );
}

export { default as ConfirmDialog } from "@/shared/components/ui/confirm-dialog";

/** Mover a otra carpeta sin arrastrar: alternativa accesible y para pantallas tactiles. */
export function MoveDialog({
  open,
  onClose,
  folders,
  exclude,
  currentId,
  pending,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  folders: DriveFolder[];
  /** Carpetas que no pueden ser destino (la que se mueve y sus descendientes). */
  exclude?: Set<string>;
  currentId: string | null;
  pending: boolean;
  onPick: (folderId: string | null) => void;
}) {
  const options: { id: string | null; name: string; depth: number; color?: FolderColor }[] = [
    { id: null, name: "Inicio (sin carpeta)", depth: 0 },
    ...flattenFolders(folders, exclude).map(({ folder, depth }) => ({
      id: folder.id,
      name: folder.name,
      color: folder.color,
      depth: depth + 1,
    })),
  ];
  return (
    <Modal open={open} onClose={onClose} title="Mover a">
      <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
        {options.map((o) => (
          <li key={o.id ?? "root"}>
            <button
              type="button"
              disabled={pending || o.id === currentId}
              onClick={() => onPick(o.id)}
              style={{ paddingLeft: `${0.75 + o.depth * 1.25}rem` }}
              className="hover:bg-surface-2 flex min-h-11 w-full items-center gap-3 rounded-xl pr-3 text-left text-sm font-medium transition-colors disabled:opacity-50"
            >
              {o.color ? (
                <FolderIcon color={o.color} />
              ) : (
                <FaFolder aria-hidden="true" className="size-5 text-slate-400" />
              )}
              {o.name}
              {o.id === currentId ? <span className="text-muted ml-auto text-xs">Aquí</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
