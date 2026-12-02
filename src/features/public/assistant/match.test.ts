import { bestMatch, normalize, type Faq } from "./match";

const faqs: Faq[] = [
  {
    question: "¿Administran arriendos?",
    answer: "A",
    keywords: "administracion gestion",
    href: "/#administracion",
  },
  {
    question: "¿Asesoran a inversionistas?",
    answer: "B",
    keywords: "inversion invertir",
    href: "/#inversiones",
  },
  {
    question: "Quiero vender mi propiedad",
    answer: "C",
    keywords: "vender venta",
    href: "/#contacto",
  },
];

describe("asistente", () => {
  it("normaliza tildes y signos", () => {
    expect(normalize("¿Administración?")).toBe(" administracion ");
  });
  it("reconoce variaciones de palabras", () => {
    expect(bestMatch("me pueden administrar el arriendo", faqs)?.answer).toBe("A");
    expect(bestMatch("quiero invertir en departamentos", faqs)?.answer).toBe("B");
    expect(bestMatch("Quiero VENDER mi casa", faqs)?.answer).toBe("C");
  });
  it("sin coincidencias no inventa respuesta", () => {
    expect(bestMatch("hola gracias", faqs)).toBeNull();
    expect(bestMatch("cual es el clima", faqs)).toBeNull();
  });
});
