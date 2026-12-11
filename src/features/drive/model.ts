import type { DriveSection, FolderColor } from "./constants";

export type DriveFolder = {
  id: string;
  parent_id: string | null;
  name: string;
  color: FolderColor;
  owner_name: string;
  updated_at: string;
};

export type DriveFile = {
  id: string;
  folder_id: string | null;
  name: string;
  /** Archivo: su extension. Link: null (el link tiene `url` y no objeto almacenado). */
  ext: string | null;
  size_bytes: number | null;
  url: string | null;
  owner_name: string;
  updated_at: string;
};

export type DriveRow =
  | { kind: "folder"; folder: DriveFolder; depth: number; count: number }
  | { kind: "file"; file: DriveFile; depth: number; folderName: string | null };

export type DrivePerms = { create: boolean; edit: boolean; remove: boolean };
export type { DriveSection };

export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "es", { numeric: true, sensitivity: "base" });

/** Ids de una carpeta y de todas sus descendientes. */
export function subtreeIds(folders: DriveFolder[], rootId: string): Set<string> {
  const out = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) {
      if (f.parent_id && out.has(f.parent_id) && !out.has(f.id)) {
        out.add(f.id);
        grew = true;
      }
    }
  }
  return out;
}

/** Todas las carpetas en orden de arbol (cada una seguida de sus hijas) con su nivel de profundidad. */
export function flattenFolders(
  folders: DriveFolder[],
  exclude: Set<string> = new Set(),
): { folder: DriveFolder; depth: number }[] {
  const out: { folder: DriveFolder; depth: number }[] = [];
  const visit = (parentId: string | null, depth: number) => {
    for (const folder of folders
      .filter((f) => (f.parent_id ?? null) === parentId && !exclude.has(f.id))
      .sort(byName)) {
      out.push({ folder, depth });
      visit(folder.id, depth + 1);
    }
  };
  visit(null, 0);
  return out;
}

/** Cadena de carpetas desde la raiz hasta `id` (inclusive). */
export function pathTo(folders: DriveFolder[], id: string | null): DriveFolder[] {
  const out: DriveFolder[] = [];
  let cursor = folders.find((f) => f.id === id);
  while (cursor && out.length < 20) {
    out.unshift(cursor);
    cursor = folders.find((f) => f.id === cursor!.parent_id);
  }
  return out;
}

/**
 * Filas visibles. Sin busqueda: el contenido directo de la carpeta abierta (subcarpetas y archivos).
 * Con busqueda en cascada: baja por todo el arbol desde la carpeta abierta (o la raiz) y muestra cada
 * carpeta que coincide, o que contiene algo que coincide, con sus coincidencias anidadas debajo.
 */
export function buildRows(input: {
  folders: DriveFolder[];
  files: DriveFile[];
  query: string;
  currentFolderId: string | null;
}): DriveRow[] {
  const { folders, files, currentFolderId } = input;
  const q = normalize(input.query);
  const matches = (name: string) => !q || normalize(name).includes(q);
  const childFolders = (id: string | null) =>
    folders.filter((f) => (f.parent_id ?? null) === id).sort(byName);
  const childFiles = (id: string | null) =>
    files.filter((f) => (f.folder_id ?? null) === id).sort(byName);
  const items = (id: string) => childFolders(id).length + childFiles(id).length;

  if (!q) {
    return [
      ...childFolders(currentFolderId).map((folder): DriveRow => ({
        kind: "folder",
        folder,
        depth: 0,
        count: items(folder.id),
      })),
      ...childFiles(currentFolderId).map((file): DriveRow => ({
        kind: "file",
        file,
        depth: 0,
        folderName: null,
      })),
    ];
  }

  // Una carpeta entra si su nombre coincide o si algo dentro de ella coincide.
  const included = new Map<string, boolean>();
  const hasHit = (folder: DriveFolder): boolean => {
    const cached = included.get(folder.id);
    if (cached !== undefined) return cached;
    const hit =
      matches(folder.name) ||
      childFiles(folder.id).some((f) => matches(f.name)) ||
      childFolders(folder.id).some(hasHit);
    included.set(folder.id, hit);
    return hit;
  };

  const rows: DriveRow[] = [];
  const visit = (parentId: string | null, depth: number, parentName: string | null) => {
    for (const folder of childFolders(parentId)) {
      if (!hasHit(folder)) continue;
      rows.push({ kind: "folder", folder, depth, count: items(folder.id) });
      visit(folder.id, depth + 1, folder.name);
    }
    for (const file of childFiles(parentId)) {
      if (matches(file.name)) rows.push({ kind: "file", file, depth, folderName: parentName });
    }
  };
  visit(currentFolderId, 0, null);
  return rows;
}
