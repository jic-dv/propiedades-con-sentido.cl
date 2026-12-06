import { detailRows } from "./details";

const base = {
  built_area_m2: 120,
  land_area_m2: 25_000,
  storage_units: 1,
  floors: null,
  year_built: 2018,
  orientation: "N",
  cadastral_roll: "123-4",
  characteristics: {
    area_units: { land: "ha" },
    rooms: 11,
    unit_name: "Depto 1204",
    storage_roll: "123-5",
    sector: "Oriente",
    condition: "bueno",
  },
};

describe("detailRows", () => {
  it("muestra unidades elegidas y cantidades con 'Más de 10'", () => {
    const rows = Object.fromEntries(detailRows(base));
    expect(rows["Superficie de terreno"]).toBe("2,5 ha");
    expect(rows["Superficie total construida"]).toBe("120 m²");
    expect(rows["Ambientes"]).toBe("Más de 10");
    expect(rows["Condición"]).toBe("Bueno");
    expect(rows["Sector"]).toBe("Oriente");
  });

  it("los datos internos solo salen con includePrivate", () => {
    const pub = Object.fromEntries(detailRows(base));
    expect(pub["Nombre de la unidad"]).toBeUndefined();
    expect(pub["Rol bodega"]).toBeUndefined();
    const all = Object.fromEntries(detailRows(base, { includePrivate: true }));
    expect(all["Nombre de la unidad"]).toBe("Depto 1204");
    expect(all["Rol bodega"]).toBe("123-5");
  });
});
