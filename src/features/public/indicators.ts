import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetch-timeout";
import type { Rates } from "@/features/properties/conversion";

// Indicadores economicos del dia desde mindicador.cl (API publica y gratuita, datos del Banco Central).
// Se piden en el servidor y se guardan en cache por minutos: la ficha muestra el valor vigente sin
// que el navegador llame a un tercero (que ademas exigiria abrir la CSP y compartiria la IP del visitante).

const API = "https://mindicador.cl/api";

const indicator = z.object({ valor: z.number().positive(), fecha: z.string() });
const schema = z.object({ uf: indicator, dolar: indicator.optional() });

export type Indicators = Rates & {
  /** Fecha del valor de la UF (ISO). */
  ufDate: string;
};

/** Valores del dia o null si la API no responde: la web sigue mostrando el precio publicado. */
export async function getIndicators(): Promise<Indicators | null> {
  "use cache";
  // UF y dolar cambian una vez al dia: con horas basta y la ficha no se regenera cada minuto.
  cacheLife("hours");
  try {
    const res = await fetchWithTimeout(API, 5000);
    if (!res.ok) return null;
    const data = schema.safeParse(await res.json());
    if (!data.success) return null;
    return {
      uf: data.data.uf.valor,
      usd: data.data.dolar?.valor ?? null,
      ufDate: data.data.uf.fecha,
    };
  } catch {
    return null;
  }
}
