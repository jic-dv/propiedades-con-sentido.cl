// Reglas del Drive sin dependencias de servidor: las usan el navegador (validacion previa) y el servidor.

export const DRIVE_SECTIONS = ["links", "archivos"] as const;
export type DriveSection = (typeof DRIVE_SECTIONS)[number];
export const SECTION_LABEL: Record<DriveSection, string> = {
  links: "Links de interés",
  archivos: "Archivos de utilidad",
};

/** Limite duro por archivo: el Drive es para documentos livianos, no para videos ni respaldos. */
export const MAX_FILE_BYTES = 15 * 1024 * 1024;
/** Desde este tamano el navegador avisa que la carga o la descarga sigue en segundo plano. */
export const BIG_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_UPLOAD = 10;
export const MAX_FOLDERS_PER_SECTION = 100;
export const MAX_FILES_PER_SECTION = 1000;

export type FileKind = "pdf" | "word" | "excel" | "powerpoint" | "texto" | "imagen";

export const FILE_TYPES: Record<string, { mime: string; kind: FileKind }> = {
  pdf: { mime: "application/pdf", kind: "pdf" },
  doc: { mime: "application/msword", kind: "word" },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    kind: "word",
  },
  odt: { mime: "application/vnd.oasis.opendocument.text", kind: "word" },
  rtf: { mime: "application/rtf", kind: "word" },
  xls: { mime: "application/vnd.ms-excel", kind: "excel" },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    kind: "excel",
  },
  ods: { mime: "application/vnd.oasis.opendocument.spreadsheet", kind: "excel" },
  csv: { mime: "text/csv", kind: "excel" },
  ppt: { mime: "application/vnd.ms-powerpoint", kind: "powerpoint" },
  pptx: {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    kind: "powerpoint",
  },
  odp: { mime: "application/vnd.oasis.opendocument.presentation", kind: "powerpoint" },
  txt: { mime: "text/plain", kind: "texto" },
  png: { mime: "image/png", kind: "imagen" },
  jpg: { mime: "image/jpeg", kind: "imagen" },
  jpeg: { mime: "image/jpeg", kind: "imagen" },
  webp: { mime: "image/webp", kind: "imagen" },
};

export const ACCEPT_ATTR = Object.keys(FILE_TYPES)
  .map((e) => `.${e}`)
  .join(",");
export const ALLOWED_LABEL = "PDF, Word, Excel, PowerPoint, TXT, CSV e imágenes";

export const FOLDER_COLORS = [
  "gris",
  "azul",
  "verde",
  "fucsia",
  "naranja",
  "amarillo",
  "morado",
  "rojo",
] as const;
export type FolderColor = (typeof FOLDER_COLORS)[number];
export const FOLDER_COLOR_LABEL: Record<FolderColor, string> = {
  gris: "Gris",
  azul: "Azul",
  verde: "Verde",
  fucsia: "Fucsia",
  naranja: "Naranja",
  amarillo: "Amarillo",
  morado: "Morado",
  rojo: "Rojo",
};
export const FOLDER_COLOR_HEX: Record<FolderColor, string> = {
  gris: "#6b7280",
  azul: "#008ce9",
  verde: "#16a34a",
  fucsia: "#d6249f",
  naranja: "#f97316",
  amarillo: "#eab308",
  morado: "#7c3aed",
  rojo: "#dc2626",
};

export const DEFAULT_FOLDER_NAME = "Carpeta nueva";

export function fileExt(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

/** Nombre sin extension, sin caracteres de ruta ni de control, con largo acotado. */
export function cleanBaseName(value: string, max = 100): string {
  return value
    .replace(/[\u0000-\u001f\\/:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

export function splitFileName(name: string): { base: string; ext: string } {
  const ext = fileExt(name);
  const base = ext ? name.slice(0, name.length - ext.length - 1) : name;
  return { base: cleanBaseName(base), ext };
}

export type FileCheck = { ok: true; ext: string } | { ok: false; message: string };

/** Valida nombre (extension permitida) y tamano. Mismo criterio en navegador y servidor. */
export function checkFile(name: string, size: number): FileCheck {
  const ext = fileExt(name);
  if (!FILE_TYPES[ext]) {
    return { ok: false, message: `«${name}»: formato no permitido. Se admiten ${ALLOWED_LABEL}.` };
  }
  if (!splitFileName(name).base) return { ok: false, message: `«${name}»: nombre no válido.` };
  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, message: `«${name}»: el archivo está vacío.` };
  }
  if (size > MAX_FILE_BYTES) {
    return {
      ok: false,
      message: `«${name}» pesa ${formatSize(size)}. El máximo es ${formatSize(MAX_FILE_BYTES)}.`,
    };
  }
  return { ok: true, ext };
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const starts = (bytes: Uint8Array, sig: number[], at = 0) =>
  sig.every((b, i) => bytes[at + i] === b);

/** El contenido real debe corresponder a la extension: un .exe renombrado a .pdf no pasa. */
export function hasValidSignature(ext: string, bytes: Uint8Array): boolean {
  switch (ext) {
    case "pdf":
      return starts(bytes, [0x25, 0x50, 0x44, 0x46]);
    case "docx":
    case "xlsx":
    case "pptx":
    case "odt":
    case "ods":
    case "odp":
      return starts(bytes, [0x50, 0x4b, 0x03, 0x04]);
    case "doc":
    case "xls":
    case "ppt":
      return starts(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case "png":
      return starts(bytes, [0x89, 0x50, 0x4e, 0x47]);
    case "jpg":
    case "jpeg":
      return starts(bytes, [0xff, 0xd8, 0xff]);
    case "webp":
      return starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    case "rtf":
      return starts(bytes, [0x7b, 0x5c, 0x72, 0x74, 0x66]);
    case "txt":
    case "csv":
      // Texto: sin bytes nulos (los binarios disfrazados de texto los traen).
      return bytes.length > 0 && !bytes.includes(0);
    default:
      return false;
  }
}

export const STORAGE_KEY_PATTERN =
  /^drive\/(links|archivos)\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]{1,5}$/;

export function driveKey(section: DriveSection, id: string, ext: string): string {
  return `drive/${section}/${id}.${ext}`;
}

export const MAX_URL_LENGTH = 2000;

export type UrlCheck = { ok: true; url: string } | { ok: false; message: string };

/**
 * Valida la direccion de un link: solo http o https. Si la persona la escribe sin el esquema ("empresa.cl/info")
 * se completa con https://. Rechaza javascript:, data: y cualquier otro esquema, porque todo el equipo abre estos links.
 */
export function normalizeUrl(raw: string): UrlCheck {
  const text = raw.trim();
  if (!text) return { ok: false, message: "Escribe la dirección del link." };
  if (/\s/.test(text)) return { ok: false, message: "La dirección no puede tener espacios." };
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/]*:\d+(\/|$)/.test(text);
  const full = hasScheme ? text : `https://${text}`;
  if (full.length > MAX_URL_LENGTH)
    return { ok: false, message: "La dirección es demasiado larga." };
  let parsed: URL;
  try {
    parsed = new URL(full);
  } catch {
    return { ok: false, message: "La dirección no es válida." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, message: "Solo se admiten direcciones http o https." };
  }
  if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
    return { ok: false, message: "La dirección no es válida." };
  }
  return { ok: true, url: parsed.href };
}

/** "https://www.sii.cl/ruta" -> "sii.cl": para mostrar de donde es el link. */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
