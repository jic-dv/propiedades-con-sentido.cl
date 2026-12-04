import { matchCommunes, parseCommunes } from "./constants";

describe("parseCommunes", () => {
  it("separa por coma, punto y coma o salto de linea y quita repetidos", () => {
    expect(parseCommunes("Providencia, Las Condes ; providencia\nÑuñoa ,, ")).toEqual([
      "Providencia",
      "Las Condes",
      "Ñuñoa",
    ]);
  });
  it("devuelve vacio sin texto", () => {
    expect(parseCommunes("  ")).toEqual([]);
  });
});

describe("matchCommunes", () => {
  const official = ["Providencia", "Las Condes", "Ñuñoa", "Maipú"];
  it("reconoce sin importar mayusculas ni tildes y devuelve el nombre oficial", () => {
    expect(matchCommunes(["providencia", "maipu", "LAS CONDES"], official)).toEqual({
      valid: ["Providencia", "Maipú", "Las Condes"],
      unknown: [],
    });
  });
  it("separa las que no existen", () => {
    expect(matchCommunes(["Narnia", "Ñuñoa"], official)).toEqual({
      valid: ["Ñuñoa"],
      unknown: ["Narnia"],
    });
  });
});
