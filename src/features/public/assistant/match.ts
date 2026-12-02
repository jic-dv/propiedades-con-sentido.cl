// Emparejador simple de preguntas frecuentes: sin servicios externos ni costos. Compara las palabras de la
// consulta (sin tildes, con una raiz aproximada) con la pregunta y las palabras clave de cada respuesta.

export type Faq = { question: string; answer: string; keywords: string; href: string };

const STOP = new Set([
  "como",
  "cual",
  "cuales",
  "para",
  "por",
  "que",
  "quien",
  "quiero",
  "tienen",
  "tiene",
  "una",
  "uno",
  "unos",
  "unas",
  "los",
  "las",
  "del",
  "con",
  "sus",
  "mis",
  "este",
  "esta",
  "hola",
  "puedo",
  "pueden",
  "hacer",
  "sobre",
  "favor",
  "gracias",
  "necesito",
  "ustedes",
]);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ");
}

/** Raiz aproximada: las primeras 6 letras bastan para unir arriendo/arriendos/arrendar casi siempre. */
function stem(word: string): string {
  return word.slice(0, 6);
}

export function tokens(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map(stem),
  );
}

/** Devuelve la mejor respuesta o null si ninguna comparte palabras relevantes con la consulta. */
export function bestMatch(query: string, faqs: Faq[]): Faq | null {
  const q = tokens(query);
  if (q.size === 0) return null;
  let best: { faq: Faq; score: number } | null = null;
  for (const faq of faqs) {
    const keys = tokens(`${faq.question} ${faq.keywords}`);
    let score = 0;
    for (const t of q) if (keys.has(t)) score += 1;
    if (score > 0 && (!best || score > best.score)) best = { faq, score };
  }
  return best?.faq ?? null;
}
