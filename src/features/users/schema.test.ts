import { createUserSchema } from "./schema";

const valid = {
  firstName: "María José",
  lastName: "O'Higgins-Pérez",
  email: "  Maria@Example.COM ",
  roleId: "11111111-1111-4111-8111-111111111111",
};

describe("createUserSchema", () => {
  it("normaliza el correo y acepta nombres con acentos y apostrofes", () => {
    const r = createUserSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("maria@example.com");
  });

  it("exige nombre, apellido, correo valido y un rol", () => {
    for (const bad of [
      { ...valid, firstName: " " },
      { ...valid, lastName: "" },
      { ...valid, email: "no-es-correo" },
      { ...valid, roleId: "abc" },
      { ...valid, firstName: "<script>" },
    ]) {
      expect(createUserSchema.safeParse(bad).success).toBe(false);
    }
  });
});
