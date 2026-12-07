// Seccion "Nuestro equipo": ejecutivos verificados por la administracion. Solo se publican datos
// profesionales autorizados (nombre, foto, cargo, comunas, codigo y correo institucional).

/** El cargo lo escribe la administracion (texto libre). */
export const TEAM_TITLE_MAX = 60;

// Valores de la lista cerrada anterior: la migracion 20261211000100 ya los convirtio, pero si quedara alguno
// (por ejemplo en una copia antigua de la base) se muestra el texto completo y no la clave.
const LEGACY_TITLES: Record<string, string> = {
  ejecutivo: "Ejecutivo Inmobiliario PCS",
  ejecutiva: "Ejecutiva Inmobiliaria PCS",
};

/** Texto del cargo listo para mostrar. */
export function teamTitleLabel(title: string | null | undefined): string {
  const t = (title ?? "").trim();
  return LEGACY_TITLES[t] ?? t;
}

/** "Providencia, Las Condes ; Ñuñoa" -> ["Providencia", "Las Condes", "Ñuñoa"] sin repetidos. */
export function parseCommunes(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(/[,;\n]/)) {
    const name = part.trim().replace(/\s+/g, " ");
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Devuelve los nombres oficiales de las comunas reconocidas y los que no existen. */
export function matchCommunes(input: string[], official: string[]) {
  const byKey = new Map(official.map((n) => [fold(n), n]));
  const valid: string[] = [];
  const unknown: string[] = [];
  for (const n of input) {
    const hit = byKey.get(fold(n));
    if (hit) valid.push(hit);
    else unknown.push(n);
  }
  return { valid, unknown };
}
