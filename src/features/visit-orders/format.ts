// Formato de fechas y horas de la orden de visita. Las fechas viajan como "YYYY-MM-DD" y se muestran en español:
// "Martes 8 de Diciembre de 2026".

const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-08" -> "Martes 8 de Diciembre de 2026" (sin depender de la zona horaria del equipo). */
export function longDate(iso: string): string {
  if (!ISO_DATE.test(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1) return "";
  return `${WEEKDAYS[date.getUTCDay()]} ${d} de ${MONTHS[m - 1]} de ${y}`;
}

/** "12:30:00" o "12:30" -> "12:30". */
export function shortTime(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "";
}

/** Direccion en una sola linea: "Alvarez de Toledo 730 B". */
export function addressLine(p: {
  address: string | null;
  address_number: string | null;
  address_letter: string | null;
}): string {
  return [p.address, [p.address_number, p.address_letter].filter(Boolean).join("")]
    .filter(Boolean)
    .join(" ");
}
