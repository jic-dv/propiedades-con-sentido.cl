import { buildHref, listParamsSchema, sanitizeSearch } from "./list-params";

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
    expect(r).toEqual({ q: "", vista: "tabla", pagina: 1 });
  });
  it("acepta valores validos", () => {
    const r = listParamsSchema.parse({ q: "ana", vista: "grilla", pagina: "3" });
    expect(r).toEqual({ q: "ana", vista: "grilla", pagina: 3 });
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
