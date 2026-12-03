import { z } from "zod";

export const RANGES = { todas: "Todas", semana: "Esta semana", mes: "Este mes" } as const;
export type Range = keyof typeof RANGES;
export const rangeSchema = z.enum(["todas", "semana", "mes"]).catch("todas");

const TZ = "America/Santiago";

/** Fecha y hora en Chile como numeros, para calcular el inicio de la semana o del mes local. */
function chileParts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), wd: String(p.weekday) };
}

/** Medianoche (hora de Chile) de una fecha local, como instante UTC. */
function chileMidnight(y: number, m: number, d: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, d, 4)); // aprox. y se corrige con el desfase real de ese dia
  const off = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(guess)
    .find((x) => x.type === "timeZoneName")?.value; // "GMT-03:00"
  const m2 = off?.match(/GMT([+-])(\d{2}):(\d{2})/);
  const minutes = m2 ? (m2[1] === "-" ? -1 : 1) * (Number(m2[2]) * 60 + Number(m2[3])) : -180;
  return new Date(Date.UTC(y, m - 1, d) - minutes * 60_000);
}

/** Inicio del rango (ISO) o undefined para "todas". La semana empieza el lunes. */
export function rangeStart(range: Range, now: Date = new Date()): string | undefined {
  if (range === "todas") return undefined;
  const { y, m, d, wd } = chileParts(now);
  if (range === "mes") return chileMidnight(y, m, 1).toISOString();
  const back = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(wd);
  const monday = new Date(Date.UTC(y, m - 1, d - Math.max(back, 0)));
  return chileMidnight(
    monday.getUTCFullYear(),
    monday.getUTCMonth() + 1,
    monday.getUTCDate(),
  ).toISOString();
}
