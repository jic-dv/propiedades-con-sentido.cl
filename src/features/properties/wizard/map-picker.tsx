"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { LuLoaderCircle, LuLocateFixed } from "react-icons/lu";
import { geocodeAction } from "../geocode-action";

type Point = { lat: number; lng: number };

const CHILE_CENTER: Point = { lat: -33.45, lng: -70.65 };

/**
 * Mapa del asistente: el punto se mueve solo cuando cambian la comuna o la direccion (con una animacion de
 * caida) y tambien se puede arrastrar o tocar el mapa para afinarlo. Las coordenadas son privadas: solo las
 * ve el equipo en el CRM; la web publica muestra una zona aproximada.
 */
export default function MapPicker({
  query,
  value,
  onChange,
}: {
  /** Texto a buscar (calle, numero, comuna, region). Vacio = sin busqueda. */
  query: string;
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
          html: '<span class="pulse"></span><span class="pin"></span>',
          iconSize: [0, 0],
        }),
      }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      markerRef.current = marker;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = Math.max(map.getZoom(), 16);
    if (reduce) map.setView(latlng, zoom, { animate: false });
    else map.flyTo(latlng, zoom, { duration: 0.9 });
  }, [ready, value]);

  // Busca la direccion al escribir (con pausa para no consultar en cada tecla).
  useEffect(() => {
    const q = query.trim();
    if (!ready || q.length < 3 || q === lastQuery.current) return;
    const t = setTimeout(async () => {
      lastQuery.current = q;
      setBusy(true);
      setNotFound(false);
      const found = await geocodeAction(q).catch(() => null);
      setBusy(false);
      if (found) onChangeRef.current(found);
      else setNotFound(true);
    }, 900);
    return () => clearTimeout(t);
  }, [query, ready]);

  return (
    <div className="flex flex-col gap-2">
      <div className="border-line relative z-0 overflow-hidden rounded-2xl border">
        <div
          ref={box}
          role="region"
          aria-label="Mapa para ubicar la propiedad"
          className="bg-surface-2 h-72 w-full sm:h-96"
        />
        {busy ? (
          <p
            role="status"
            className="shadow-card absolute top-3 left-3 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium"
          >
            <LuLoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
            Buscando dirección
          </p>
        ) : null}
      </div>
      <p className="text-muted flex items-start gap-2 text-xs leading-relaxed">
        <LuLocateFixed aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {notFound
          ? "No encontramos esa dirección. Toca el mapa o arrastra el punto para ubicarla."
          : "Arrastra el punto o toca el mapa para afinar. La ubicación exacta es privada: en la web solo se muestra la zona."}
      </p>
    </div>
  );
}
