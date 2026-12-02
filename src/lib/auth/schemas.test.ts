import { signInSchema, updatePasswordSchema, verifyLinkSchema } from "./schemas";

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
