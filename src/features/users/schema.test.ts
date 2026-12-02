import { createUserSchema } from "./schema";

const valid = {
  firstName: "María José",
  lastName: "O'Higgins-Pérez",
  email: "  Maria@Example.COM ",
  phone: "+56 9 1234 5678",
  roleId: "11111111-1111-4111-8111-111111111111",
  passwordMode: "generate",
};

describe("createUserSchema", () => {
  it("normaliza el correo y acepta nombres con acentos y apostrofes", () => {
    const r = createUserSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("maria@example.com");
      expect(r.data.phone).toBe("+56912345678");
    }
  });

  it("acepta una contrasena manual de 12 o mas caracteres", () => {
    expect(
      createUserSchema.safeParse({
        ...valid,
        passwordMode: "manual",
        password: "una-clave-larga-1",
      }).success,
    ).toBe(true);
  });

  it("exige nombre, apellido, correo valido y un rol", () => {
    for (const bad of [
      { ...valid, firstName: " " },
      { ...valid, lastName: "" },
      { ...valid, email: "no-es-correo" },
      { ...valid, roleId: "abc" },
      { ...valid, firstName: "<script>" },
      { ...valid, phone: "" },
      { ...valid, phone: "12345" },
      { ...valid, passwordMode: "manual", password: "corta" },
    ]) {
      expect(createUserSchema.safeParse(bad).success).toBe(false);
    }
  });
});
