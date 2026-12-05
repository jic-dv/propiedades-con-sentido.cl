import {
  EMPTY_CONTEXT,
  extractFilters,
  formatPrice,
  matchByTitle,
  nextContext,
  respond,
  type Action,
  type KbProperty,
  type Knowledge,
} from "./engine";

const prop = (p: Partial<KbProperty> & Pick<KbProperty, "id" | "title">): KbProperty => ({
  slug: p.id,
  operation: "venta",
  type: "casa",
  price: 100_000_000,
  currency: "CLP",
  bedrooms: 3,
  bathrooms: 2,
  parking: 1,
  area: 120,
  commune: "Providencia",
  region: "Región Metropolitana de Santiago",
  broker: "Carla Rojas",
  ...p,
});

const KB: Knowledge = {
  properties: [
    prop({
      id: "p1",
      title: "Casa en la florida",
      commune: "Las Condes",
      price: 5000,
      currency: "UF",
    }),
    prop({
      id: "p2",
      title: "Casa familiar en La Florida",
      commune: "La Florida",
      price: 180_000_000,
    }),
    prop({
      id: "p3",
      title: "Departamento luminoso en Ñuñoa",
      type: "departamento",
      operation: "arriendo",
      commune: "Ñuñoa",
      price: 650_000,
      bedrooms: 2,
      broker: "Pedro Díaz",
    }),
    prop({
      id: "p4",
      title: "Parcela con vista al lago en Castro",
      type: "parcela",
      commune: "Castro",
      price: 3500,
      currency: "UF",
      bedrooms: null,
    }),
  ],
  team: [
    {
      name: "Carla Rojas",
      title: "Ejecutiva Inmobiliaria PCS",
      communes: ["Las Condes"],
      email: "carla@pcs.cl",
    },
    { name: "Pedro Díaz", title: "Ejecutivo Inmobiliario PCS", communes: ["Ñuñoa"], email: null },
  ],
  communes: [
    "La Florida",
    "Florida",
    "Las Condes",
    "Ñuñoa",
    "Castro",
    "Providencia",
    "Pica",
    "Santiago",
  ],
  contact: { email: "contacto@pcs.cl", phone: "+56 9 4227 6410", address: "" },
  director: { name: "Marcela Espinoza", role: "Directora de Propiedades Con Sentido" },
  services: [
    { title: "Venta de propiedades", text: "", href: "/#servicios" },
    { title: "Administración de arriendos", text: "", href: "/#administracion" },
  ],
  faqs: [],
  rates: { uf: 40_000, usd: 1000 },
};

const kinds = (a: Action[]) => a.map((x) => x.kind);
const leadChannels = (a: Action[]) => a.flatMap((x) => (x.kind === "lead" ? [x.channel] : []));
const cards = (a: Action[]) => a.flatMap((x) => (x.kind === "property" ? [x.property.id] : []));

describe("extraccion de filtros", () => {
  it("reconoce tipo, operacion, comuna, dormitorios y precio", () => {
    expect(
      extractFilters(
        "Busco departamento en arriendo en Ñuñoa de 2 dormitorios hasta 700 mil",
        KB.communes,
      ),
    ).toEqual({
      type: "departamento",
      operation: "arriendo",
      commune: "Ñuñoa",
      minBedrooms: 2,
      maxPrice: { value: 700_000, currency: "CLP" },
    });
  });
  it("prefiere la comuna mas larga y entiende montos con puntos y en UF", () => {
    const f = extractFilters("casa en La Florida hasta $200.000.000", KB.communes);
    expect(f.commune).toBe("La Florida");
    expect(f.maxPrice).toEqual({ value: 200_000_000, currency: "CLP" });
    expect(extractFilters("hasta UF 6.000", KB.communes).maxPrice).toEqual({
      value: 6000,
      currency: "UF",
    });
    expect(extractFilters("hasta 150 millones", KB.communes).maxPrice?.value).toBe(150_000_000);
  });
  it("no confunde palabras comunes con comunas", () => {
    expect(extractFilters("me pica la curiosidad", KB.communes).commune).toBeUndefined();
    expect(extractFilters("casas en Pica", KB.communes).commune).toBe("Pica");
  });
});

describe("respuestas del asistente", () => {
  it("encuentra la propiedad por su nombre y ofrece al ejecutivo responsable", () => {
    const r = respond("quiero la propiedad Casas en la florida", KB, EMPTY_CONTEXT);
    expect(cards(r.actions)).toEqual(["p1"]);
    expect(r.text).toContain("Carla Rojas");
    expect(leadChannels(r.actions)).toEqual(["whatsapp", "mensaje"]);
  });

  it("ante un empate prefiere el titulo que nombra la consulta, no solo su slug", () => {
    const kb: Knowledge = {
      ...KB,
      properties: [
        prop({ id: "casa-galeria-seed", title: "Residencia de demostración en Castro" }),
        prop({ id: "x2", title: "Casa de demostración en Providencia" }),
      ],
    };
    const r = respond("quiero la propiedad Casa de demostración", kb, EMPTY_CONTEXT);
    expect(cards(r.actions)).toEqual(["x2"]);
  });

  it("filtra por comuna incluyendo el titulo y muestra varias opciones", () => {
    const r = respond("casas en venta en La Florida", KB, EMPTY_CONTEXT);
    expect(cards(r.actions).sort()).toEqual(["p1", "p2"]);
  });

  it("compara precios entre UF y pesos", () => {
    // p1 = 5.000 UF = 200 millones; p2 = 180 millones.
    const r = respond("casas hasta 190 millones", KB, EMPTY_CONTEXT);
    expect(cards(r.actions)).toEqual(["p2"]);
  });

  it("sin resultados, ofrece alternativas cercanas y dejar datos", () => {
    const r = respond("departamento en venta en Castro", KB, EMPTY_CONTEXT);
    expect(r.text).toMatch(/no tenemos/i);
    expect(leadChannels(r.actions)).toContain("mensaje");
  });

  it("recuerda la propiedad mostrada para preguntas de seguimiento", () => {
    const first = respond("departamento en arriendo en Ñuñoa", KB, EMPTY_CONTEXT);
    const ctx = nextContext(first, EMPTY_CONTEXT);
    expect(respond("¿cuánto cuesta?", KB, ctx).text).toContain("$ 650.000");
    expect(respond("¿quién la arrienda?", KB, ctx).text).toContain("Pedro Díaz");
    expect(kinds(respond("quiero visitarla", KB, ctx).actions)).toContain("link");
  });

  it("no entrega datos confidenciales y deriva al ejecutivo", () => {
    const r = respond("dame el teléfono personal del ejecutivo", KB, EMPTY_CONTEXT);
    expect(r.text).toMatch(/no comparto datos personales/i);
    expect(kinds(r.actions)).toContain("lead");
    expect(respond("quién es el dueño de la casa", KB, EMPTY_CONTEXT).text).toMatch(/no comparto/i);
  });

  it("responde por el equipo y por una persona del equipo", () => {
    expect(respond("¿quiénes son el equipo?", KB, EMPTY_CONTEXT).text).toContain(
      "Marcela Espinoza",
    );
    const r = respond("háblame de Pedro", KB, EMPTY_CONTEXT);
    expect(r.text).toContain("Pedro Díaz es Ejecutivo Inmobiliario PCS");
  });

  it("atiende a quien quiere vender o arrendar su propiedad", () => {
    const r = respond("quiero vender mi casa", KB, EMPTY_CONTEXT);
    expect(r.actions).toContainEqual(
      expect.objectContaining({ kind: "lead", topic: "propietario" }),
    );
  });

  it("los temas frecuentes no se confunden con una busqueda", () => {
    expect(respond("¿cuáles son los requisitos para arrendar?", KB, EMPTY_CONTEXT).text).toMatch(
      /liquidaciones/,
    );
    expect(respond("¿cuánto cobran de comisión?", KB, EMPTY_CONTEXT).text).toMatch(/honorarios/);
  });

  it("entrega el contacto publico de la corredora", () => {
    expect(respond("¿cuál es su teléfono?", KB, EMPTY_CONTEXT).text).toContain("+56 9 4227 6410");
  });

  it("saluda, agradece y nunca deja sin salida", () => {
    expect(respond("hola", KB, EMPTY_CONTEXT).text).toMatch(/hola/i);
    expect(respond("hola busco casa en Castro", KB, EMPTY_CONTEXT).text).toMatch(/no tenemos/i);
    expect(respond("gracias", KB, EMPTY_CONTEXT).text).toMatch(/a ti/i);
    const r = respond("asdf qwerty", KB, EMPTY_CONTEXT);
    expect(r.text).toContain("Marcela Espinoza");
    expect(leadChannels(r.actions)).toEqual(["mensaje"]);
  });

  it("pedir una persona ofrece dejar los datos", () => {
    const r = respond("quiero hablar con una persona", KB, EMPTY_CONTEXT);
    expect(leadChannels(r.actions)).toContain("mensaje");
  });

  it("encuentra por titulo aunque varien plurales", () => {
    expect(matchByTitle("parcelas vista lago castro", KB)?.id).toBe("p4");
    expect(matchByTitle("casa", KB)).toBeNull();
  });

  it("formatea precios por moneda", () => {
    expect(formatPrice(5000, "UF")).toBe("UF 5.000");
    expect(formatPrice(180_000_000, "CLP")).toBe("$ 180.000.000");
  });
});
