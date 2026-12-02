import { propertySchema } from "./schema";

const base = {
  title: "Casa luminosa en Providencia",
  description: "",
  operation: "venta",
  type: "casa",
  status: "borrador",
  currency: "UF",
  price: "5000",
  common_expenses_clp: "",
  bedrooms: "3",
  bathrooms: "2",
  parking_spots: "",
  built_area_m2: "120,5",
  land_area_m2: "",
  storage_units: "",
  floors: "",
  year_built: "",
  orientation: "",
  cadastral_roll: "",
  commune_id: "",
  address: "",
  latitude: "",
  longitude: "",
  features: "",
  attributes: "",
};

describe("propertySchema", () => {
  it("acepta un borrador valido y normaliza vacios a null", () => {
    const r = propertySchema.parse(base);
    expect(r.bedrooms).toBe(3);
    expect(r.parking_spots).toBeNull();
    expect(r.built_area_m2).toBe(120.5);
    expect(r.address).toBeNull();
    expect(r.latitude).toBeNull();
    expect(r.year_built).toBeNull();
  });

  it("lee coordenadas con signo y coma decimal, y datos de la ficha", () => {
    const r = propertySchema.parse({
      ...base,
      latitude: "-42,4686",
      longitude: "-73.7621",
      year_built: "2015",
      floors: "2",
      storage_units: "1",
      orientation: " Norte ",
    });
    expect(r.latitude).toBe(-42.4686);
    expect(r.longitude).toBe(-73.7621);
    expect(r.year_built).toBe(2015);
    expect(r.orientation).toBe("Norte");
  });

  it("rechaza coordenadas fuera de rango y anos imposibles", () => {
    expect(propertySchema.safeParse({ ...base, latitude: "95" }).success).toBe(false);
    expect(propertySchema.safeParse({ ...base, longitude: "-200" }).success).toBe(false);
    expect(propertySchema.safeParse({ ...base, year_built: "1500" }).success).toBe(false);
  });
  it("exige comuna para publicar", () => {
    const r = propertySchema.safeParse({ ...base, status: "publicada" });
    expect(r.success).toBe(false);
  });
  it("rechaza decimales en CLP", () => {
    const r = propertySchema.safeParse({ ...base, currency: "CLP", price: "1000,5" });
    expect(r.success).toBe(false);
  });
  it("rechaza precio no numerico y enums fuera de lista", () => {
    expect(propertySchema.safeParse({ ...base, price: "abc" }).success).toBe(false);
    expect(propertySchema.safeParse({ ...base, price: "" }).success).toBe(false);
    expect(propertySchema.safeParse({ ...base, type: "castillo" }).success).toBe(false);
  });
  it("guarda solo caracteristicas conocidas", () => {
    const r = propertySchema.parse({ ...base, features: "piscina,inventada,piscina,agua" });
    expect(r.features).toEqual({ piscina: true, agua: true });
  });
  it("lee datos adicionales y rechaza lineas sin formato", () => {
    const r = propertySchema.parse({
      ...base,
      attributes: "Frente de playa: 250 metros\n\nCastro: 30 minutos",
    });
    expect(r.attributes).toEqual([
      { label: "Frente de playa", value: "250 metros" },
      { label: "Castro", value: "30 minutos" },
    ]);
    expect(propertySchema.safeParse({ ...base, attributes: "sin dos puntos" }).success).toBe(false);
  });
});
