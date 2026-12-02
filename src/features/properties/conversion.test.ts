import { convertPrice } from "./conversion";

const rates = { uf: 40_000, usd: 950 };

describe("convertPrice", () => {
  it("convierte pesos a UF y dolares", () => {
    expect(convertPrice(46_000_000, "CLP", rates)).toEqual({
      clp: 46_000_000,
      uf: 1150,
      usd: 48_421.05,
    });
  });

  it("convierte UF a pesos redondeados", () => {
    expect(convertPrice(25.5, "UF", rates)).toEqual({ clp: 1_020_000, uf: 25.5, usd: 1073.68 });
  });

  it("convierte dolares usando la cotizacion", () => {
    expect(convertPrice(1000, "USD", rates)?.clp).toBe(950_000);
  });

  it("no inventa cifras si falta la cotizacion necesaria", () => {
    expect(convertPrice(1000, "USD", { uf: 40_000, usd: null })).toBeNull();
    expect(convertPrice(1000, "CLP", { uf: 0, usd: 950 })).toBeNull();
  });

  it("sin dolar igual convierte pesos y UF", () => {
    expect(convertPrice(1_000_000, "CLP", { uf: 40_000, usd: null })).toEqual({
      clp: 1_000_000,
      uf: 25,
      usd: null,
    });
  });
});
