// Numeros escritos a la chilena: punto para los miles y coma para los decimales (1.234.567,89).

/** Convierte lo que escribe la persona en un numero. Devuelve undefined si no hay nada valido. */
export function parseLocalNumber(raw: string, decimals: number): number | undefined {
  let s = raw.replace(decimals > 0 ? /[^\d.,]/g : /[^\d.]/g, "");
  if (s === "") return undefined;
  if (decimals > 0 && !s.includes(",")) {
    // "12.5" se entiende como decimal; "1.234" y "1.234.567" son miles.
    const m = /^(\d+)\.(\d{1,2})$/.exec(s);
    if (m?.[1] && m[2] && m[2].length !== 3) s = `${m[1]},${m[2]}`;
  }
  const [int = "", ...rest] = s.replace(/\./g, "").split(",");
  const frac = decimals > 0 ? rest.join("").slice(0, decimals) : "";
  const n = Number(`${int || "0"}${frac ? `.${frac}` : ""}`);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Da formato al texto mientras se escribe, sin perder lo que aun esta incompleto
 * (la coma final o los ceros decimales, por ejemplo "12," o "12,50").
 */
export function formatTyping(raw: string, decimals: number): string {
  let s = raw.replace(decimals > 0 ? /[^\d.,]/g : /[^\d.]/g, "");
  if (decimals > 0 && !s.includes(",")) {
    const m = /^(\d+)\.(\d{1,2})$/.exec(s);
    if (m?.[1] && m[2] && m[2].length !== 3) s = `${m[1]},${m[2]}`;
  }
  const hasComma = decimals > 0 && s.includes(",");
  const [intRaw = "", ...rest] = s.replace(/\./g, "").split(",");
  const int = intRaw.replace(/^0+(?=\d)/, "");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (!hasComma) return grouped;
  return `${grouped || "0"},${rest.join("").slice(0, decimals)}`;
}

/** Formato de un numero ya guardado. */
export function formatLocalNumber(n: number | undefined, decimals: number): string {
  if (n === undefined) return "";
  return n.toLocaleString("es-CL", { maximumFractionDigits: decimals, useGrouping: true });
}
