import "server-only";

/**
 * fetch con tope de tiempo garantizado. Dentro de "use cache", durante el prerender del build, la senal de
 * AbortSignal.timeout no siempre corta la peticion: si la API externa no responde, el build esperaba hasta el
 * limite de 60 s y fallaba. La carrera con un temporizador propio corta igual y deja que el llamador use su respaldo.
 */
export async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`timeout ${ms}ms: ${url}`));
    }, ms);
  });
  try {
    return await Promise.race([fetch(url, { signal: controller.signal }), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
