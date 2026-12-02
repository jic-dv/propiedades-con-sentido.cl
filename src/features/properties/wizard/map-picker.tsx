"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { LuLoaderCircle, LuLocateFixed } from "react-icons/lu";
import { geocodeAction, type GeocodeCandidate } from "../geocode-action";

type Point = { lat: number; lng: number };

const PIN_HTML =
  '<svg class="pin" width="40" height="52" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 51C20 51 3 31.5 3 19.5 3 10 10.6 2.5 20 2.5S37 10 37 19.5C37 31.5 20 51 20 51Z" fill="#1d2b6b" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="19.5" r="6.5" fill="#fff"/></svg>';

const CHILE_CENTER: Point = { lat: -33.45, lng: -70.65 };

/**
 * Mapa del asistente: el punto se mueve solo cuando cambian la comuna o la direccion (con una animacion de
 * caida) y tambien se puede arrastrar o tocar el mapa para afinarlo. Las coordenadas son privadas: solo las
 * ve el equipo en el CRM; la web publica muestra una zona aproximada.
 */
export default function MapPicker({
  candidates,
  value,
  onChange,
}: {
  /** Lugares a buscar, del mas especifico al mas amplio (direccion, referencia, comuna, region). Vacio = sin busqueda. */
  candidates: GeocodeCandidate[];
  value: Point | null;
  onChange: (point: Point | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const onChangeRef = useRef(onChange);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const lastQuery = useRef("");
  const zoomRef = useRef(16);
  const key = candidates.map((c) => c.q).join("|");
  const candidatesRef = useRef(candidates);
  useEffect(() => {
    candidatesRef.current = candidates;
  });

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Crea el mapa una sola vez.
  useEffect(() => {
    const container = box.current;
    if (!container) return;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !box.current) return;
      leaflet.current = L;
      const map = L.map(container, { scrollWheelZoom: false }).setView(
        [CHILE_CENTER.lat, CHILE_CENTER.lng],
        5,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(map);
      map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      mapRef.current = map;
      setReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Dibuja o mueve el marcador cuando cambia el punto.
  useEffect(() => {
    const L = leaflet.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const latlng: [number, number] = [value.lat, value.lng];
    if (markerRef.current) {
      markerRef.current.setLatLng(latlng);
    } else {
      const marker = L.marker(latlng, {
        draggable: true,
        keyboard: false,
        icon: L.divIcon({
          className: "pcs-picker-pin",
          html: PIN_HTML,
          iconSize: [40, 52],
          iconAnchor: [20, 52],
        }),
      }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      markerRef.current = marker;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = zoomRef.current;
    if (reduce) map.setView(latlng, zoom, { animate: false });
    else map.flyTo(latlng, zoom, { duration: 0.9 });
  }, [ready, value]);

  // Busca el lugar al elegir region o comuna o al escribir la direccion (con pausa para no consultar en cada tecla).
  useEffect(() => {
    if (!ready || !key || key === lastQuery.current) return;
    const t = setTimeout(async () => {
      lastQuery.current = key;
      setBusy(true);
      setNotFound(false);
      const found = await geocodeAction(candidatesRef.current).catch(() => null);
      setBusy(false);
      if (found) {
        zoomRef.current = found.zoom;
        onChangeRef.current({ lat: found.lat, lng: found.lng });
      } else setNotFound(true);
    }, 700);
    return () => clearTimeout(t);
  }, [key, ready]);

  return (
    <div className="flex flex-col gap-2">
      <div className="border-line relative z-0 overflow-hidden rounded-2xl border">
        <div
          ref={box}
          role="region"
          aria-label="Mapa para ubicar la propiedad"
          className="bg-surface-2 h-72 w-full sm:h-96"
        />
        {!value && !busy ? (
          <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] rounded-xl bg-white/95 px-3 py-2 text-center text-xs font-medium shadow-md">
            Elige región y comuna, o toca el mapa para poner el punto.
          </p>
        ) : null}
        {busy ? (
          <p
            role="status"
            className="shadow-card absolute top-3 left-3 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium"
          >
            <LuLoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
            Ubicando en el mapa
          </p>
        ) : null}
      </div>
      <p className="text-muted flex items-start gap-2 text-xs leading-relaxed">
        <LuLocateFixed aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {notFound
          ? "No pudimos ubicar ese lugar. Toca el mapa para poner el punto."
          : "Arrastra el punto o toca el mapa para afinar. La ubicación exacta es privada: en la web solo se muestra la zona."}
      </p>
    </div>
  );
}
