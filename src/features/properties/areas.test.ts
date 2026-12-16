import { areaSummary, areaSummaryOf } from "./areas";

describe("superficies de un departamento", () => {
  it("suma util y terraza", () => {
    expect(areaSummary("departamento", 54.5, 8.25)).toEqual({
      useful: 54.5,
      terrace: 8.25,
      total: 62.75,
    });
  });

  it("no acumula errores de decimales", () => {
    expect(areaSummary("departamento", 0.1, 0.2).total).toBe(0.3);
  });

  it("sin terraza o sin util no hay total", () => {
    expect(areaSummary("departamento", 50, null).total).toBeNull();
    expect(areaSummary("departamento", null, 8).total).toBeNull();
    expect(areaSummary("departamento", 50, 0).total).toBeNull();
  });

  it("solo los departamentos suman; la terraza se conserva en cualquier tipo", () => {
    expect(areaSummary("casa", 120, 20)).toEqual({ useful: 120, terrace: 20, total: null });
  });

  it("ignora valores que no son numeros", () => {
    expect(areaSummary("departamento", "50", NaN)).toEqual({
      useful: null,
      terrace: null,
      total: null,
    });
  });

  it("lee el jsonb de caracteristicas, tambien vacio o dañado", () => {
    expect(areaSummaryOf("departamento", { useful_m2: 40, terrace_m2: 6 }).total).toBe(46);
    expect(areaSummaryOf("departamento", null).total).toBeNull();
    expect(areaSummaryOf("departamento", [1, 2]).total).toBeNull();
  });
});
