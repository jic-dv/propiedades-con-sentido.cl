import { allianceSchema, profileUrl } from "./alliance-schema";

const valid = {
  firstName: "Camila",
  lastName: "Soto",
  role: "Corredora de propiedades",
  brokerage: "Soto Propiedades",
  proposal: "captacion_compartida",
  interest: "Tengo una captación en Valparaíso para compartir.",
  reason: "Queremos ampliar nuestra red en Santiago.",
  phone: "+56 9 1234 5678",
  email: "camila@soto.cl",
  link1: "instagram.com/soto.propiedades",
  link2: "",
  consent: "on",
};

describe("allianceSchema", () => {
  it("acepta una solicitud completa y normaliza enlaces y teléfono", () => {
    const r = allianceSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.link1).toBe("https://instagram.com/soto.propiedades");
      expect(r.data.link2).toBeNull();
      expect(r.data.phone).toBe("+56912345678");
    }
  });

  it("exige el enlace de verificación, el consentimiento y el tipo de colaboración", () => {
    const r = allianceSchema.safeParse({ ...valid, link1: "", consent: "", proposal: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const keys = r.error.issues.map((i) => i.path[0]);
      expect(keys).toEqual(expect.arrayContaining(["link1", "consent", "proposal"]));
    }
  });

  it("rechaza enlaces sin dominio o con otro protocolo", () => {
    expect(profileUrl.safeParse("hola").success).toBe(false);
    expect(profileUrl.safeParse("javascript:alert(1)").success).toBe(false);
    expect(profileUrl.safeParse("https://linkedin.com/in/camila").success).toBe(true);
  });
});
