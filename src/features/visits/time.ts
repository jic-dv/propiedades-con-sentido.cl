// Fechas y horas de la agenda. Todo se interpreta en hora de Chile (America/Santiago), incluido el cambio
// de horario de verano, y se guarda como instante UTC. Funciones puras: sirven en servidor y navegador.

export const TZ = "America/Santiago";
export const SLOT_MINUTES = [30, 45, 60] as const;
/** El calendario publico abarca como maximo un mes: despues hay que volver a crearlo. */
export const HORIZON_DAYS = 31;
/** Anticipacion minima para reservar: evita visitas "para ahora mismo". */
export const LEAD_HOURS = 2;
export const MAX_SLOTS_PER_RUN = 400;

export const WEEKDAYS = [
  { value: 1, label: "Lunes", short: "Lun" },
  { value: 2, label: "Martes", short: "Mar" },
  { value: 3, label: "Miércoles", short: "Mié" },
  { value: 4, label: "Jueves", short: "Jue" },
  { value: 5, label: "Viernes", short: "Vie" },
  { value: 6, label: "Sábado", short: "Sáb" },
  { value: 0, label: "Domingo", short: "Dom" },
] as const;

function offsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value; // "GMT-03:00"
  const m = name?.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : -180;
}

/** "2026-12-10" y "09:30" en hora de Chile -> instante UTC. */
export function chileInstant(date: string, time: string): Date {
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  const [h, mi] = time.split(":").map(Number) as [number, number];
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const first = offsetMinutes(new Date(wall));
  let at = new Date(wall - first * 60_000);
  const second = offsetMinutes(at);
  if (second !== first) at = new Date(wall - second * 60_000);
  return at;
}

/** Fecha local de Chile como "YYYY-MM-DD". */
export function chileDateKey(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Hora local de Chile como "HH:MM" (24 horas). */
export function chileTime(at: Date): string {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
}

export const todayKey = () => chileDateKey(new Date());

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = domingo ... 6 = sabado, de una fecha "YYYY-MM-DD". */
export function weekdayOf(key: string): number {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function dayLabel(key: string, style: "short" | "long" = "short", locale = "es-CL"): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: style === "long" ? "long" : "short",
    day: "numeric",
    month: style === "long" ? "long" : "short",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Dia de la semana, numero y mes por separado (el orden de la fecha varia segun el idioma). */
export function dayParts(
  key: string,
  locale = "es-CL",
): { weekday: string; day: string; month: string } {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).formatToParts(new Date(Date.UTC(y, m - 1, d)));
  const get = (type: string) => parts.find((p) => p.type === type)?.value.replace(".", "") ?? "";
  return { weekday: get("weekday"), day: get("day"), month: get("month") };
}

export function fullWhen(iso: string, locale = "es-CL"): string {
  const at = new Date(iso);
  return `${dayLabel(chileDateKey(at), "long", locale)}, ${chileTime(at)} h`;
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return h * 60 + m;
};

export type SlotRange = { startsAt: Date; endsAt: Date };

/** Bloques consecutivos entre `start` y `end` para cada dia elegido de la semana dentro de [from, to]. */
export function generateSlots(input: {
  from: string;
  to: string;
  weekdays: number[];
  start: string;
  end: string;
  minutes: number;
}): SlotRange[] {
  const out: SlotRange[] = [];
  const days = new Set(input.weekdays);
  const first = toMinutes(input.start);
  const last = toMinutes(input.end);
  for (let key = input.from; key <= input.to; key = addDays(key, 1)) {
    if (!days.has(weekdayOf(key))) continue;
    for (let at = first; at + input.minutes <= last; at += input.minutes) {
      const hh = (n: number) =>
        `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
      out.push({
        startsAt: chileInstant(key, hh(at)),
        endsAt: chileInstant(key, hh(at + input.minutes)),
      });
    }
  }
  return out;
}
