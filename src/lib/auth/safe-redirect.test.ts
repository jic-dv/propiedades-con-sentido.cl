import { safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it("acepta rutas internas del panel", () => {
    expect(safeNextPath("/panel")).toBe("/panel");
    expect(safeNextPath("/panel/propiedades?pagina=2")).toBe("/panel/propiedades?pagina=2");
  });

  it.each([
    "//evil.example.com",
    "https://evil.example.com",
    "/\evil.example.com",
    "/otra-ruta",
    "javascript:alert(1)",
    "/panel/../../etc",
    "",
  ])("rechaza %p", (value) => {
    const result = safeNextPath(value);
    expect(result.startsWith("/panel")).toBe(true);
    expect(result).not.toContain("..");
  });

  it("rechaza valores que no son texto", () => {
    expect(safeNextPath(undefined)).toBe("/panel");
    expect(safeNextPath(["/panel"])).toBe("/panel");
  });
});
