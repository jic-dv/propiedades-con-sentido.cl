// Telefonos en formato internacional (E.164): "+" + codigo de pais + numero, solo digitos. Es lo que se guarda y
// lo que se usa para llamar o abrir WhatsApp. Chile es el pais por defecto.

export type Country = { code: string; name: string; dial: string };

export const DEFAULT_COUNTRY = "CL";

// Los mas comunes para esta web; Chile primero. Los prefijos mas largos se resuelven antes que los cortos.
export const COUNTRIES: Country[] = [
  { code: "CL", name: "Chile", dial: "56" },
  { code: "AR", name: "Argentina", dial: "54" },
  { code: "PE", name: "Perú", dial: "51" },
  { code: "CO", name: "Colombia", dial: "57" },
  { code: "MX", name: "México", dial: "52" },
  { code: "BR", name: "Brasil", dial: "55" },
  { code: "UY", name: "Uruguay", dial: "598" },
  { code: "PY", name: "Paraguay", dial: "595" },
  { code: "BO", name: "Bolivia", dial: "591" },
  { code: "EC", name: "Ecuador", dial: "593" },
  { code: "VE", name: "Venezuela", dial: "58" },
  { code: "US", name: "Estados Unidos", dial: "1" },
  { code: "ES", name: "España", dial: "34" },
  { code: "IT", name: "Italia", dial: "39" },
  { code: "FR", name: "Francia", dial: "33" },
  { code: "DE", name: "Alemania", dial: "49" },
  { code: "GB", name: "Reino Unido", dial: "44" },
];

export const countryByCode = (code: string): Country =>
  COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0]!;

export const PHONE_HINT = "Ejemplo: +56 9 1234 5678";

export type PhoneResult = { ok: true; e164: string } | { ok: false; error: string };

const digitsOf = (v: string) => v.replace(/\D/g, "");

/** Valida el numero nacional de un pais y lo devuelve en E.164. Chile: 9 digitos, el primero entre 2 y 9. */
export function normalizePhone(dial: string, national: string): PhoneResult {
  let d = digitsOf(national);
  // Si la persona pego el numero con el codigo de pais, se descuenta.
  if (d.startsWith(dial) && d.length > (dial === "56" ? 9 : 10)) d = d.slice(dial.length);
  d = d.replace(/^0+/, "");
  if (dial === "56") {
    if (!/^[2-9]\d{8}$/.test(d)) {
      return { ok: false, error: "En Chile el número lleva 9 dígitos (ej. 9 1234 5678)" };
    }
  } else if (d.length < 6 || d.length > 12 || dial.length + d.length > 15) {
    return { ok: false, error: "Ingresa un número válido para ese país" };
  }
  return { ok: true, e164: `+${dial}${d}` };
}

/** Separa un E.164 (o un texto con "+") en codigo de pais y numero. */
export function splitPhone(value: string): { dial: string; national: string } | null {
  const digits = digitsOf(value);
  if (!value.trim().startsWith("+") || digits.length < 8) return null;
  const match = [...COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => digits.startsWith(c.dial));
  if (!match) return null;
  return { dial: match.dial, national: digits.slice(match.dial.length) };
}

/** Interpreta lo que llega del formulario: debe ser "+" y digitos. Devuelve E.164 o el motivo del error. */
export function parsePhone(value: string): PhoneResult {
  const parts = splitPhone(value);
  if (!parts) return { ok: false, error: `Teléfono no válido. ${PHONE_HINT}` };
  return normalizePhone(parts.dial, parts.national);
}

/** Numero nacional con espacios para leerlo mejor mientras se escribe (9 1234 5678). */
export function formatNational(dial: string, national: string): string {
  const d = digitsOf(national).slice(0, dial === "56" ? 9 : 12);
  if (dial === "56") {
    return [d.slice(0, 1), d.slice(1, 5), d.slice(5, 9)].filter(Boolean).join(" ");
  }
  return d.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
}

/** "+56 9 1234 5678" para mostrar en pantalla. */
export function formatPhoneDisplay(e164: string | null | undefined): string {
  if (!e164) return "";
  const parts = splitPhone(e164);
  if (!parts) return e164;
  return `+${parts.dial} ${formatNational(parts.dial, parts.national)}`;
}

/** Solo digitos con codigo de pais, para `wa.me/` y `tel:`. */
export function phoneDigits(value: string | null | undefined): string {
  return digitsOf(value ?? "");
}
