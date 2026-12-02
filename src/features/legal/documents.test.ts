import { PRIVACY, TERMS } from "./documents";
import { LEGAL_VERSION } from "./version";

describe.each([
  ["privacidad", PRIVACY],
  ["terminos", TERMS],
])("documento %s", (_name, doc) => {
  it("tiene secciones con id unico y contenido", () => {
    const ids = doc.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of doc.sections) {
      expect(s.heading.length).toBeGreaterThan(0);
      expect((s.paragraphs?.length ?? 0) + (s.items?.length ?? 0)).toBeGreaterThan(0);
    }
  });
});

describe("privacidad", () => {
  it("cubre lo que exige informar: responsable, finalidades, derechos y cookies", () => {
    const ids = PRIVACY.sections.map((s) => s.id);
    for (const required of [
      "responsable",
      "datos",
      "finalidades",
      "destinatarios",
      "plazos",
      "derechos",
      "cookies",
    ]) {
      expect(ids).toContain(required);
    }
  });
});

describe("version legal", () => {
  it("es un identificador corto y estable (cabe en la columna de la BD)", () => {
    expect(LEGAL_VERSION).toMatch(/^[a-z0-9-]{3,40}$/);
  });
});
