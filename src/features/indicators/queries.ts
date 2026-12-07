import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetch-timeout";

// UF y dolar observado desde mindicador.cl (datos del Banco Central de Chile). Se consulta en el servidor
// y se guarda unos minutos: el valor del dolar cambia durante el dia y el de la UF una vez al dia.

const indicator = z.object({ valor: z.number().positive(), fecha: z.string() });
const response = z.object({ uf: indicator, dolar: indicator });

export type Indicators = {
  uf: { value: number; date: string };
  dollar: { value: number; date: string };
};

const backup = z.object({
  status: z.literal("success"),
  data: z.object({ value: z.number().positive(), date: z.string() }),
});

async function fromMindicador(): Promise<Indicators> {
  const res = await fetchWithTimeout("https://mindicador.cl/api", 4000);
  if (!res.ok) throw new Error(`mindicador ${res.status}`);
  const data = response.parse(await res.json());
  return {
    uf: { value: data.uf.valor, date: data.uf.fecha },
    dollar: { value: data.dolar.valor, date: data.dolar.fecha },
  };
}

/** Respaldo cuando mindicador.cl no responde: mismos valores oficiales desde otra fuente. */
async function fromBoostr(): Promise<Indicators> {
  const get = async (name: "uf" | "dolar") => {
    const res = await fetchWithTimeout(
      `https://api.boostr.cl/economy/indicator/${name}.json`,
      4000,
    );
    if (!res.ok) throw new Error(`boostr ${res.status}`);
    return backup.parse(await res.json()).data;
  };
  const [uf, dollar] = await Promise.all([get("uf"), get("dolar")]);
  return { uf, dollar };
}

/** Lanza ante cualquier falla: asi un error nunca queda guardado en cache (solo se guardan respuestas buenas). */
async function fetchIndicators(): Promise<Indicators> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  try {
    return await fromMindicador();
  } catch {
    return await fromBoostr();
  }
}

export async function getIndicators(): Promise<Indicators | null> {
  try {
    return await fetchIndicators();
  } catch {
    // Ninguna fuente responde: la barra no muestra los valores y la proxima visita vuelve a intentarlo.
    return null;
  }
}
