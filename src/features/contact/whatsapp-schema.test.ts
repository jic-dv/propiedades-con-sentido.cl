import { whatsappSchema } from "./whatsapp-schema";

const base = {
  firstName: "Camila",
  lastName: "Soto",
  phone: "+56 9 1234 5678",
  propertyId: "f3cf6376-742c-440c-a486-d778bca1a682",
  consent: "on",
};

describe("whatsappSchema", () => {
  it("acepta nombre, apellido y teléfono válidos y normaliza el teléfono", () => {
    const r = whatsappSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phone).toBe("+56912345678");
  });

  it("exige nombre y apellido", () => {
    expect(whatsappSchema.safeParse({ ...base, firstName: "" }).success).toBe(false);
    expect(whatsappSchema.safeParse({ ...base, lastName: " " }).success).toBe(false);
  });

  it("rechaza nombres con símbolos o demasiado largos", () => {
    expect(whatsappSchema.safeParse({ ...base, firstName: "<b>x</b>" }).success).toBe(false);
    expect(whatsappSchema.safeParse({ ...base, lastName: "a".repeat(81) }).success).toBe(false);
  });

  it("exige un teléfono válido y el consentimiento", () => {
    expect(whatsappSchema.safeParse({ ...base, phone: "" }).success).toBe(false);
    expect(whatsappSchema.safeParse({ ...base, phone: "123" }).success).toBe(false);
    expect(whatsappSchema.safeParse({ ...base, consent: "" }).success).toBe(false);
  });

  it("exige una propiedad válida", () => {
    expect(whatsappSchema.safeParse({ ...base, propertyId: "no-uuid" }).success).toBe(false);
  });
});
