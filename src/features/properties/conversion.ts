import type { Currency } from "./constants";

/** Valores del dia: pesos por 1 UF y pesos por 1 USD (null si no se pudo obtener). */
export type Rates = { uf: number; usd: number | null };

export type Converted = { clp: number; uf: number; usd: number | null };

/**
 * Lleva un precio a pesos, UF y dolares con los valores del dia. Devuelve null si falta el valor
 * necesario (por ejemplo, un precio en USD sin cotizacion del dolar): es mejor no mostrar una cifra que inventarla.
 */
export function convertPrice(price: number, currency: Currency, rates: Rates): Converted | null {
  if (!(rates.uf > 0)) return null;
  const usdRate = rates.usd && rates.usd > 0 ? rates.usd : null;

  let clp: number;
  if (currency === "CLP") clp = price;
  else if (currency === "UF") clp = price * rates.uf;
  else if (usdRate) clp = price * usdRate;
  else return null;

  return {
    clp: Math.round(clp),
    uf: Math.round((clp / rates.uf) * 100) / 100,
    usd: usdRate ? Math.round((clp / usdRate) * 100) / 100 : null,
  };
}
