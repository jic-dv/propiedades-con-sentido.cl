"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  LuChevronRight,
  LuDownload,
  LuExternalLink,
  LuFolderInput,
  LuFolderOpen,
  LuFolderPlus,
  LuLayoutGrid,
  LuLink,
  LuLoader,
  LuPalette,
  LuPencil,
  LuRefreshCw,
  LuSearch,
  LuTable,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";
import Button from "@/shared/components/ui/button";
import { inputClass } from "@/shared/components/ui/input-class";
import { useToast } from "@/shared/components/ui/toaster";
import {
  confirmReplaceAction,
  confirmUploadAction,
  createFolderAction,
  createLinkAction,
  deleteFileAction,
  deleteFolderAction,
  getDownloadUrlAction,
  moveFileAction,
  moveFolderAction,
  renameFileAction,
  renameFolderAction,
  requestReplaceAction,
  requestUploadAction,
  setFolderColorAction,
  updateLinkAction,
  type Result,
  type UploadTicket,
} from "./actions";
import {
  ACCEPT_ATTR,
  ALLOWED_LABEL,
  BIG_FILE_BYTES,
  DEFAULT_FOLDER_NAME,
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_BYTES,
  SECTION_LABEL,
  checkFile,
  formatSize,
  linkHost,
  type DriveSection,
} from "./constants";
import {
  ColorDialog,
  ConfirmDialog,
  FileIcon,
  FolderIcon,
  LinkDialog,
  LinkIcon,
  MoveDialog,
  NameDialog,
  RowMenu,
  fileKindLabel,
  type MenuEntry,
} from "./drive-parts";
import {
  buildRows,
  pathTo,
  subtreeIds,
  type DriveFile,
  type DriveFolder,
  type DrivePerms,
  type DriveRow,
} from "./model";

type Dialog =
  | { type: "newFolder" }
  | { type: "newLink" }
  | { type: "editLink"; file: DriveFile }
  | { type: "renameFolder"; folder: DriveFolder }
  | { type: "color"; folder: DriveFolder }
  | { type: "deleteFolder"; folder: DriveFolder }
  | { type: "renameFile"; file: DriveFile }
  | { type: "deleteFile"; file: DriveFile }
  | { type: "move"; item: DragItem };

type DragItem = { kind: "file"; file: DriveFile } | { kind: "folder"; folder: DriveFolder };

type Upload = { id: number; name: string; progress: number; state: "subiendo" | "listo" | "error" };
type View = "tabla" | "grilla";

const dateFmt = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Santiago",
});

function putFile(
  url: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
    xhr.onerror = () => resolve(false);
    xhr.send(file);
  });
}

/** Explorador tipo Drive de un espacio: tabla o grilla, busqueda en cascada, arrastrar para mover y menu de acciones. */
export default function DriveBrowser({
  section,
  folders,
  files,
  perms,
  initialView,
}: {
  section: DriveSection;
  folders: DriveFolder[];
  files: DriveFile[];
  perms: DrivePerms;
  initialView: View;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, startTransition] = useTransition();
  // Tras una accion, la lista se vuelve a pedir al servidor: se mantiene el indicador hasta que lleguen los datos.
  const [syncing, setSyncing] = useState(false);
  const busy = pending || syncing;
  const [view, setView] = useState<View>(initialView);
  const [query, setQuery] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [drag, setDrag] = useState<DragItem | null>(null);
  const dragId = drag ? (drag.kind === "file" ? drag.file.id : drag.folder.id) : null;
  const [overId, setOverId] = useState<string | null>(null);
  const [filesOver, setFilesOver] = useState(false);
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<DriveFile | null>(null);
  const uploadId = useRef(0);
  // "Links de interes" guarda direcciones; solo "Archivos de utilidad" recibe archivos subidos.
  const linksSection = section === "links";
  const canUpload = perms.create && !linksSection;

  // Si la carpeta abierta ya no existe (la eliminaron), se vuelve al inicio.
  const current = folders.find((f) => f.id === folderId) ?? null;
  const activeFolderId = current?.id ?? null;
  const rows = useMemo(
    () => buildRows({ folders, files, query, currentFolderId: activeFolderId }),
    [folders, files, query, activeFolderId],
  );
  const path = useMemo(() => pathTo(folders, activeFolderId), [folders, activeFolderId]);
  const searching = query.trim().length > 0;

  const close = () => setDialog(null);

  // Cuando llegan los datos nuevos del servidor, se quita el aviso de "Actualizando..." (sin efecto extra).
  const [seen, setSeen] = useState({ folders, files });
  if (seen.folders !== folders || seen.files !== files) {
    setSeen({ folders, files });
    setSyncing(false);
  }
  useEffect(() => {
    if (!syncing) return;
    const t = setTimeout(() => setSyncing(false), 10_000);
    return () => clearTimeout(t);
  }, [syncing]);
  const refresh = () => {
    setSyncing(true);
    router.refresh();
  };

  function run(fn: () => Promise<Result>, success?: string, then?: () => void) {
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) {
        notify({ tone: "error", message: r.message });
        return;
      }
      if (success) notify({ tone: "success", message: success });
      close();
      then?.();
      refresh();
    });
  }

  // ---------------------------------------------------------------- subida
  async function uploadFiles(list: File[], replacing?: DriveFile) {
    if (list.length === 0) return;
    if (list.length > MAX_FILES_PER_UPLOAD) {
      notify({
        tone: "error",
        message: `Puedes subir hasta ${MAX_FILES_PER_UPLOAD} archivos a la vez.`,
      });
      return;
    }
    const errors = list
      .map((f) => checkFile(f.name, f.size))
      .flatMap((c) => (c.ok ? [] : [c.message]));
    if (errors.length > 0) {
      notify({
        tone: "error",
        title: "Archivos no admitidos",
        items: errors,
        key: `drive-upload-invalid:${errors.join("|")}`,
      });
      return;
    }
    const big = list.filter((f) => f.size > BIG_FILE_BYTES);
    if (big.length > 0) {
      notify({
        tone: "warning",
        title: "Cargando en segundo plano",
        message: `${big.length === 1 ? `«${big[0]!.name}» pesa` : `${big.length} archivos pesan`} más de ${formatSize(BIG_FILE_BYTES)}. Puedes seguir usando el panel mientras termina.`,
        key: "drive-upload-big",
      });
    }
    const ids = list.map(() => ++uploadId.current);
    setUploads((u) => [
      ...u,
      ...list.map((f, i) => ({
        id: ids[i]!,
        name: f.name,
        progress: 0,
        state: "subiendo" as const,
      })),
    ]);
    const patch = (id: number, p: Partial<Upload>) =>
      setUploads((u) => u.map((x) => (x.id === id ? { ...x, ...p } : x)));
    const finish = (idList: number[], state: "listo" | "error") => {
      idList.forEach((id) => patch(id, { state, progress: state === "listo" ? 100 : 0 }));
      setTimeout(() => setUploads((u) => u.filter((x) => !idList.includes(x.id))), 5000);
    };

    let tickets: UploadTicket[];
    if (replacing) {
      const r = await requestReplaceAction({
        id: replacing.id,
        name: list[0]!.name,
        size: list[0]!.size,
      });
      if (!r.ok) {
        notify({ tone: "error", message: r.message });
        finish(ids, "error");
        return;
      }
      tickets = [r.ticket];
    } else {
      const r = await requestUploadAction({
        section,
        folderId: activeFolderId,
        files: list.map((f) => ({ name: f.name, size: f.size })),
      });
      if (!r.ok) {
        notify({ tone: "error", message: r.message });
        finish(ids, "error");
        return;
      }
      tickets = r.tickets;
    }

    const sent: UploadTicket[] = [];
    const sentIds: number[] = [];
    await Promise.all(
      tickets.map(async (t, i) => {
        const ok = await putFile(t.url, list[i]!, t.contentType, (p) =>
          patch(ids[i]!, { progress: p }),
        );
        if (ok) {
          sent.push(t);
          sentIds.push(ids[i]!);
        } else {
          finish([ids[i]!], "error");
          notify({ tone: "error", message: `No se pudo subir «${t.name}».`, key: `up-${t.key}` });
        }
      }),
    );
    if (sent.length === 0) return;

    if (replacing) {
      const r = await confirmReplaceAction({
        id: replacing.id,
        key: sent[0]!.key,
        name: sent[0]!.name,
      });
      if (r.ok) {
        notify({ tone: "success", message: `«${replacing.name}» se actualizó.` });
        finish(sentIds, "listo");
      } else {
        notify({ tone: "error", message: r.message });
        finish(sentIds, "error");
      }
    } else {
      const r = await confirmUploadAction({
        section,
        folderId: activeFolderId,
        items: sent.map((t) => ({ key: t.key, name: t.name })),
      });
      if (!r.ok) {
        notify({ tone: "error", message: r.message });
        finish(sentIds, "error");
      } else {
        if (r.saved > 0) {
          notify({
            tone: "success",
            message: r.saved === 1 ? "Archivo subido." : `${r.saved} archivos subidos.`,
          });
        }
        if (r.rejected.length > 0) {
          notify({
            tone: "error",
            title: "Se rechazaron por su contenido",
            items: r.rejected,
            key: `drive-rejected:${r.rejected.join("|")}`,
          });
        }
        finish(sentIds, "listo");
      }
    }
    refresh();
  }

  async function download(file: DriveFile) {
    if (file.url) {
      window.open(file.url, "_blank", "noopener,noreferrer");
      return;
    }
    const size = file.size_bytes ?? 0;
    if (size > BIG_FILE_BYTES) {
      notify({
        tone: "warning",
        title: "Descargando en segundo plano",
        message: `«${file.name}» pesa ${formatSize(size)}. Se guardará en tus descargas al terminar.`,
        key: `dl-${file.id}`,
      });
    }
    const r = await getDownloadUrlAction({ id: file.id });
    if (!r.ok) {
      notify({ tone: "error", message: r.message });
      return;
    }
    const a = document.createElement("a");
    a.href = r.url;
    a.download = `${file.name}.${file.ext}`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const moveItem = (item: DragItem, target: string | null) => {
    if (item.kind === "file") {
      if (item.file.folder_id === target) return;
      run(() => moveFileAction({ id: item.file.id, folderId: target }), "Archivo movido.");
      return;
    }
    const { folder } = item;
    if (folder.parent_id === target) return;
    if (target && subtreeIds(folders, folder.id).has(target)) {
      notify({ tone: "error", message: "No puedes mover una carpeta dentro de sí misma." });
      return;
    }
    run(() => moveFolderAction({ id: folder.id, parentId: target }), "Carpeta movida.");
  };

  // ---------------------------------------------------------------- menus
  const folderEntries = (folder: DriveFolder): MenuEntry[] => [
    { label: "Abrir", icon: LuFolderOpen, onSelect: () => setFolderId(folder.id) },
    ...(perms.edit
      ? [
          {
            label: "Cambiar nombre",
            icon: LuPencil,
            onSelect: () => setDialog({ type: "renameFolder", folder }),
          },
          {
            label: "Organizar el color",
            icon: LuPalette,
            onSelect: () => setDialog({ type: "color", folder }),
          },
          {
            label: "Mover a...",
            icon: LuFolderInput,
            onSelect: () => setDialog({ type: "move", item: { kind: "folder", folder } }),
          },
        ]
      : []),
    ...(perms.remove
      ? [
          {
            label: "Eliminar",
            icon: LuTrash2,
            tone: "danger" as const,
            onSelect: () => setDialog({ type: "deleteFolder", folder }),
          },
        ]
      : []),
  ];
  const fileEntries = (file: DriveFile): MenuEntry[] => [
    file.url
      ? { label: "Abrir link", icon: LuExternalLink, onSelect: () => void download(file) }
      : { label: "Descargar", icon: LuDownload, onSelect: () => void download(file) },
    ...(perms.edit
      ? [
          file.url
            ? {
                label: "Editar link",
                icon: LuPencil,
                onSelect: () => setDialog({ type: "editLink", file }),
              }
            : {
                label: "Cambiar nombre",
                icon: LuPencil,
                onSelect: () => setDialog({ type: "renameFile", file }),
              },
          ...(file.url
            ? []
            : [
                {
                  label: "Actualizar",
                  icon: LuRefreshCw,
                  onSelect: () => {
                    replaceTarget.current = file;
                    replaceInput.current?.click();
                  },
                },
              ]),
          {
            label: "Mover a...",
            icon: LuFolderInput,
            onSelect: () => setDialog({ type: "move", item: { kind: "file", file } }),
          },
        ]
      : []),
    ...(perms.remove
      ? [
          {
            label: "Eliminar",
            icon: LuTrash2,
            tone: "danger" as const,
            onSelect: () => setDialog({ type: "deleteFile", file }),
          },
        ]
      : []),
  ];

  // ---------------------------------------------------------------- arrastre
  const canDrop = (target: string | null) => {
    if (!drag) return false;
    if (drag.kind === "file") return drag.file.folder_id !== target;
    return (
      drag.folder.parent_id !== target &&
      !(target && subtreeIds(folders, drag.folder.id).has(target))
    );
  };
  const dropProps = (target: string | null) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!canDrop(target)) return;
      e.preventDefault();
      setOverId(target ?? "root");
    },
    onDragLeave: () => setOverId((o) => (o === (target ?? "root") ? null : o)),
    onDrop: (e: React.DragEvent) => {
      if (!drag || !canDrop(target)) return;
      e.preventDefault();
      e.stopPropagation();
      const item = drag;
      setDrag(null);
      setOverId(null);
      moveItem(item, target);
    },
  });
  const dragProps = (item: DragItem) =>
    perms.edit
      ? {
          draggable: true,
          onDragStart: (e: React.DragEvent) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData(
              "text/plain",
              item.kind === "file" ? item.file.id : item.folder.id,
            );
            setDrag(item);
          },
          onDragEnd: () => {
            setDrag(null);
            setOverId(null);
          },
        }
      : {};
  const rowProps = (row: DriveRow) =>
    row.kind === "folder"
      ? { ...dragProps({ kind: "folder", folder: row.folder }), ...dropProps(row.folder.id) }
      : dragProps({ kind: "file", file: row.file });

  const rowLabel = (row: DriveRow) => (row.kind === "folder" ? row.folder.name : row.file.name);
  const nameButton = (row: DriveRow) =>
    row.kind === "folder" ? (
      <button
        type="button"
        onClick={() => {
          setFolderId(row.folder.id);
          setQuery("");
        }}
        className="hover:text-brand-blue-text flex min-w-0 items-center gap-3 text-left font-medium"
      >
        <FolderIcon color={row.folder.color} className="size-6" />
        <span className="truncate">{row.folder.name}</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => void download(row.file)}
        title={row.file.url ? `Abrir ${row.file.url}` : "Descargar"}
        className="hover:text-brand-blue-text flex min-w-0 items-center gap-3 text-left font-medium"
      >
        {row.file.url ? (
          <LinkIcon className="size-6" />
        ) : (
          <FileIcon ext={row.file.ext ?? ""} className="size-6" />
        )}
        <span className="truncate">
          {row.file.name}
          {row.file.ext ? <span className="text-muted font-normal">.{row.file.ext}</span> : null}
        </span>
      </button>
    );

  const menuFor = (row: DriveRow) => (
    <RowMenu
      label={`Acciones de ${rowLabel(row)}`}
      entries={row.kind === "folder" ? folderEntries(row.folder) : fileEntries(row.file)}
    />
  );

  const empty = rows.length === 0;
  const sectionLabel = SECTION_LABEL[section];

  return (
    <div
      className={`relative flex flex-col gap-4 rounded-2xl transition-shadow ${filesOver ? "ring-brand-blue ring-2 ring-offset-4" : ""}`}
      onDragOver={(e) => {
        if (canUpload && !dragId && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setFilesOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFilesOver(false);
      }}
      onDrop={(e) => {
        setFilesOver(false);
        if (canUpload && !dragId && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          void uploadFiles([...e.dataTransfer.files]);
        }
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-60 flex-1 flex-col gap-1.5">
          <label htmlFor={`drive-q-${section}`} className="text-sm font-medium">
            Buscar carpetas y archivos
          </label>
          <div className="relative">
            <LuSearch
              aria-hidden="true"
              className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
            />
            <input
              id={`drive-q-${section}`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={80}
              placeholder={current ? `Buscar en ${current.name}` : "Ej: contrato, plantilla..."}
              className={`${inputClass} w-full pl-10`}
            />
          </div>
        </div>
        <div
          role="group"
          aria-label="Tipo de vista"
          className="border-line inline-flex rounded-lg border bg-white p-0.5"
        >
          {(
            [
              ["tabla", "Tabla", LuTable],
              ["grilla", "Grilla", LuLayoutGrid],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                const url = new URL(window.location.href);
                url.searchParams.set("vista", v);
                window.history.replaceState(null, "", url);
              }}
              className={`flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium ${
                view === v ? "bg-brand-blue text-white" : "text-ink hover:bg-surface-2"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          ))}
        </div>
        {perms.create ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setDialog({ type: "newFolder" })}>
              <LuFolderPlus aria-hidden="true" className="size-4" />
              Nueva carpeta
            </Button>
            {linksSection ? (
              <Button onClick={() => setDialog({ type: "newLink" })}>
                <LuLink aria-hidden="true" className="size-4" />
                Crear link
              </Button>
            ) : (
              <Button onClick={() => uploadInput.current?.click()}>
                <LuUpload aria-hidden="true" className="size-4" />
                Subir archivo
              </Button>
            )}
          </div>
        ) : null}
        <input
          ref={uploadInput}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          aria-label="Seleccionar archivos"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const list = [...(e.target.files ?? [])];
            e.target.value = "";
            void uploadFiles(list);
          }}
        />
        <input
          ref={replaceInput}
          type="file"
          accept={ACCEPT_ATTR}
          aria-label="Seleccionar la nueva versión"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const list = [...(e.target.files ?? [])];
            e.target.value = "";
            const target = replaceTarget.current;
            if (target) void uploadFiles(list, target);
          }}
        />
      </div>

      <nav aria-label="Ubicación" className="flex flex-wrap items-center gap-1 text-sm">
        <button
          type="button"
          onClick={() => {
            setFolderId(null);
            setQuery("");
          }}
          {...dropProps(null)}
          className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
            overId === "root"
              ? "bg-brand-blue text-white"
              : current
                ? "hover:bg-surface-2"
                : "text-ink"
          }`}
          aria-current={current ? undefined : "location"}
        >
          {sectionLabel}
        </button>
        {path.map((f, i) => {
          const last = i === path.length - 1;
          return (
            <span key={f.id} className="inline-flex items-center gap-1">
              <LuChevronRight aria-hidden="true" className="text-muted size-4" />
              <button
                type="button"
                onClick={() => {
                  setFolderId(f.id);
                  setQuery("");
                }}
                {...dropProps(f.id)}
                aria-current={last ? "location" : undefined}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-medium transition-colors ${
                  overId === f.id
                    ? "bg-brand-blue text-white"
                    : last
                      ? "text-ink"
                      : "hover:bg-surface-2"
                }`}
              >
                <FolderIcon color={f.color} />
                {f.name}
              </button>
            </span>
          );
        })}
        <span className="text-muted ml-auto text-xs">
          Máx. {formatSize(MAX_FILE_BYTES)} por archivo · {ALLOWED_LABEL}
        </span>
      </nav>

      {uploads.length > 0 ? (
        <ul
          aria-label="Cargas en curso"
          className="border-line bg-surface-2 flex flex-col gap-2 rounded-2xl border p-3"
        >
          {uploads.map((u) => (
            <li key={u.id} className="flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{u.name}</span>
              <span className="text-muted w-24 text-right text-xs">
                {u.state === "subiendo"
                  ? `Subiendo ${u.progress}%`
                  : u.state === "listo"
                    ? "Listo"
                    : "Error"}
              </span>
              <span className="bg-line h-1.5 w-28 overflow-hidden rounded-full">
                <span
                  className={`block h-full rounded-full transition-[width] ${u.state === "error" ? "bg-danger" : "bg-brand-blue"}`}
                  style={{ width: `${u.state === "error" ? 100 : u.progress}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative" aria-busy={busy}>
        {busy ? (
          <div
            role="status"
            className="absolute inset-0 z-10 grid place-items-start justify-items-center rounded-2xl bg-white/70 pt-16 backdrop-blur-[1px]"
          >
            <span className="border-line shadow-soft text-ink inline-flex items-center gap-2.5 rounded-full border bg-white px-4 py-2 text-sm font-medium">
              <LuLoader aria-hidden="true" className="text-brand-blue size-4 animate-spin" />
              Actualizando...
            </span>
          </div>
        ) : null}
        {empty ? (
          <p className="border-line text-muted rounded-2xl border border-dashed p-10 text-center">
            {searching
              ? "Nada coincide con tu búsqueda."
              : current
                ? "Esta carpeta está vacía."
                : perms.create
                  ? linksSection
                    ? "Aún no hay links. Crea un link o una carpeta para organizarlos."
                    : "Aún no hay nada aquí. Crea una carpeta o sube un archivo; también puedes arrastrarlos a esta zona."
                  : "Aún no hay nada aquí."}
          </p>
        ) : view === "tabla" ? (
          <div className="border-line shadow-card overflow-x-auto rounded-2xl border bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{sectionLabel}</caption>
              <thead className="bg-accent text-white">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Nombre
                  </th>
                  <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">
                    Propietario
                  </th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">
                    Fecha de modificación
                  </th>
                  <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">
                    {linksSection ? "Sitio" : "Tamaño"}
                  </th>
                  <th scope="col" className="w-14 px-2 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const key = row.kind === "folder" ? `d-${row.folder.id}` : `f-${row.file.id}`;
                  const entity = row.kind === "folder" ? row.folder : row.file;
                  return (
                    <tr
                      key={key}
                      {...rowProps(row)}
                      className={`border-line border-t transition-colors ${
                        row.kind === "folder" && overId === row.folder.id
                          ? "bg-brand-blue/10"
                          : "hover:bg-accent-soft/60"
                      } ${dragId && dragId === (row.kind === "file" ? row.file.id : row.folder.id) ? "opacity-50" : ""}`}
                    >
                      <td
                        className="px-4 py-2.5"
                        style={{ paddingLeft: `${1 + row.depth * 1.75}rem` }}
                      >
                        {nameButton(row)}
                        {row.kind === "file" && row.folderName ? (
                          <span className="text-muted ml-9 block text-xs">en {row.folderName}</span>
                        ) : null}
                      </td>
                      <td className="text-muted hidden px-4 py-2.5 sm:table-cell">
                        {entity.owner_name}
                      </td>
                      <td className="text-muted hidden px-4 py-2.5 whitespace-nowrap md:table-cell">
                        {dateFmt.format(new Date(entity.updated_at))}
                      </td>
                      <td className="text-muted hidden px-4 py-2.5 whitespace-nowrap sm:table-cell">
                        {row.kind === "file"
                          ? row.file.url
                            ? linkHost(row.file.url)
                            : formatSize(row.file.size_bytes ?? 0)
                          : "—"}
                      </td>
                      <td className="px-2 py-1.5">{menuFor(row)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {rows.map((row) => {
              const key = row.kind === "folder" ? `d-${row.folder.id}` : `f-${row.file.id}`;
              const entity = row.kind === "folder" ? row.folder : row.file;
              return (
                <li
                  key={key}
                  {...rowProps(row)}
                  className={`border-line shadow-card flex flex-col gap-3 rounded-2xl border bg-white p-3 transition-colors ${
                    row.kind === "folder" && overId === row.folder.id
                      ? "border-brand-blue bg-brand-blue/10"
                      : ""
                  } ${dragId && dragId === (row.kind === "file" ? row.file.id : row.folder.id) ? "opacity-50" : ""}`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="bg-surface-2 grid size-14 place-items-center rounded-xl">
                      {row.kind === "folder" ? (
                        <FolderIcon color={row.folder.color} className="size-8" />
                      ) : row.file.url ? (
                        <LinkIcon className="size-8" />
                      ) : (
                        <FileIcon ext={row.file.ext ?? ""} className="size-8" />
                      )}
                    </span>
                    {menuFor(row)}
                  </div>
                  <div className="min-w-0 text-sm">
                    {nameButton(row)}
                    <p className="text-muted mt-1 truncate text-xs">
                      {row.kind === "file"
                        ? row.file.url
                          ? `Link · ${linkHost(row.file.url)}`
                          : `${fileKindLabel(row.file.ext ?? "")} · ${formatSize(row.file.size_bytes ?? 0)}`
                        : `${row.count} ${row.count === 1 ? "elemento" : "elementos"}`}
                      {" · "}
                      {dateFmt.format(new Date(entity.updated_at))}
                    </p>
                    <p className="text-muted truncate text-xs">
                      {entity.owner_name}
                      {row.kind === "file" && row.folderName ? ` · en ${row.folderName}` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <NameDialog
        open={dialog?.type === "newFolder"}
        onClose={close}
        title="Nueva carpeta"
        label="Nombre de la carpeta"
        initial={DEFAULT_FOLDER_NAME}
        submitLabel="Crear"
        pending={pending}
        onSubmit={(name) =>
          run(
            () => createFolderAction({ section, name, parentId: activeFolderId }),
            "Carpeta creada.",
          )
        }
      />
      <LinkDialog
        open={dialog?.type === "newLink"}
        onClose={close}
        title="Crear link"
        initialName=""
        initialUrl=""
        submitLabel="Crear"
        pending={pending}
        onSubmit={({ name, url }) =>
          run(() => createLinkAction({ name, url, folderId: activeFolderId }), "Link creado.")
        }
      />
      <LinkDialog
        open={dialog?.type === "editLink"}
        onClose={close}
        title="Editar link"
        initialName={dialog?.type === "editLink" ? dialog.file.name : ""}
        initialUrl={dialog?.type === "editLink" ? (dialog.file.url ?? "") : ""}
        submitLabel="Guardar"
        pending={pending}
        onSubmit={({ name, url }) =>
          dialog?.type === "editLink" &&
          run(() => updateLinkAction({ id: dialog.file.id, name, url }), "Link actualizado.")
        }
      />
      <NameDialog
        open={dialog?.type === "renameFolder"}
        onClose={close}
        title="Cambiar nombre"
        label="Nombre de la carpeta"
        initial={dialog?.type === "renameFolder" ? dialog.folder.name : ""}
        submitLabel="Guardar"
        pending={pending}
        onSubmit={(name) =>
          dialog?.type === "renameFolder" &&
          run(() => renameFolderAction({ id: dialog.folder.id, name }), "Nombre actualizado.")
        }
      />
      <NameDialog
        open={dialog?.type === "renameFile"}
        onClose={close}
        title="Cambiar nombre"
        label="Nombre del archivo"
        initial={dialog?.type === "renameFile" ? dialog.file.name : ""}
        suffix={dialog?.type === "renameFile" ? (dialog.file.ext ?? undefined) : undefined}
        submitLabel="Guardar"
        pending={pending}
        onSubmit={(name) =>
          dialog?.type === "renameFile" &&
          run(() => renameFileAction({ id: dialog.file.id, name }), "Nombre actualizado.")
        }
      />
      <ColorDialog
        folder={dialog?.type === "color" ? dialog.folder : null}
        onClose={close}
        pending={pending}
        onPick={(color) =>
          dialog?.type === "color" &&
          run(() => setFolderColorAction({ id: dialog.folder.id, color }), "Color actualizado.")
        }
      />
      <ConfirmDialog
        open={dialog?.type === "deleteFolder"}
        onClose={close}
        title="Eliminar carpeta"
        confirmLabel="Eliminar todo"
        pending={pending}
        onConfirm={() =>
          dialog?.type === "deleteFolder" &&
          run(
            () => deleteFolderAction({ id: dialog.folder.id }),
            "Carpeta eliminada.",
            () =>
              setFolderId((cur) =>
                cur &&
                dialog.type === "deleteFolder" &&
                subtreeIds(folders, dialog.folder.id).has(cur)
                  ? dialog.folder.parent_id
                  : cur,
              ),
          )
        }
      >
        {dialog?.type === "deleteFolder" ? (
          <p>
            Si eliminas la carpeta <strong>{dialog.folder.name}</strong>, se eliminarán también
            todos los archivos que contiene y se perderán para siempre. Esta acción no se puede
            deshacer.
          </p>
        ) : null}
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog?.type === "deleteFile"}
        onClose={close}
        title={
          dialog?.type === "deleteFile" && dialog.file.url ? "Eliminar link" : "Eliminar archivo"
        }
        confirmLabel="Eliminar"
        pending={pending}
        onConfirm={() =>
          dialog?.type === "deleteFile" &&
          run(
            () => deleteFileAction({ id: dialog.file.id }),
            dialog.file.url ? "Link eliminado." : "Archivo eliminado.",
          )
        }
      >
        {dialog?.type === "deleteFile" ? (
          <p>
            Se eliminará{" "}
            <strong>
              {dialog.file.name}
              {dialog.file.ext ? `.${dialog.file.ext}` : ""}
            </strong>{" "}
            y no se podrá recuperar.
          </p>
        ) : null}
      </ConfirmDialog>
      <MoveDialog
        open={dialog?.type === "move"}
        onClose={close}
        folders={folders}
        exclude={
          dialog?.type === "move" && dialog.item.kind === "folder"
            ? subtreeIds(folders, dialog.item.folder.id)
            : undefined
        }
        currentId={
          dialog?.type === "move"
            ? dialog.item.kind === "file"
              ? dialog.item.file.folder_id
              : dialog.item.folder.parent_id
            : null
        }
        pending={pending}
        onPick={(target) => dialog?.type === "move" && moveItem(dialog.item, target)}
      />
    </div>
  );
}
