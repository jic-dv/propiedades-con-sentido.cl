"use server";

import { requirePermission } from "@/lib/auth/dal";

export type GeocodeCandidate = { q: string; zoom: number };
export type GeocodeResult = { lat: number; lng: number; zoom: number } | null;

async function search(q: string): Promise<{ lat: number; lng: number } | null> {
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
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    return null;
  }
}

/**
 * Ubica un lugar de Chile en Nominatim (OpenStreetMap). Recibe candidatos de mas a menos especificos
 * (direccion, referencia, comuna, region) y devuelve el primero que se encuentra, con el zoom que le
 * corresponde: asi siempre hay un punto, aunque sea de la comuna o de la region. Solo para usuarios del
 * panel y sin enviar mas datos que el texto del lugar.
 */
export async function geocodeAction(candidates: GeocodeCandidate[]): Promise<GeocodeResult> {
  await requirePermission("properties.create");
  for (const c of candidates.slice(0, 4)) {
    const q = String(c.q ?? "")
      .trim()
      .slice(0, 240);
    if (q.length < 3) continue;
    const found = await search(q);
    if (found)
      return { ...found, zoom: Math.min(19, Math.max(4, Math.round(Number(c.zoom) || 12))) };
  }
  return null;
}

/** Partes de la dirección del punto elegido en el mapa. */
export type ReverseResult = {
  road: string | null;
  houseNumber: string | null;
} | null;

/** Calle y número que Nominatim conoce en esas coordenadas, para armar la dirección completa. */
export async function reverseGeocodeAction(lat: number, lng: number): Promise<ReverseResult> {
  await requirePermission("properties.create");
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("zoom", "18");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    const res = await fetch(url, {
      headers: { "User-Agent": "PropiedadesConSentidoCRM/1.0", "Accept-Language": "es" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { address?: { road?: unknown; house_number?: unknown } };
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
    return { road: str(data.address?.road), houseNumber: str(data.address?.house_number) };
  } catch {
    return null;
  }
}
