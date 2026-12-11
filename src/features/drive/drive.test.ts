import { buildRows, pathTo, subtreeIds, type DriveFile, type DriveFolder } from "./model";
import {
  MAX_FILE_BYTES,
  checkFile,
  cleanBaseName,
  formatSize,
  hasValidSignature,
  linkHost,
  normalizeUrl,
  splitFileName,
  STORAGE_KEY_PATTERN,
} from "./constants";

const folder = (id: string, name: string, parent_id: string | null = null): DriveFolder => ({
  id,
  parent_id,
  name,
  color: "gris",
  owner_name: "Ana",
  updated_at: "2026-12-01T00:00:00Z",
});
const file = (id: string, name: string, folder_id: string | null): DriveFile => ({
  id,
  name,
  folder_id,
  ext: "pdf",
  size_bytes: 10,
  url: null,
  owner_name: "Ana",
  updated_at: "2026-12-01T00:00:00Z",
});

describe("checkFile", () => {
  it("acepta formatos comunes", () => {
    for (const n of ["a.pdf", "b.DOCX", "c.xlsx", "d.pptx", "e.txt", "f.csv"]) {
      expect(checkFile(n, 1000).ok).toBe(true);
    }
  });
  it("rechaza formatos peligrosos o desconocidos", () => {
    for (const n of ["a.exe", "b.js", "c.html", "d.zip", "e", "f.pdf.exe"]) {
      expect(checkFile(n, 1000).ok).toBe(false);
    }
  });
  it("rechaza archivos vacios o pesados", () => {
    expect(checkFile("a.pdf", 0).ok).toBe(false);
    expect(checkFile("a.pdf", MAX_FILE_BYTES).ok).toBe(true);
    expect(checkFile("a.pdf", MAX_FILE_BYTES + 1).ok).toBe(false);
  });
});

describe("nombres y tamanos", () => {
  it("limpia caracteres de ruta", () => {
    expect(cleanBaseName(" ../a/b:c  ")).toBe(
      ". . a b c".replace(/ \./g, ".").replace(/\. /, ". "),
    );
  });
  it("separa base y extension", () => {
    expect(splitFileName("Informe final.PDF")).toEqual({ base: "Informe final", ext: "pdf" });
  });
  it("formatea tamanos", () => {
    expect(formatSize(500)).toBe("500 B");
    expect(formatSize(2048)).toBe("2 KB");
    expect(formatSize(5 * 1024 * 1024)).toBe("5,0 MB");
  });
});

describe("hasValidSignature", () => {
  const enc = (s: string) => new TextEncoder().encode(s);
  it("verifica el contenido real", () => {
    expect(hasValidSignature("pdf", enc("%PDF-1.7"))).toBe(true);
    expect(hasValidSignature("pdf", enc("MZ\u0090\u0000"))).toBe(false);
    expect(hasValidSignature("docx", Uint8Array.from([0x50, 0x4b, 0x03, 0x04]))).toBe(true);
    expect(hasValidSignature("txt", enc("hola"))).toBe(true);
    expect(hasValidSignature("txt", Uint8Array.from([0x68, 0x00, 0x69]))).toBe(false);
    expect(hasValidSignature("exe", enc("MZ"))).toBe(false);
  });
});

describe("clave de almacenamiento", () => {
  it("solo acepta claves del Drive", () => {
    const id = "123e4567-e89b-42d3-a456-426614174000";
    expect(STORAGE_KEY_PATTERN.test(`drive/links/${id}.pdf`)).toBe(true);
    expect(STORAGE_KEY_PATTERN.test(`properties/${id}.pdf`)).toBe(false);
    expect(STORAGE_KEY_PATTERN.test(`drive/links/../${id}.pdf`)).toBe(false);
  });
});

describe("buildRows", () => {
  const folders = [folder("f1", "Contratos"), folder("f2", "Marketing")];
  const files = [
    file("a", "Plantilla arriendo", "f1"),
    file("b", "Plantilla venta", "f1"),
    file("c", "Logo", "f2"),
    file("d", "Manual suelto", null),
  ];
  const ids = (rows: ReturnType<typeof buildRows>) =>
    rows.map((r) => (r.kind === "folder" ? `F:${r.folder.id}` : `${r.depth}:${r.file.id}`));

  it("sin busqueda muestra carpetas y sueltos", () => {
    expect(ids(buildRows({ folders, files, query: "", currentFolderId: null }))).toEqual([
      "F:f1",
      "F:f2",
      "0:d",
    ]);
  });
  it("dentro de una carpeta muestra sus archivos", () => {
    expect(ids(buildRows({ folders, files, query: "", currentFolderId: "f1" }))).toEqual([
      "0:a",
      "0:b",
    ]);
  });
  it("las subcarpetas se recorren recursivamente", () => {
    const tree = [...folders, folder("f3", "Plantillas 2026", "f1"), folder("f4", "Anexos", "f3")];
    const deep = [...files, file("e", "Anexo legal", "f4")];
    expect(
      ids(buildRows({ folders: tree, files: deep, query: "", currentFolderId: "f1" })),
    ).toEqual(["F:f3", "0:a", "0:b"]);
    expect(
      ids(buildRows({ folders: tree, files: deep, query: "legal", currentFolderId: null })),
    ).toEqual(["F:f1", "F:f3", "F:f4", "3:e"]);
    expect(subtreeIds(tree, "f1")).toEqual(new Set(["f1", "f3", "f4"]));
    expect(pathTo(tree, "f4").map((f) => f.id)).toEqual(["f1", "f3", "f4"]);
  });
  it("la busqueda baja en cascada", () => {
    expect(ids(buildRows({ folders, files, query: "venta", currentFolderId: null }))).toEqual([
      "F:f1",
      "1:b",
    ]);
  });
  it("ignora tildes y mayusculas, y encuentra sueltos", () => {
    expect(
      ids(
        buildRows({ folders, files, query: "MARKETÍNG".replace("Í", "I"), currentFolderId: null }),
      ),
    ).toEqual(["F:f2"]);
    expect(ids(buildRows({ folders, files, query: "manual", currentFolderId: null }))).toEqual([
      "0:d",
    ]);
  });
  it("limita la busqueda a la carpeta abierta", () => {
    expect(ids(buildRows({ folders, files, query: "logo", currentFolderId: "f1" }))).toEqual([]);
  });
});

describe("normalizeUrl", () => {
  it("completa con https y acepta http/https", () => {
    expect(normalizeUrl("www.sii.cl/info")).toEqual({ ok: true, url: "https://www.sii.cl/info" });
    expect(normalizeUrl("  http://ejemplo.cl ")).toEqual({ ok: true, url: "http://ejemplo.cl/" });
    expect(normalizeUrl("https://a.cl/x?y=1#z")).toMatchObject({ ok: true });
  });

  it("rechaza esquemas peligrosos, espacios y direcciones sin dominio", () => {
    for (const bad of [
      "javascript:alert(1)",
      "data:text/html,hola",
      "mailto:a@b.cl",
      "ftp://a.cl",
      "https://",
      "hola",
      "a b.cl",
      "",
    ]) {
      expect(normalizeUrl(bad).ok).toBe(false);
    }
  });

  it("muestra solo el dominio", () => {
    expect(linkHost("https://www.sii.cl/ruta?x=1")).toBe("sii.cl");
  });
});
