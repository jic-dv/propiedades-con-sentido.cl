const FALLBACK = "/panel";
const BASE = "http://internal.invalid";

// Previene open redirect: solo rutas internas dentro de /panel, ya normalizadas
// (una ruta como /panel/../x se resuelve a /x y se descarta).
export function safeNextPath(value: unknown, fallback = FALLBACK): string {
  if (typeof value !== "string" || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    const inPanel = url.pathname === "/panel" || url.pathname.startsWith("/panel/");
    return inPanel ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
