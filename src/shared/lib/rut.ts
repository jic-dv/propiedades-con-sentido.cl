// RUT chileno: cuerpo de hasta 8 digitos y un digito verificador (0-9 o K), con puntos y guion al mostrarlo.
// El RUT no se guarda en ninguna parte: se escribe al emitir un documento y vive solo en pantalla.

const MAX_LENGTH = 9; // 8 digitos del cuerpo + digito verificador

/** Deja solo digitos y una K final (en mayuscula): cualquier otro caracter se descarta. */
export function cleanRut(raw: string): string {
  const t = raw.toUpperCase().replace(/[^0-9K]/g, "");
  // La K solo puede ser el digito verificador, es decir, el ultimo caracter.
  const body = t.slice(0, -1).replace(/K/g, "");
  const last = t.slice(-1);
  return `${body}${last}`.slice(0, MAX_LENGTH);
}

/** Da formato mientras se escribe: "189189478" -> "18.918.947-8". */
export function formatRut(raw: string): string {
  const c = cleanRut(raw);
  if (c.length <= 1) return c;
  const body = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${body}-${c.slice(-1)}`;
}

/** Digito verificador de un cuerpo numerico (modulo 11). */
export function rutCheckDigit(body: string): string {
  let sum = 0;
  let factor = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const dv = 11 - (sum % 11);
  return dv === 11 ? "0" : dv === 10 ? "K" : String(dv);
}

/** Un RUT completo es valido si tiene entre 7 y 8 digitos de cuerpo y su digito verificador coincide. */
export function isValidRut(raw: string): boolean {
  const c = cleanRut(raw);
  if (c.length < 8) return false;
  const body = c.slice(0, -1);
  return /^\d{7,8}$/.test(body) && rutCheckDigit(body) === c.slice(-1);
}
