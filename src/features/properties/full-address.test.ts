import { buildFullAddress } from "./full-address";

const base = {
  street: "Av. Apoquindo",
  number: "4501",
  letter: null,
  stage: null,
  condominium: null,
  commune: "Las Condes",
  region: "Metropolitana",
};

describe("buildFullAddress", () => {
  it("en una casa el número acompaña a la calle", () => {
    expect(buildFullAddress(base, null, false)).toBe(
      "Av. Apoquindo 4501, Las Condes, Metropolitana",
    );
  });

  it("en un departamento el número es la unidad", () => {
    expect(
      buildFullAddress(
        { ...base, number: "1204", condominium: "Los Álamos", stage: "2" },
        null,
        true,
      ),
    ).toBe("Av. Apoquindo, Depto 1204, Condominio Los Álamos, Etapa 2, Las Condes, Metropolitana");
  });

  it("sin calle escrita usa la del punto del mapa", () => {
    expect(
      buildFullAddress(
        { ...base, street: null, number: null },
        { road: "Los Leones", houseNumber: "20" },
        false,
      ),
    ).toBe("Los Leones 20, Las Condes, Metropolitana");
  });
});
