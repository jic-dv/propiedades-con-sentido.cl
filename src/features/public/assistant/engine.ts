// Motor del asistente virtual: reglas y busqueda sobre la informacion publica de la web. Sin servicios externos
// ni modelos de IA. Reconoce la intencion de la consulta, busca propiedades por tipo, operacion, comuna, precio y
// dormitorios, responde sobre el equipo, los servicios y el contacto, y SIEMPRE termina en una salida: ver la
// propiedad, hablar con el ejecutivo responsable o dejar los datos para que la corredora llame.

import { bestMatch, normalize, type Faq } from "./match";

export type KbProperty = {
  id: string;
  slug: string;
  title: string;
  operation: string;
  type: string;
  price: number;
  currency: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  area: number | null;
  commune: string | null;
  region: string | null;
  broker: string | null;
};

export type KbMember = { name: string; title: string; communes: string[]; email: string | null };

export type Knowledge = {
  properties: KbProperty[];
  team: KbMember[];
  communes: string[];
  contact: { email: string; phone: string; address: string };
  director: { name: string; role: string };
  services: { title: string; text: string; href: string }[];
  faqs: Faq[];
  /** Valor de la UF y del dolar en pesos, para comparar precios en distintas monedas. */
  rates: { uf: number | null; usd: number | null };
};

export type LeadTopic = "propiedad" | "busqueda" | "propietario" | "servicios" | "equipo" | "otro";

export type Action =
  | { kind: "property"; property: KbProperty }
  | { kind: "link"; label: string; href: string }
  | { kind: "quick"; label: string; text?: string }
  | {
      kind: "lead";
      label: string;
      channel: "mensaje" | "whatsapp";
      topic: LeadTopic;
      propertyId?: string;
    };

export type Reply = { text: string; actions: Action[] };

/** Memoria corta de la conversacion: las ultimas propiedades mostradas, para "¿cuanto cuesta?" o "¿quien la vende?". */
export type Context = { propertyIds: string[] };

export const EMPTY_CONTEXT: Context = { propertyIds: [] };

// ------------------------------------------------------------------------------------------- vocabulario

const TYPE_WORDS: [string, RegExp][] = [
  ["departamento", /\b(departamentos?|deptos?|dptos?|apartamentos?|deptito)\b/],
  ["casa", /\b(casas?|casita)\b/],
  ["parcela", /\b(parcelas?)\b/],
  ["oficina", /\b(oficinas?)\b/],
  ["terreno", /\b(terrenos?|lotes?)\b/],
  ["local_comercial", /\b(locales?( comerciales?)?)\b/],
  ["sitio", /\b(sitios?)\b/],
  ["agricola", /\b(agricolas?|campos?|fundos?|predios?)\b/],
  ["estacionamiento", /\b(estacionamientos?)\b/],
  ["bodega", /\b(bodegas?)\b/],
  ["sepultura", /\b(sepulturas?)\b/],
];

const TYPE_LABEL: Record<string, string> = {
  casa: "Casa",
  departamento: "Departamento",
  parcela: "Parcela",
  oficina: "Oficina",
  terreno: "Terreno",
  local_comercial: "Local comercial",
  sitio: "Sitio",
  agricola: "Campo agrícola",
  estacionamiento: "Estacionamiento",
  bodega: "Bodega",
  sepultura: "Sepultura",
  local: "Local",
  campo: "Campo",
};

const TYPE_PLURAL: Record<string, string> = {
  casa: "casas",
  departamento: "departamentos",
  parcela: "parcelas",
  oficina: "oficinas",
  terreno: "terrenos",
  local_comercial: "locales comerciales",
  sitio: "sitios",
  agricola: "campos agrícolas",
  estacionamiento: "estacionamientos",
  bodega: "bodegas",
  sepultura: "sepulturas",
};

const OPERATION_LABEL: Record<string, string> = {
  venta: "Venta",
  arriendo: "Arriendo",
  arriendo_temporal: "Arriendo temporal",
  arriendo_administracion: "Arriendo con administración",
};

const has = (q: string, re: RegExp) => re.test(q);

/** Palabras que no aportan para reconocer una propiedad por su titulo. */
const TITLE_STOP = new Set(
  "de del la las el los en con y a al un una unos unas para por que se su sus mi mis me quiero busco buscando necesito ver hola tienen tiene hay sobre info informacion propiedad propiedades esta este esa ese".split(
    " ",
  ),
);

// --------------------------------------------------------------------------------------------- formatos

export function formatPrice(price: number, currency: string): string {
  if (currency === "UF") return `UF ${price.toLocaleString("es-CL", { maximumFractionDigits: 2 })}`;
  if (currency === "USD")
    return `US$ ${price.toLocaleString("es-CL", { maximumFractionDigits: 0 })}`;
  return `$ ${price.toLocaleString("es-CL", { maximumFractionDigits: 0 })}`;
}

export function propertySummary(p: KbProperty): string {
  const parts = [
    `${TYPE_LABEL[p.type] ?? "Propiedad"} en ${(OPERATION_LABEL[p.operation] ?? p.operation).toLowerCase()}`,
    p.commune,
    p.bedrooms ? `${p.bedrooms} dorm.` : null,
    p.bathrooms ? `${p.bathrooms} ${p.bathrooms === 1 ? "baño" : "baños"}` : null,
    p.area ? `${Math.round(p.area).toLocaleString("es-CL")} m²` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}

/** Precio en pesos para comparar entre monedas; null si falta el valor de la UF o del dolar. */
function toClp(price: number, currency: string, rates: Knowledge["rates"]): number | null {
  if (currency === "CLP") return price;
  if (currency === "UF") return rates.uf ? price * rates.uf : null;
  if (currency === "USD") return rates.usd ? price * rates.usd : null;
  return null;
}

// ----------------------------------------------------------------------------------------- extraccion

export type Filters = {
  type?: string;
  operation?: string;
  commune?: string;
  minBedrooms?: number;
  minBathrooms?: number;
  /** Tope de precio en pesos (o en la moneda indicada si no hay como convertir). */
  maxPrice?: { value: number; currency: string };
  minPrice?: { value: number; currency: string };
};

function parseAmount(num: string, unit: string | undefined): number {
  const n = Number(num.replace(/\./g, "").replace(",", "."));
  if (!unit) return n;
  if (/^mill/.test(unit) || unit === "mm" || unit === "m") return n * 1_000_000;
  if (/^mil/.test(unit) || unit === "k") return n * 1_000;
  return n;
}

const PRICE_RE =
  /(hasta|maximo|max|menos de|bajo|no mas de|tope|presupuesto( de)?|desde|minimo|mas de|sobre)\s*(\$|uf|us\$|usd)?\s*(\d[\d.,]*)\s*(millones|millon|mill|mm|mil|k|uf|usd|dolares|pesos)?/;

/** Minusculas y sin tildes, pero conservando puntos, comas y $ (para montos como 200.000.000). */
function loose(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Comunas que tambien son palabras comunes o apellidos: solo cuentan precedidas de "en". */
const AMBIGUOUS_COMMUNES = new Set([
  "pica",
  "tome",
  "molina",
  "victoria",
  "lautaro",
  "colina",
  "laja",
  "linares",
  "renca",
]);

export function extractFilters(query: string, communes: string[]): Filters {
  const q = ` ${normalize(query).replace(/\s+/g, " ").trim()} `;
  const raw = loose(query);
  const f: Filters = {};
  for (const [type, re] of TYPE_WORDS) {
    if (has(q, re)) {
      f.type = type;
      break;
    }
  }
  if (has(q, /\b(temporal|temporada|vacaciones|por (dia|dias|semana|noche))\b/))
    f.operation = "arriendo_temporal";
  else if (
    has(
      q,
      /\b(arriendo|arriendos|arrendar|arriendan|alquiler|alquilar|renta|rentar|arrendamiento)\b/,
    )
  )
    f.operation = "arriendo";
  else if (has(q, /\b(venta|ventas|comprar|compra|compro|venden|vendan|adquirir)\b/))
    f.operation = "venta";

  // Comuna: la mas larga que aparezca como palabra completa ("La Florida" antes que "Florida").
  const sorted = [...communes].sort((a, b) => b.length - a.length);
  for (const c of sorted) {
    const n = normalize(c).trim();
    if (n.length < 3) continue;
    const prefix = AMBIGUOUS_COMMUNES.has(n) ? "\\sen\\s+" : "\\s";
    if (new RegExp(`${prefix}${n.replace(/\s+/g, "\\s+")}\\s`).test(q)) {
      f.commune = c;
      break;
    }
  }

  const bed = q.match(/(\d+)\s*(dormitorios?|dorm|habitaciones?|piezas?|recamaras?|cuartos?)/);
  if (bed) f.minBedrooms = Number(bed[1]);
  const bath = q.match(/(\d+)\s*(banos?)/);
  if (bath) f.minBathrooms = Number(bath[1]);

  const pm = raw.match(PRICE_RE);
  if (pm) {
    const word = pm[1]!;
    const pre = pm[3];
    const unit = pm[5];
    const currency =
      pre === "uf" || unit === "uf"
        ? "UF"
        : pre === "us$" || pre === "usd" || unit === "usd" || unit === "dolares"
          ? "USD"
          : "CLP";
    const value = parseAmount(pm[4]!.replace(/[.,]$/, ""), currency === "CLP" ? unit : undefined);
    if (Number.isFinite(value) && value > 0) {
      if (/^(desde|minimo|mas de|sobre)/.test(word)) f.minPrice = { value, currency };
      else f.maxPrice = { value, currency };
    }
  }
  return f;
}

function priceOk(p: KbProperty, f: Filters, rates: Knowledge["rates"]): boolean {
  const check = (limit: { value: number; currency: string }, dir: "max" | "min") => {
    let a: number | null = p.price;
    let b: number | null = limit.value;
    if (p.currency !== limit.currency) {
      a = toClp(p.price, p.currency, rates);
      b = toClp(limit.value, limit.currency, rates);
    }
    if (a === null || b === null) return true; // sin como comparar: no se descarta
    return dir === "max" ? a <= b : a >= b;
  };
  if (f.maxPrice && !check(f.maxPrice, "max")) return false;
  if (f.minPrice && !check(f.minPrice, "min")) return false;
  return true;
}

function inCommune(p: KbProperty, commune: string): boolean {
  const n = normalize(commune).trim();
  return normalize(p.commune ?? "").trim() === n || normalize(p.title).includes(n);
}

export function searchProperties(kb: Knowledge, f: Filters): KbProperty[] {
  return kb.properties.filter(
    (p) =>
      (!f.type || p.type === f.type || (f.type === "agricola" && p.type === "campo")) &&
      (!f.operation ||
        p.operation === f.operation ||
        (f.operation === "arriendo" && p.operation.startsWith("arriendo"))) &&
      (!f.commune || inCommune(p, f.commune)) &&
      (!f.minBedrooms || (p.bedrooms ?? 0) >= f.minBedrooms) &&
      (!f.minBathrooms || (p.bathrooms ?? 0) >= f.minBathrooms) &&
      priceOk(p, f, kb.rates),
  );
}

/** Propiedad nombrada por su titulo: comparte la mayoria de las palabras significativas de la consulta. */
export function matchByTitle(query: string, kb: Knowledge): KbProperty | null {
  return titleMatch(query, kb)?.p ?? null;
}

function titleMatch(query: string, kb: Knowledge): { p: KbProperty; score: number } | null {
  const words = normalize(query)
    .split(/\s+/)
    .filter((w) => w.length > 2 && !TITLE_STOP.has(w));
  if (words.length < 2) return null;
  const has = (set: Set<string>, w: string) => set.has(w) || set.has(w.replace(/s$/, ""));
  let best: { p: KbProperty; score: number; rank: number } | null = null;
  for (const p of kb.properties) {
    const titleWords = normalize(p.title).split(/\s+/);
    const title = new Set(titleWords);
    const all = new Set([...titleWords, ...normalize(p.slug.replace(/-/g, " ")).split(/\s+/)]);
    const hits = words.filter((w) => has(all, w)).length;
    const score = hits / words.length;
    // Desempate: gana el titulo que contiene mas palabras de la consulta (no solo su slug) y que es mas preciso.
    const inTitle = words.filter((w) => has(title, w)).length;
    const rank = inTitle + inTitle / titleWords.length;
    if (
      hits >= 2 &&
      score >= 0.6 &&
      (!best || score > best.score || (score === best.score && rank > best.rank))
    )
      best = { p, score, rank };
  }
  return best ? { p: best.p, score: best.score } : null;
}

function describeFilters(f: Filters): string {
  const what = f.type ? (TYPE_PLURAL[f.type] ?? "propiedades") : "propiedades";
  const op =
    f.operation === "venta"
      ? " en venta"
      : f.operation === "arriendo"
        ? " en arriendo"
        : f.operation === "arriendo_temporal"
          ? " en arriendo temporal"
          : "";
  const where = f.commune ? ` en ${f.commune}` : "";
  const beds = f.minBedrooms ? ` con ${f.minBedrooms} o más dormitorios` : "";
  const price = f.maxPrice
    ? ` hasta ${formatPrice(f.maxPrice.value, f.maxPrice.currency)}`
    : f.minPrice
      ? ` desde ${formatPrice(f.minPrice.value, f.minPrice.currency)}`
      : "";
  return `${what}${op}${where}${beds}${price}`;
}

// ------------------------------------------------------------------------------------------- respuestas

const MAX_CARDS = 3;

function contactLine(kb: Knowledge): string {
  const bits = [kb.contact.phone ? `al ${kb.contact.phone}` : null, kb.contact.email || null]
    .filter(Boolean)
    .join(" o a ");
  return bits ? ` También puedes escribirle ${bits}.` : "";
}

function helpActions(topic: LeadTopic = "otro", propertyId?: string): Action[] {
  return [
    {
      kind: "lead",
      label: "Dejar mis datos para que me llamen",
      channel: "mensaje",
      topic,
      propertyId,
    },
    { kind: "link", label: "Ir al formulario de contacto", href: "/#contacto" },
  ];
}

const START_CHIPS: Action[] = [
  { kind: "quick", label: "Busco una propiedad" },
  { kind: "quick", label: "Quiero vender o arrendar mi propiedad" },
  { kind: "quick", label: "¿Quiénes son el equipo?" },
  { kind: "quick", label: "¿Qué servicios ofrecen?" },
  { kind: "quick", label: "Hablar con una persona" },
];

export function greeting(kb: Knowledge | null, text: string): Reply {
  const count = kb?.properties.length ?? 0;
  const extra =
    count > 0
      ? ` Hoy tenemos ${count} ${count === 1 ? "propiedad publicada" : "propiedades publicadas"}: dime qué buscas, por ejemplo «casa en venta en La Florida» o «departamento en arriendo con 2 dormitorios».`
      : "";
  return { text: `${text}${extra}`, actions: START_CHIPS };
}

function propertyReply(p: KbProperty, lead: string): Reply {
  const broker = p.broker ?? "el ejecutivo a cargo";
  return {
    text: `${lead} «${p.title}»: ${propertySummary(p)}. Precio: ${formatPrice(p.price, p.currency)}. La atiende ${broker}. ¿Quieres que te ponga en contacto?`,
    actions: [
      { kind: "property", property: p },
      {
        kind: "lead",
        label: `Contactar a ${p.broker ?? "el ejecutivo"} por WhatsApp`,
        channel: "whatsapp",
        topic: "propiedad",
        propertyId: p.id,
      },
      {
        kind: "lead",
        label: "Prefiero que me llamen",
        channel: "mensaje",
        topic: "propiedad",
        propertyId: p.id,
      },
    ],
  };
}

function listReply(found: KbProperty[], f: Filters): Reply {
  const shown = found.slice(0, MAX_CARDS);
  const more =
    found.length > MAX_CARDS
      ? ` Te muestro ${MAX_CARDS}; puedes ver las ${found.length} en el buscador de la web o afinar la búsqueda (comuna, precio o dormitorios).`
      : "";
  return {
    text: `Encontré ${found.length} ${found.length === 1 ? "opción" : "opciones"} de ${describeFilters(f)}.${more} En cada una puedes hablar directo con su ejecutivo.`,
    actions: [
      ...shown.map((p) => ({ kind: "property", property: p }) as Action),
      ...(found.length > MAX_CARDS
        ? [{ kind: "link", label: "Ver todas en el buscador", href: "/#propiedades" } as Action]
        : []),
    ],
  };
}

function noResultsReply(kb: Knowledge, f: Filters): Reply {
  // Se relaja la busqueda paso a paso para ofrecer algo cercano: sin precio, sin comuna, sin dormitorios.
  const tries: [Filters, string][] = [
    [{ ...f, maxPrice: undefined, minPrice: undefined }, "sin el filtro de precio"],
    [{ ...f, commune: undefined }, "en otras comunas"],
    [{ ...f, minBedrooms: undefined, minBathrooms: undefined }, "con menos dormitorios"],
    [{ type: f.type, operation: f.operation }, "parecidas"],
    [{ type: f.type }, "del mismo tipo"],
  ];
  for (const [alt, label] of tries) {
    const found = searchProperties(kb, alt);
    if (found.length > 0) {
      return {
        text: `Ahora no tenemos ${describeFilters(f)} publicadas. Sí tengo ${found.length} ${found.length === 1 ? "opción" : "opciones"} ${label}. Y si me dejas tus datos, un ejecutivo te avisa cuando entre algo como lo que buscas.`,
        actions: [
          ...found.slice(0, MAX_CARDS).map((p) => ({ kind: "property", property: p }) as Action),
          {
            kind: "lead",
            label: "Avísenme cuando haya una",
            channel: "mensaje",
            topic: "busqueda",
          },
        ],
      };
    }
  }
  return {
    text: `Ahora no tenemos ${describeFilters(f)} publicadas, pero muchas propiedades se mueven antes de publicarse. Déjame tus datos y un ejecutivo te contacta con opciones que calcen contigo.`,
    actions: [
      { kind: "lead", label: "Dejar mis datos", channel: "mensaje", topic: "busqueda" },
      { kind: "link", label: "Ver todas las propiedades", href: "/#propiedades" },
    ],
  };
}

function lastProperties(kb: Knowledge, ctx: Context): KbProperty[] {
  return ctx.propertyIds.flatMap((id) => kb.properties.filter((p) => p.id === id));
}

function teamReply(kb: Knowledge, member?: KbMember): Reply {
  if (member) {
    const zone = member.communes.length ? ` Trabaja en ${member.communes.join(", ")}.` : "";
    const mail = member.email ? ` Su correo es ${member.email}.` : "";
    return {
      text: `${member.name} es ${member.title}.${zone}${mail} Si quieres, te pongo en contacto.`,
      actions: [
        { kind: "link", label: "Ver al equipo", href: "/#equipo" },
        { kind: "lead", label: "Dejar mis datos", channel: "mensaje", topic: "equipo" },
      ],
    };
  }
  const people = kb.team.slice(0, 6).map((m) => `${m.name} (${m.title})`);
  const list = people.length ? ` En el equipo están: ${people.join(", ")}.` : "";
  return {
    text: `Somos una corredora boutique dirigida por ${kb.director.name}, ${kb.director.role.toLowerCase()}, con más de 13 años de experiencia en corretaje inmobiliario.${list} Cada propiedad tiene un ejecutivo responsable que te atiende de principio a fin.`,
    actions: [
      { kind: "link", label: "Conocer al equipo", href: "/#equipo" },
      { kind: "link", label: "Sobre nosotros", href: "/#nosotros" },
    ],
  };
}

/** Temas frecuentes del rubro: respuestas generales y realistas, sin comprometer condiciones. */
function topicReply(q: string): Reply | null {
  if (has(q, /\b(comision|comisiones|honorario|honorarios|cuanto cobran|cobran|tarifa|tarifas)\b/))
    return {
      text: "Los honorarios dependen del tipo de operación (venta, arriendo o administración) y se informan con claridad antes de empezar, sin sorpresas. Un ejecutivo te los detalla para tu caso.",
      actions: helpActions("servicios"),
    };
  if (has(q, /\b(credito|hipotecario|hipoteca|financiamiento|financiar|pie|subsidio|banco)\b/))
    return {
      text: "Te orientamos con el financiamiento: el pie habitual en Chile va del 10% al 20% del valor, y el banco evalúa tu renta y capacidad de pago. Podemos acompañarte con la información que te pidan y coordinar los plazos con la operación.",
      actions: helpActions("servicios"),
    };
  if (
    has(
      q,
      /\b(requisito|requisitos|aval|codeudor|liquidaciones|garantia|mes de garantia|documentos|papeles)\b/,
    )
  )
    return {
      text: "Para arrendar normalmente se solicitan: cédula de identidad, liquidaciones de sueldo de los últimos 3 meses (o declaración de renta si eres independiente), certificado de cotizaciones y, según el caso, un aval. Al firmar se paga el primer mes y un mes de garantía. El ejecutivo te confirma los requisitos exactos de cada propiedad.",
      actions: helpActions("busqueda"),
    };
  if (has(q, /\b(horario|horarios|atienden|atencion|abren|cierran|sabado|domingo)\b/))
    return {
      text: "Atendemos de lunes a viernes en horario hábil y coordinamos visitas también fuera de ese horario, según la disponibilidad del ejecutivo. Puedes escribirnos cuando quieras: respondemos a la brevedad.",
      actions: helpActions("otro"),
    };
  if (has(q, /\b(visita|visitar|agendar|agenda|conocer la propiedad|ir a ver)\b/))
    return {
      text: "Las visitas se reservan desde la ficha de cada propiedad, con el botón «Agendar visita». ¿Qué propiedad te interesa? Dime su nombre, tipo o comuna y te llevo a ella.",
      actions: [{ kind: "link", label: "Ver propiedades", href: "/#propiedades" }],
    };
  return null;
}

// ------------------------------------------------------------------------------------------------- motor

/**
 * Responde una consulta. Orden: lo sensible primero (nunca se entrega), despues saludo/cierre, contacto humano,
 * propiedades (por titulo, por filtros o por contexto), equipo, servicios, temas frecuentes y preguntas del CMS.
 * Si nada calza, ofrece ayuda humana: nunca deja al cliente sin salida.
 */
export function respond(query: string, kb: Knowledge, ctx: Context): Reply {
  const q = ` ${normalize(query).replace(/\s+/g, " ").trim()} `;
  const words = q.trim().split(" ").filter(Boolean);
  const recent = lastProperties(kb, ctx);
  const one = recent.length === 1 ? recent[0]! : null;
  const director = kb.director.name;

  if (!q.trim()) return { text: "Cuéntame qué necesitas y te ayudo.", actions: START_CHIPS };

  // 1) Informacion confidencial: no se entrega, pero se ofrece el camino correcto.
  if (
    has(
      q,
      /\b(rut|dueno|duena|duenos|propietario|propietaria|direccion exacta|numero de (casa|depto|departamento)|rol de avaluo|clave|contrasena|datos personales|codigo (del|de la) (ejecutiv|corredor))/,
    ) ||
    has(
      q,
      /\b(telefono|celular|numero|whatsapp|correo|mail) (personal )?(de|del) (la |el )?(ejecutiv|corredor|agente|vendedor|dueno)/,
    )
  ) {
    const target = one ?? null;
    return {
      text: `Por la seguridad de clientes y propietarios no comparto datos personales, direcciones exactas ni información interna. Lo que sí puedo hacer es ponerte en contacto directo con el ejecutivo responsable${target ? ` de «${target.title}»` : ""}: él o ella te dará todo el detalle.`,
      actions: target
        ? propertyReply(target, "La propiedad es").actions.slice(1)
        : helpActions("otro"),
    };
  }

  // 2) Saludo, agradecimiento y despedida.
  const rest = (re: RegExp) => q.replace(re, " ").trim();
  const GREET =
    /\b(hola|holi|buenas|buen|buenos|dias|dia|tardes|noches|hello|hi|que|tal|alo|saludos|como|estas|esta)\b/g;
  const THANKS =
    /\b(muchas|mil|gracias|genial|perfecto|excelente|vale|ok|okey|listo|bueno|super|buenisimo)\b/g;
  if (rest(GREET) === "")
    return {
      text: "¡Hola! Qué gusto saludarte. ¿Buscas una propiedad, quieres vender o arrendar la tuya, o necesitas otra cosa?",
      actions: START_CHIPS,
    };
  if (rest(THANKS) === "")
    return {
      text: "¡A ti! Si te surge otra duda, aquí estoy. Y si prefieres hablar con una persona, te contactamos.",
      actions: [{ kind: "lead", label: "Que me llamen", channel: "mensaje", topic: "otro" }],
    };
  if (words.length <= 4 && has(q, /\b(chao|adios|hasta luego|nos vemos|bye)\b/))
    return { text: "¡Que estés muy bien! Cuando quieras, vuelve a escribirme.", actions: [] };

  const byTitle = titleMatch(query, kb);
  const f = extractFilters(query, kb.communes);
  const strong = Boolean(
    f.type || f.commune || f.minBedrooms || f.minBathrooms || f.maxPrice || f.minPrice,
  );
  // Un titulo nombrado casi completo gana; si solo coincide en parte y hay filtros, manda la busqueda.
  const titled =
    byTitle &&
    (!f.commune || inCommune(byTitle.p, f.commune)) &&
    (!f.type || byTitle.p.type === f.type) &&
    (byTitle.score === 1 || !strong || searchProperties(kb, f).length <= 1)
      ? byTitle.p
      : null;

  // 3) Quiere hablar con una persona.
  if (
    has(
      q,
      /\b(hablar con|conversar con|comunicarme|contactarme|contacten|llamen|llamar(me)?|me llamen|una persona|un humano|alguien|asesor|asesora|ejecutivo|ejecutiva|corredor|corredora|agente)\b/,
    ) &&
    !has(q, /\b(quien|quienes|equipo)\b/)
  ) {
    if (titled) return propertyReply(titled, "Te conecto con quien atiende");
    if (strong) {
      const found = searchProperties(kb, f);
      if (found.length === 1) return propertyReply(found[0]!, "Te conecto con quien atiende");
    }
    if (one) return propertyReply(one, "Te conecto con quien atiende");
    return {
      text: `¡Claro! Déjame tu nombre y teléfono y un ejecutivo te contacta a la brevedad. Si prefieres, también puedes hablar con ${director}, directora de la corredora.${contactLine(kb)}`,
      actions: [
        { kind: "lead", label: "Dejar mis datos", channel: "mensaje", topic: "otro" },
        { kind: "link", label: "Ir al formulario de contacto", href: "/#contacto" },
      ],
    };
  }

  // 4) Datos de contacto de la corredora (publicos).
  if (
    has(
      q,
      /\b(telefono|celular|numero de contacto|whatsapp|correo|email|mail|direccion|donde estan|donde quedan|ubicados|oficina de ustedes|contacto)\b/,
    )
  ) {
    if (one && !has(q, /\b(correo|email|mail|direccion|donde)\b/))
      return propertyReply(one, "Para hablar de");
    const lines = [
      kb.contact.phone ? `teléfono y WhatsApp ${kb.contact.phone}` : null,
      kb.contact.email ? `correo ${kb.contact.email}` : null,
      kb.contact.address ? `dirección ${kb.contact.address}` : null,
    ].filter(Boolean);
    return {
      text: lines.length
        ? `Puedes contactarnos por ${lines.join(", ")}. Si la consulta es por una propiedad, te conviene hablar directo con su ejecutivo: dime cuál es y te conecto.`
        : "Escríbenos desde el formulario de contacto o déjame tus datos aquí y te llamamos.",
      actions: helpActions("otro"),
    };
  }

  // 5) Propietario: quiere vender, arrendar, tasar o publicar SU propiedad.
  if (
    has(
      q,
      /\b(vender|arrendar|publicar|tasar|tasacion|avaluo|administrar) (mi|mis|nuestra|nuestro)\b|\bmi (casa|depto|departamento|propiedad|parcela|terreno|oficina|local)\b|\b(tasacion|tasar)\b/,
    )
  ) {
    const admin = has(q, /\badministr/);
    return {
      text: admin
        ? "Sí, administramos arriendos: publicamos y difundimos tu propiedad, evaluamos arrendatarios, preparamos el contrato y hacemos seguimiento de los pagos, con comunicación clara contigo. Déjame tus datos y un ejecutivo te explica el servicio."
        : "¡Te acompañamos! Evaluamos tu propiedad, te orientamos con el precio según el mercado, la publicamos y difundimos, coordinamos las visitas y te acompañamos hasta la firma. Déjame tus datos y un ejecutivo te contacta para conocer tu propiedad.",
      actions: [
        {
          kind: "lead",
          label: "Quiero que me contacten",
          channel: "mensaje",
          topic: "propietario",
        },
        {
          kind: "link",
          label: admin ? "Ver administración" : "Ver servicios",
          href: admin ? "/#administracion" : "/#servicios",
        },
      ],
    };
  }

  // 6) Propiedades. Primero por titulo (la consulta nombra una propiedad concreta).
  const hasFilters = strong || Boolean(f.operation);
  const searchWords = has(
    q,
    /\b(busco|buscando|buscar|necesito|quiero|interesa|disponible|disponibles|tienen|hay|ofrecen|propiedad|propiedades|inmueble|inmuebles|opciones|mostrar|muestrame|ver)\b/,
  );

  if (titled) return propertyReply(titled, "Sí, tenemos");

  // Preguntas sobre la propiedad que se acaba de mostrar.
  if (recent.length > 0 && !hasFilters) {
    if (has(q, /\b(precio|cuanto|cuesta|vale|valor|sale|uf|pesos|gastos comunes)\b/)) {
      const lines = recent.map((p) => `«${p.title}»: ${formatPrice(p.price, p.currency)}`);
      return {
        text: `${lines.join(". ")}. Si quieres conversar condiciones o forma de pago, te conecto con su ejecutivo.`,
        actions: one ? propertyReply(one, "").actions.slice(1) : [],
      };
    }
    if (has(q, /\b(quien|vende|arrienda|atiende|responsable|encargad)\b/)) {
      const lines = recent.map(
        (p) => `«${p.title}» la atiende ${p.broker ?? "un ejecutivo de la corredora"}`,
      );
      return {
        text: `${lines.join(". ")}. ¿Te pongo en contacto?`,
        actions: one ? propertyReply(one, "").actions.slice(1) : [],
      };
    }
    if (
      has(
        q,
        /\b(visita|visitar|visitarla|visitarlo|verla|verlo|conocerla|conocerlo|agendar|agenda|ir a ver)\b/,
      )
    ) {
      const p = one ?? recent[0]!;
      return {
        text: `Puedes reservar una visita a «${p.title}» desde su ficha, con el botón «Agendar visita», eligiendo un horario libre del ejecutivo. Si ningún horario te acomoda, déjame tus datos y coordinamos.`,
        actions: [
          { kind: "link", label: "Ir a la ficha para agendar", href: `/propiedades/${p.slug}` },
          {
            kind: "lead",
            label: "Coordinar por teléfono",
            channel: "mensaje",
            topic: "propiedad",
            propertyId: p.id,
          },
        ],
      };
    }
    if (has(q, /\b(si|me interesa|esa|esta|la quiero|contactar|contacto)\b/) && one)
      return propertyReply(one, "Perfecto. Te ayudo con");
  }

  const topical = !strong && topicReply(q);
  if (topical) return topical;

  if (strong || (f.operation && searchWords)) {
    const found = searchProperties(kb, f);
    if (found.length === 1) return propertyReply(found[0]!, "Encontré esta opción:");
    if (found.length > 1) return listReply(found, f);
    return noResultsReply(kb, f);
  }

  if (has(q, /\b(propiedad|propiedades|inmueble|inmuebles|busco|buscando|comprar|arrendar)\b/)) {
    return {
      text: `¡Te ayudo a encontrarla! Tenemos ${kb.properties.length} propiedades publicadas. Cuéntame qué buscas: tipo (casa, departamento, parcela…), si es para comprar o arrendar, la comuna y tu presupuesto.`,
      actions: [
        { kind: "quick", label: "Casas en venta" },
        { kind: "quick", label: "Departamentos en arriendo" },
        { kind: "quick", label: "Parcelas en venta" },
        { kind: "link", label: "Ver el buscador", href: "/#propiedades" },
      ],
    };
  }

  // 7) Precios en general.
  if (has(q, /\b(precio|precios|cuanto|cuesta|valor|valores|caro|barato|economic)\b/)) {
    const ventas = kb.properties.filter((p) => p.operation === "venta").length;
    const arriendos = kb.properties.length - ventas;
    return {
      text: `Los precios dependen del tipo de propiedad, la comuna y la operación. Hoy tenemos ${ventas} en venta y ${arriendos} en arriendo. Dime qué buscas y tu presupuesto (por ejemplo «departamento en arriendo hasta 600 mil» o «casa hasta UF 6.000») y te muestro las que calzan.`,
      actions: [
        { kind: "quick", label: "Casas en venta" },
        { kind: "quick", label: "Departamentos en arriendo" },
      ],
    };
  }

  // 8) Equipo y directora.
  const member = kb.team.find((m) =>
    normalize(m.name)
      .split(/\s+/)
      .some((part) => part.length > 2 && q.includes(` ${part} `)),
  );
  if (member && !q.includes(` ${normalize(director).split(" ")[0]} `)) return teamReply(kb, member);
  if (
    has(
      q,
      /\b(quien|quienes|equipo|marcela|espinoza|directora|duena de la corredora|ustedes|empresa|corredora|nosotros|experiencia|trayectoria)\b/,
    )
  )
    return teamReply(kb);

  const topic = topicReply(q);
  if (topic) return topic;
  if (has(q, /\b(invertir|inversion|inversionista|rentabilidad|renta)\b/))
    return {
      text: "Asesoramos a inversionistas: buscamos oportunidades según tu objetivo, analizamos la propiedad y su entorno, te orientamos en la compra y vemos opciones de arriendo y administración posterior.",
      actions: [
        { kind: "link", label: "Ver asesoría para inversionistas", href: "/#inversiones" },
        { kind: "lead", label: "Quiero asesoría", channel: "mensaje", topic: "servicios" },
      ],
    };

  // 10) Servicios en general.
  if (has(q, /\b(servicio|servicios|ofrecen|hacen|ayudan|trabajan)\b/)) {
    const list = kb.services.map((s) => s.title).join(", ");
    return {
      text: `Te acompañamos en: ${list}. Siempre con atención personalizada y un ejecutivo que te explica cada paso con claridad. ¿Cuál te interesa?`,
      actions: [
        { kind: "link", label: "Ver servicios", href: "/#servicios" },
        { kind: "lead", label: "Quiero que me contacten", channel: "mensaje", topic: "servicios" },
      ],
    };
  }

  // 11) Preguntas frecuentes editables desde el CMS.
  const faq = bestMatch(query, kb.faqs);
  if (faq)
    return {
      text: faq.answer,
      actions: faq.href ? [{ kind: "link", label: "Ver más", href: faq.href }] : [],
    };

  // 12) Sin respuesta: siempre una salida humana.
  return {
    text: `No estoy seguro de haber entendido, pero no te quedes con la duda. ¿Necesitas ayuda? Puedes contactar a ${director}, directora de la corredora, o dejarme tus datos y un ejecutivo te llama.${contactLine(kb)}`,
    actions: [
      { kind: "lead", label: "Dejar mis datos", channel: "mensaje", topic: "otro" },
      { kind: "quick", label: "Busco una propiedad" },
      { kind: "quick", label: "¿Qué servicios ofrecen?" },
    ],
  };
}

/** Ids de las propiedades que quedaron a la vista tras una respuesta (para preguntas de seguimiento). */
export function nextContext(reply: Reply, prev: Context): Context {
  const ids = reply.actions.flatMap((a) =>
    a.kind === "property"
      ? [a.property.id]
      : a.kind === "lead" && a.propertyId
        ? [a.propertyId]
        : [],
  );
  return ids.length ? { propertyIds: [...new Set(ids)] } : prev;
}
