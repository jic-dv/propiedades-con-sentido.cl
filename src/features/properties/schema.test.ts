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
  commune_id: "",
  address: "",
};

describe("propertySchema", () => {
  it("acepta un borrador valido y normaliza vacios a null", () => {
    const r = propertySchema.parse(base);
    expect(r.bedrooms).toBe(3);
    expect(r.parking_spots).toBeNull();
    expect(r.built_area_m2).toBe(120.5);
    expect(r.address).toBeNull();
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
});
