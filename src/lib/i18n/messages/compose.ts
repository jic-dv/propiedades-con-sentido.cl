import type { Messages } from "../translate";
import type { Entries } from "./types";

/** Extrae una columna de idioma (0 = en, 1 = pt, 2 = fr, 3 = de) de las tablas de frases. */
export function column(index: 0 | 1 | 2 | 3, ...tables: Entries[]): Messages {
  const out: Record<string, string> = {};
  for (const table of tables) for (const [key, row] of Object.entries(table)) out[key] = row[index];
  return out;
}
