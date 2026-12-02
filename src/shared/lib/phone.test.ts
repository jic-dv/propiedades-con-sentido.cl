import {
  formatNational,
  formatPhoneDisplay,
  normalizePhone,
  parsePhone,
  splitPhone,
} from "./phone";

describe("telefonos", () => {
  it("normaliza un celular chileno a E.164", () => {
    expect(normalizePhone("56", "9 1234 5678")).toEqual({ ok: true, e164: "+56912345678" });
    expect(normalizePhone("56", "+56 9 1234 5678")).toEqual({ ok: true, e164: "+56912345678" });
    expect(normalizePhone("56", "(02) 2345 6789")).toEqual({ ok: true, e164: "+56223456789" });
  });

  it("rechaza numeros chilenos con largo o primer digito invalido", () => {
    expect(normalizePhone("56", "1234567").ok).toBe(false);
    expect(normalizePhone("56", "11234 5678").ok).toBe(false);
    expect(normalizePhone("56", "9 1234 56789").ok).toBe(false);
  });

  it("valida otros paises por largo y quita el cero inicial", () => {
    expect(normalizePhone("54", "011 5555 1234")).toEqual({ ok: true, e164: "+541155551234" });
    expect(normalizePhone("54", "123").ok).toBe(false);
  });

  it("parsePhone exige el signo + y un pais conocido", () => {
    expect(parsePhone("+56912345678")).toEqual({ ok: true, e164: "+56912345678" });
    expect(parsePhone("912345678").ok).toBe(false);
    expect(parsePhone("+999912345678").ok).toBe(false);
  });

  it("separa y da formato", () => {
    expect(splitPhone("+56912345678")).toEqual({ dial: "56", national: "912345678" });
    expect(formatNational("56", "912345678")).toBe("9 1234 5678");
    expect(formatPhoneDisplay("+56912345678")).toBe("+56 9 1234 5678");
  });
});
