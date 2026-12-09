import { fromRow, toRow, type PropertyRowWithRegion } from "./mapping";
import { emptyPayload, parsePercent, propertyPayloadSchema, validateStep } from "./payload";

function valid() {
  const p = emptyPayload();
  p.main = { ...p.main, title: "Casa en Las Condes", price: 2500, currency: "UF" };
  p.location = { ...p.location, regionId: 7, communeId: 101, latitude: -33.4, longitude: -70.5 };
  return p;
}

describe("payload de propiedad", () => {
  it("un payload vacio no pasa el paso 1 ni la ubicacion", () => {
    const p = emptyPayload();
    expect(Object.keys(validateStep("main", p) ?? {})).toContain("main.title");
    expect(Object.keys(validateStep("main", p) ?? {})).toContain("main.price");
    expect(Object.keys(validateStep("location", p) ?? {})).toContain("location.regionId");
  });

  it("acepta un payload completo", () => {
    expect(propertyPayloadSchema.safeParse(valid()).success).toBe(true);
  });

  it("en pesos no admite decimales, en UF si", () => {
    const p = valid();
    p.main.currency = "CLP";
    p.main.price = 100.5;
    expect(Object.keys(validateStep("main", p) ?? {})).toContain("main.price");
    p.main.currency = "UF";
    expect(validateStep("main", p)).toBeNull();
  });

  it("las coordenadas van las dos o ninguna", () => {
    const p = valid();
    p.location.longitude = null;
    expect(Object.keys(validateStep("location", p) ?? {})).toContain("location.latitude");
  });

  it("rechaza operaciones, tipos y orientaciones fuera de la lista", () => {
    const p = valid() as unknown as {
      main: Record<string, unknown>;
      characteristics: Record<string, unknown>;
    };
    p.main.operation = "canje";
    p.characteristics.orientation = "X";
    const r = propertyPayloadSchema.safeParse(p);
    expect(r.success).toBe(false);
  });

  it("el periodo de arriendo temporal debe tener orden", () => {
    const p = valid();
    p.main.operation = "arriendo_temporal";
    p.main.availableFrom = "2026-12-20";
    p.main.availableTo = "2026-12-10";
    expect(Object.keys(validateStep("main", p) ?? {})).toContain("main.availableTo");
  });
});

describe("mapping", () => {
  it("toRow ordena los datos en columnas y descarta el periodo si no es temporal", () => {
    const p = valid();
    p.main.availableFrom = "2026-12-01";
    p.main.availableTo = "2026-12-10";
    p.characteristics.amenities = ["piscina", "gas"];
    p.characteristics.kitchenType = "americana";
    const parsed = propertyPayloadSchema.parse(p);
    const row = toRow(parsed);
    expect(row.available_from).toBeNull();
    expect(row.features).toEqual({ piscina: true, gas: true });
    expect(row.characteristics).toMatchObject({ kitchen_type: "americana" });
    expect(row.commune_id).toBe(101);
    expect(row.latitude).toBe(-33.4);
  });

  it("fromRow lleva datos antiguos al modelo nuevo", () => {
    const base = toRow(propertyPayloadSchema.parse(valid()));
    const row = {
      ...base,
      id: "x",
      slug: "x",
      owner_id: "y",
      type: "campo",
      orientation: "Norte",
      commune: { region_id: 7 },
    } as unknown as PropertyRowWithRegion;
    const back = fromRow(row);
    expect(back.main.type).toBe("agricola");
    expect(back.characteristics.orientation).toBe("N");
    expect(back.location.regionId).toBe(7);
  });
});

describe("mensajes de campos numericos", () => {
  it("estan en espanol y son claros", () => {
    const p = emptyPayload();
    const found = validateStep("characteristics", {
      ...p,
      characteristics: {
        ...p.characteristics,
        bedrooms: 99,
        yearBuilt: 1700,
        builtAreaM2: NaN,
        floors: 2.5,
      },
    });
    const all = Object.values(found ?? {}).flat();
    expect(all).toContain("El valor máximo es 50");
    expect(all).toContain("El valor mínimo es 1800");
    expect(all).toContain("Ingresa un número válido");
    expect(all).toContain("Escribe un número entero, sin decimales");
    expect(all.some((m) => /expected|Invalid|Too (small|big)/i.test(m))).toBe(false);
  });

  it("una propiedad nueva nace activa solo si quien la crea puede publicar", () => {
    expect(emptyPayload(true).status).toBe("publicada");
    expect(emptyPayload().status).toBe("borrador");
  });
});

describe("arriendo con administracion, exclusividad y gastos comunes", () => {
  it("parsePercent acepta punto o coma y rechaza letras o mas de 100", () => {
    expect(parsePercent("8,5")).toBe(8.5);
    expect(parsePercent("10.25")).toBe(10.25);
    expect(parsePercent("100")).toBe(100);
    expect(parsePercent("8a")).toBeNull();
    expect(parsePercent("101")).toBeNull();
    expect(parsePercent("1,234")).toBeNull();
  });

  it("el porcentaje se exige solo en arriendo con administracion y sin letras", () => {
    const p = valid();
    expect(validateStep("main", p)).toBeNull();
    p.main.operation = "arriendo_administracion";
    expect(validateStep("main", p)?.["main.adminFeePct"]).toEqual([
      "Ingresa el porcentaje de administración",
    ]);
    p.main.adminFeePct = "8x";
    expect(validateStep("main", p)?.["main.adminFeePct"]).toEqual([
      "Usa solo números, con punto o coma para decimales",
    ]);
    p.main.adminFeePct = "8,5";
    expect(validateStep("main", p)).toBeNull();
  });

  it("gastos comunes en pesos sin decimales; en UF si", () => {
    const p = valid();
    p.main.commonExpenses = 3.5;
    expect(Object.keys(validateStep("main", p) ?? {})).toContain("main.commonExpenses");
    p.main.commonExpensesCurrency = "UF";
    expect(validateStep("main", p)).toBeNull();
  });

  it("toRow y fromRow conservan los datos nuevos y la unidad de superficie", () => {
    const p = valid();
    p.main.operation = "arriendo_administracion";
    p.main.adminFeePct = "8,5";
    p.main.exclusive = true;
    p.main.cowork = true;
    p.main.commonExpenses = 3.5;
    p.main.commonExpensesCurrency = "UF";
    p.characteristics.landAreaM2 = 25_000;
    p.characteristics.areaUnits = { land: "ha" };
    p.characteristics.rooms = 11;
    p.characteristics.floorNumber = -2;
    p.characteristics.sector = "Oriente";
    p.characteristics.condition = "excelente";
    p.characteristics.amenities = ["acepta_permuta", "parrilla"];
    const row = toRow(propertyPayloadSchema.parse(p));
    expect(row).toMatchObject({
      admin_fee_pct: 8.5,
      exclusive: true,
      cowork: true,
      common_expenses: 3.5,
      common_expenses_currency: "UF",
    });
    expect(row.characteristics).toMatchObject({
      area_units: { land: "ha" },
      rooms: 11,
      floor_number: -2,
      sector: "Oriente",
      condition: "excelente",
    });
    const back = fromRow({
      ...row,
      id: "x",
      slug: "x",
      owner_id: "y",
      commune: { region_id: 7 },
    } as unknown as PropertyRowWithRegion);
    expect(back.main.adminFeePct).toBe("8,5");
    expect(back.characteristics.areaUnits).toEqual({ land: "ha" });
    expect(back.characteristics.amenities).toEqual(["acepta_permuta", "parrilla"]);
  });

  it("el porcentaje no se guarda si la operacion no es de administracion", () => {
    const p = valid();
    p.main.adminFeePct = "8";
    expect(toRow(propertyPayloadSchema.parse(p)).admin_fee_pct).toBeNull();
  });

  it("alarma, acceso controlado e incendios pasan de seguridad a amenidades", () => {
    const row = {
      ...toRow(propertyPayloadSchema.parse(valid())),
      characteristics: { security_types: ["alarma", "camaras", "control_incendios"] },
      id: "x",
      slug: "x",
      owner_id: "y",
      commune: { region_id: 7 },
    } as unknown as PropertyRowWithRegion;
    const back = fromRow(row);
    expect(back.characteristics.securityTypes).toEqual(["camaras"]);
    expect(back.characteristics.amenities).toEqual(
      expect.arrayContaining(["alarma", "sistema_incendios"]),
    );
  });
});
