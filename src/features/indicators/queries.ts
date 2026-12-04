import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";

// UF y dolar observado desde mindicador.cl (datos del Banco Central de Chile). Se consulta en el servidor
// y se guarda unos minutos: el valor del dolar cambia durante el dia y el de la UF una vez al dia.

const indicator = z.object({ valor: z.number().positive(), fecha: z.string() });
const response = z.object({ uf: indicator, dolar: indicator });

export type Indicators = {
  uf: { value: number; date: string };
  dollar: { value: number; date: string };
};

export async function getIndicators(): Promise<Indicators | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  try {
    const res = await fetch("https://mindicador.cl/api", {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = response.parse(await res.json());
    return {
      uf: { value: data.uf.valor, date: data.uf.fecha },
      dollar: { value: data.dolar.valor, date: data.dolar.fecha },
    };
  } catch {
    // Sin conexion o formato inesperado: la barra simplemente no muestra los valores.
    return null;
  }
}
