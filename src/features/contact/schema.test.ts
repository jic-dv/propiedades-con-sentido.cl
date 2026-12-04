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
    expect(r.executiveId).toBeNull();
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
  it("en una consulta por propiedad exige nombre, correo y telefono", () => {
    const property = { ...base, propertyId: "3f2c1a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b" };
    const r = contactSchema.safeParse(property);
    expect(r.success).toBe(false);
    expect(contactSchema.safeParse({ ...property, phone: "+56 9 4227 6410" }).success).toBe(true);
    // Con otro error a la vez (sin consentimiento), igual se avisa del telefono.
    const both = contactSchema.safeParse({ ...property, consent: "" });
    expect(both.success).toBe(false);
    if (!both.success) {
      const paths = both.error.issues.map((i) => i.path[0]);
      expect(paths).toEqual(expect.arrayContaining(["phone", "consent"]));
    }
  });
});
