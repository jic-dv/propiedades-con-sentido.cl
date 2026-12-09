import { cleanRut, formatRut, isValidRut, rutCheckDigit } from "./rut";

describe("rut", () => {
  it("da formato mientras se escribe", () => {
    expect(formatRut("1")).toBe("1");
    expect(formatRut("18")).toBe("1-8");
    expect(formatRut("189189")).toBe("18.918-9");
    expect(formatRut("189189478")).toBe("18.918.947-8");
    expect(formatRut("18.918.947-8")).toBe("18.918.947-8");
  });

  it("descarta caracteres raros y limita el largo", () => {
    expect(formatRut("a1b8-9.1x8/9*47?8")).toBe("18.918.947-8");
    expect(cleanRut("1234567890123")).toHaveLength(9);
  });

  it("la K solo vale como digito verificador, en mayuscula", () => {
    expect(formatRut("12345k")).toBe("12.345-K");
    expect(formatRut("1k2345")).toBe("1.234-5");
    expect(formatRut("1234567k")).toBe("1.234.567-K");
    expect(formatRut("k")).toBe("K");
    expect(formatRut("5.000.001-k")).toBe("5.000.001-K");
  });

  it("calcula y valida el digito verificador", () => {
    expect(rutCheckDigit("18918947")).toBe("8");
    expect(rutCheckDigit("5000001")).toBe("K");
    expect(rutCheckDigit("11111111")).toBe("1");
    expect(isValidRut("18.918.947-8")).toBe(true);
    expect(isValidRut("5.000.001-K")).toBe(true);
    expect(isValidRut("18.918.947-9")).toBe(false);
    expect(isValidRut("1-9")).toBe(false);
    expect(isValidRut("")).toBe(false);
  });
});
