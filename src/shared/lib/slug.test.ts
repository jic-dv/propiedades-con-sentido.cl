import { slugify } from "./slug";

describe("slugify", () => {
  it("quita tildes y simbolos", () => {
    expect(slugify("Casa en Ñuñoa, 3 dormitorios!")).toBe("casa-en-nunoa-3-dormitorios");
  });
  it("no deja guiones en los bordes", () => {
    expect(slugify("  --Depto--  ")).toBe("depto");
  });
  it("devuelve vacio si no hay caracteres validos", () => {
    expect(slugify("¡¡¡")).toBe("");
  });
  it("limita el largo sin terminar en guion", () => {
    const s = slugify(`${"a".repeat(99)} bbbb`);
    expect(s.length).toBeLessThanOrEqual(100);
    expect(s.endsWith("-")).toBe(false);
  });
});
