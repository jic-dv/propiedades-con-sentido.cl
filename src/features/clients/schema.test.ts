import { clientSchema } from "./schema";

const base = {
  first_name: "Ana",
  last_name: "",
  email: "ana@example.com",
  phone: "",
  status: "nuevo",
  property_id: "",
  message: "",
  notes: "",
};

describe("clientSchema", () => {
  it("acepta con solo correo y normaliza vacios", () => {
    const r = clientSchema.parse(base);
    expect(r.phone).toBeNull();
    expect(r.property_id).toBeNull();
  });
  it("acepta con solo telefono", () => {
    expect(clientSchema.safeParse({ ...base, email: "", phone: "+56 9 1234 5678" }).success).toBe(
      true,
    );
  });
  it("exige correo o telefono", () => {
    expect(clientSchema.safeParse({ ...base, email: "" }).success).toBe(false);
  });
  it("rechaza correo, telefono, estado y propiedad invalidos", () => {
    expect(clientSchema.safeParse({ ...base, email: "no-es-correo" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, phone: "abc" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, status: "x" }).success).toBe(false);
    expect(clientSchema.safeParse({ ...base, property_id: "no-uuid" }).success).toBe(false);
  });
});
