import { buildHref, listParamsSchema, pageWindow, sanitizeSearch } from "./list-params";

describe("sanitizeSearch", () => {
  it("elimina caracteres con significado en filtros de PostgREST", () => {
    expect(sanitizeSearch("juan,perez)%*(")).toBe("juanperez");
    expect(sanitizeSearch("ana.lopez@example.com")).toBe("ana.lopez@example.com");
  });
  it("recorta a 80 caracteres y quita espacios sobrantes", () => {
    expect(sanitizeSearch(`  ${"a".repeat(100)}  `)).toHaveLength(80);
  });
  it("conserva acentos y enes", () => {
    expect(sanitizeSearch("Muñoz Peña")).toBe("Muñoz Peña");
  });
});

describe("listParamsSchema", () => {
  it("usa valores por defecto ante entradas invalidas", () => {
    const r = listParamsSchema.parse({ vista: "otra", pagina: "-5" });
    expect(r).toEqual({ q: "", vista: "tabla", pagina: 1, por: 10 });
  });
  it("acepta valores validos", () => {
    const r = listParamsSchema.parse({ q: "ana", vista: "grilla", pagina: "3" });
    expect(r).toEqual({ q: "ana", vista: "grilla", pagina: 3, por: 10 });
  });
  it("limita la pagina maxima", () => {
    expect(listParamsSchema.parse({ pagina: "99999999" }).pagina).toBe(1);
  });
});

describe("buildHref", () => {
  it("omite parametros vacios y la pagina 1", () => {
    expect(buildHref("/panel/usuarios", { q: "", pagina: 1, vista: "grilla" })).toBe(
      "/panel/usuarios?vista=grilla",
    );
  });
  it("codifica los valores", () => {
    expect(buildHref("/x", { q: "a b&c" })).toBe("/x?q=a+b%26c");
  });
});

describe("pageWindow", () => {
  it("muestra todas si son pocas", () => {
    expect(pageWindow(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it("usa puntos suspensivos en los saltos", () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, "…", 19, 20]);
    expect(pageWindow(10, 20)).toEqual([1, 2, "…", 9, 10, 11, "…", 19, 20]);
    expect(pageWindow(20, 20)).toEqual([1, 2, "…", 17, 18, 19, 20]);
  });
  it("no deja un hueco de una sola pagina", () => {
    expect(pageWindow(5, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("tamano de pagina", () => {
  it("solo acepta 5, 10 o 50", () => {
    expect(listParamsSchema.parse({ por: "50" }).por).toBe(50);
    expect(listParamsSchema.parse({ por: "7" }).por).toBe(10);
    expect(listParamsSchema.parse({}).por).toBe(10);
  });
  it("no ensucia la URL con el valor por defecto", () => {
    expect(buildHref("/x", { por: 10, pagina: 1 })).toBe("/x");
    expect(buildHref("/x", { por: 50, pagina: 3 })).toBe("/x?por=50&pagina=3");
  });
});
