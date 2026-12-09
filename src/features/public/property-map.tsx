"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

export type MapCard = {
  title: string;
  place: string;
  operation: string;
  /** Monto ya formateado (ej. "$ 54.000.000") y su moneda. */
  amount: string;
  currency: string;
  image: string | null;
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Marcador con forma de tarjeta de la propiedad. Se arma con nodos del DOM (nunca con HTML en texto). */
function buildPin(card: MapCard): HTMLElement {
  const root = el("div", "relative w-60 -translate-x-1/2 -translate-y-full pb-3");
  const body = el(
    "div",
    "border-line shadow-soft overflow-hidden rounded-2xl border bg-white text-left",
  );
  if (card.image) {
    const wrap = el("div", "relative w-full overflow-hidden bg-surface-2");
    // Medidas en linea: los estilos de Leaflet para imagenes dentro de marcadores no deben alterarlas.
    wrap.style.height = "96px";
    const img = el("img", "absolute inset-0");
    img.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;display:block;";
    img.src = card.image;
    img.alt = "";
    img.loading = "lazy";
    wrap.append(img);
    wrap.append(
      el(
        "span",
        "bg-accent absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold text-white",
        card.operation,
      ),
    );
    body.append(wrap);
  }
  const info = el("div", "flex flex-col gap-1 p-3");
  info.append(el("p", "font-display text-ink line-clamp-2 text-sm leading-snug", card.title));
  info.append(el("p", "text-muted truncate text-xs", card.place));
  const price = el("p", "text-ink mt-1 flex items-baseline gap-1.5");
  price.append(el("span", "text-base font-semibold tabular-nums", card.amount));
  price.append(el("span", "text-muted text-[0.65rem] font-bold tracking-wider", card.currency));
  info.append(price);
  body.append(info);
  root.append(body);
  // Punta de la tarjeta, sobre el punto exacto.
  root.append(
    el(
      "span",
      "border-line absolute bottom-0.5 left-1/2 size-4 -translate-x-1/2 rotate-45 border-r border-b bg-white",
    ),
  );
  return root;
}

/**
 * Mapa de OpenStreetMap con la propiedad marcada como tarjeta. Carga la libreria y las teselas solo cuando
 * el mapa esta por entrar en pantalla; la rueda del mouse no lo acerca para no atrapar el scroll de la pagina.
 */
export default function PropertyMap({
  lat,
  lng,
  card,
}: {
  lat: number;
  lng: number;
  card: MapCard;
}) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !box.current) return;
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    const container = box.current;

    import("leaflet").then((L) => {
      if (cancelled) return;
      map = L.map(container, { scrollWheelZoom: false, zoomControl: true }).setView([lat, lng], 15);
      // La tarjeta se dibuja por encima del punto: se baja el centro para que quepa entera.
      map.panBy([0, -110], { animate: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(map);
      L.marker([lat, lng], {
        keyboard: false,
        icon: L.divIcon({
          className: "pcs-pin",
          html: buildPin(card),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      }).addTo(map);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [near, lat, lng, card]);

  return (
    <div
      ref={box}
      role="region"
      aria-label={t("Mapa con la ubicación de {title}", { title: card.title })}
      className="border-line bg-surface-2 relative z-0 h-[22rem] overflow-hidden rounded-3xl border sm:h-[26rem]"
    />
  );
}
