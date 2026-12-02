import { formatLocalNumber, formatTyping, parseLocalNumber } from "./number-format";

describe("formatTyping", () => {
  it("agrupa los miles con punto mientras se escribe", () => {
    expect(formatTyping("1", 0)).toBe("1");
    expect(formatTyping("1234", 0)).toBe("1.234");
    expect(formatTyping("185000000", 0)).toBe("185.000.000");
    expect(formatTyping("1.8500", 0)).toBe("18.500");
  });

  it("acepta decimales con coma y conserva lo incompleto", () => {
    expect(formatTyping("12,", 2)).toBe("12,");
    expect(formatTyping("12,5", 2)).toBe("12,5");
    expect(formatTyping("12,50", 2)).toBe("12,50");
    expect(formatTyping("12,567", 2)).toBe("12,56");
    expect(formatTyping("38.123,4", 2)).toBe("38.123,4");
    expect(formatTyping(",5", 2)).toBe("0,5");
  });

  it("entiende el punto como decimal solo cuando no son miles", () => {
    expect(formatTyping("12.5", 2)).toBe("12,5");
    expect(formatTyping("1.234", 2)).toBe("1.234");
  });

  it("sin decimales ignora la coma y las letras", () => {
    expect(formatTyping("12,5", 0)).toBe("125");
    expect(formatTyping("a1b2", 0)).toBe("12");
  });

  it("quita ceros a la izquierda", () => {
    expect(formatTyping("007", 0)).toBe("7");
  });
});

describe("parseLocalNumber", () => {
  it("lee el formato chileno", () => {
    expect(parseLocalNumber("185.000.000", 0)).toBe(185000000);
    expect(parseLocalNumber("38.123,45", 2)).toBe(38123.45);
    expect(parseLocalNumber("12,", 2)).toBe(12);
    expect(parseLocalNumber("12.5", 2)).toBe(12.5);
    expect(parseLocalNumber("1.234", 2)).toBe(1234);
  });

  it("devuelve undefined si no hay digitos", () => {
    expect(parseLocalNumber("", 2)).toBeUndefined();
    expect(parseLocalNumber("abc", 2)).toBeUndefined();
  });
});

describe("formatLocalNumber", () => {
  it("formatea con miles y hasta N decimales", () => {
    expect(formatLocalNumber(1234567, 0)).toBe("1.234.567");
    expect(formatLocalNumber(38123.4, 2)).toBe("38.123,4");
    expect(formatLocalNumber(undefined, 2)).toBe("");
  });
});
