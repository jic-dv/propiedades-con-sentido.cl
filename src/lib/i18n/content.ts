import type { T } from "./translate";

// Claves de un contenido del CMS que no son texto para traducir (enlaces, correos, telefonos, direcciones).
const RAW_KEY = /(^|_)(href|email|email_cc|phone|address|name|role)$/;

/**
 * Traduce un texto del CMS. Primero se busca el texto completo; si no esta, se traduce por lineas (los
 * textos largos del CMS guardan un parrafo o un elemento por linea). Lo que no tenga traduccion queda tal cual.
 */
export function translateText(t: T, text: string): string {
  const whole = t(text);
  if (whole !== text || !text.includes("\n")) return whole;
  return text
    .split("\n")
    .map((line) => (line.trim() ? t(line) : line))
    .join("\n");
}

export function translateContent(t: T, content: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(content).map(([k, v]) => [k, RAW_KEY.test(k) ? v : translateText(t, v)]),
  );
}
