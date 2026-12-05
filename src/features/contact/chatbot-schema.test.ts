import { chatbotSchema } from "./chatbot-schema";

const base = {
  firstName: "Camila",
  lastName: "Soto",
  phone: "+56 9 1234 5678",
  channel: "mensaje",
  topic: "busqueda",
  propertyId: "",
  message: "Busco casa en La Florida",
  consent: "on",
};

describe("chatbotSchema", () => {
  it("acepta un mensaje sin propiedad y normaliza el telefono", () => {
    const r = chatbotSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.phone).toBe("+56912345678");
      expect(r.data.propertyId).toBeUndefined();
    }
  });

  it("acepta la derivacion a WhatsApp con propiedad", () => {
    const r = chatbotSchema.safeParse({
      ...base,
      channel: "whatsapp",
      topic: "propiedad",
      propertyId: "f3cf6376-742c-440c-a486-d778bca1a682",
    });
    expect(r.success).toBe(true);
  });

  it("exige nombre, apellido, telefono valido y consentimiento", () => {
    expect(chatbotSchema.safeParse({ ...base, firstName: "" }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, lastName: "<b>" }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, phone: "123" }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, consent: "" }).success).toBe(false);
  });

  it("limita el mensaje y valida canal, tema y propiedad", () => {
    expect(chatbotSchema.safeParse({ ...base, message: "a".repeat(501) }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, channel: "correo" }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, topic: "spam" }).success).toBe(false);
    expect(chatbotSchema.safeParse({ ...base, propertyId: "no-uuid" }).success).toBe(false);
  });
});
