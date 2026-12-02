import { signInSchema, signUpSchema, updatePasswordSchema, verifyLinkSchema } from "./schemas";

const validSignUp = {
  firstName: "María José",
  lastName: "O'Higgins-Pérez",
  email: "  Maria@Example.COM ",
  password: "una frase larga y segura",
  confirmPassword: "una frase larga y segura",
  acceptTerms: "on",
};

describe("signUpSchema", () => {
  it("normaliza el correo y acepta nombres con acentos y apostrofes", () => {
    const result = signUpSchema.safeParse(validSignUp);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("maria@example.com");
  });

  it("exige al menos 12 caracteres", () => {
    expect(
      signUpSchema.safeParse({ ...validSignUp, password: "corta", confirmPassword: "corta" })
        .success,
    ).toBe(false);
  });

  it("rechaza contrasenas de mas de 72 caracteres", () => {
    const long = "a".repeat(73);
    expect(
      signUpSchema.safeParse({ ...validSignUp, password: long, confirmPassword: long }).success,
    ).toBe(false);
  });

  it("rechaza contrasenas que no coinciden", () => {
    const result = signUpSchema.safeParse({
      ...validSignUp,
      confirmPassword: "otra frase larga y segura",
    });
    expect(result.success).toBe(false);
  });

  it("exige aceptar los terminos", () => {
    expect(signUpSchema.safeParse({ ...validSignUp, acceptTerms: undefined }).success).toBe(false);
  });

  it.each(["<script>alert(1)</script>", "Robert'); DROP TABLE users;--", "1234", "A".repeat(81)])(
    "rechaza el nombre %p",
    (firstName) => {
      expect(signUpSchema.safeParse({ ...validSignUp, firstName }).success).toBe(false);
    },
  );

  it("rechaza correos invalidos o demasiado largos", () => {
    expect(signUpSchema.safeParse({ ...validSignUp, email: "no-es-correo" }).success).toBe(false);
    expect(
      signUpSchema.safeParse({ ...validSignUp, email: `${"a".repeat(250)}@x.cl` }).success,
    ).toBe(false);
  });
});

describe("signInSchema", () => {
  it("acepta credenciales bien formadas y rechaza vacias", () => {
    expect(signInSchema.safeParse({ email: "a@b.cl", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.cl", password: "" }).success).toBe(false);
  });
});

describe("updatePasswordSchema", () => {
  it("valida largo y coincidencia", () => {
    expect(
      updatePasswordSchema.safeParse({
        password: "una frase larga y segura",
        confirmPassword: "una frase larga y segura",
      }).success,
    ).toBe(true);
    expect(
      updatePasswordSchema.safeParse({
        password: "una frase larga y segura",
        confirmPassword: "distinta",
      }).success,
    ).toBe(false);
  });
});

describe("verifyLinkSchema", () => {
  it("acepta token y tipo conocidos", () => {
    expect(
      verifyLinkSchema.safeParse({ tokenHash: "pkce_abcdef1234567890", type: "recovery" }).success,
    ).toBe(true);
  });
  it("rechaza tipos desconocidos y tokens con caracteres raros", () => {
    expect(
      verifyLinkSchema.safeParse({ tokenHash: "pkce_abcdef1234567890", type: "magiclink" }).success,
    ).toBe(false);
    expect(
      verifyLinkSchema.safeParse({ tokenHash: "../../etc/passwd--------", type: "email" }).success,
    ).toBe(false);
  });
});
