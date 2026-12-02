"use server";

import { requirePermission } from "@/lib/auth/dal";

export type GeocodeResult = { lat: number; lng: number } | null;

/**
 * Busca un lugar de Chile en Nominatim (OpenStreetMap) para ubicar el punto en el mapa. Solo para usuarios
 * del panel, con consulta acotada y sin enviar ningun dato del usuario: solo el texto de la direccion.
 */
export async function geocodeAction(query: string): Promise<GeocodeResult> {
  await requirePermission("properties.create");
  const q = query.trim().slice(0, 240);
  if (q.length < 3) return null;
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "cl");
    url.searchParams.set("q", q);
    const res = await fetch(url, {
      headers: { "User-Agent": "PropiedadesConSentidoCRM/1.0", "Accept-Language": "es" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const first = Array.isArray(data)
      ? (data[0] as { lat?: string; lon?: string } | undefined)
      : null;
    const lat = Number(first?.lat);
    const lng = Number(first?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}
