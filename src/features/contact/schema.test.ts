import { contactSchema } from "./schema";

const base = {
  name: "Ana Pérez",
  email: "ana@example.com",
  phone: "",
  message: "Quisiera visitar la propiedad.",
  propertyId: "",
  consent: "on",
};

describe("contactSchema", () => {
  it("acepta un mensaje valido y normaliza vacios a null", () => {
    const r = contactSchema.parse(base);
    expect(r.phone).toBeNull();
    expect(r.propertyId).toBeNull();
  });
  it("exige consentimiento explicito", () => {
    expect(contactSchema.safeParse({ ...base, consent: "" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, consent: "true" }).success).toBe(false);
  });
  it("rechaza correo, telefono, mensaje corto y propiedad invalidos", () => {
    expect(contactSchema.safeParse({ ...base, email: "x" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, phone: "abc" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, message: "hola" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, propertyId: "no-uuid" }).success).toBe(false);
  });
});
