import { fromRow, toRow, type PropertyRowWithRegion } from "./mapping";
import { emptyPayload, propertyPayloadSchema, validateStep } from "./payload";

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
