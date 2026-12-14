"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { PIN_HTML } from "@/shared/lib/map-pin";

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

/** Tarjeta de la propiedad sobre el pin. Se arma con nodos del DOM (nunca con HTML en texto). */
function buildCard(card: MapCard, closeLabel: string, onClose: () => void): HTMLElement {
  // Queda por encima del pin, que sigue marcando el punto; solo la tarjeta recibe clics.
  const root = el("div", "relative w-60 -translate-x-1/2 -translate-y-full pb-[4.25rem]");
  const body = el(
    "div",
    "border-line shadow-soft pointer-events-auto relative cursor-default overflow-hidden rounded-2xl border bg-white text-left",
  );
  const close = el(
    "button",
    "border-line text-ink hover:bg-ink absolute top-2 right-2 z-10 grid size-8 cursor-pointer place-items-center rounded-full border bg-white text-lg leading-none shadow-md transition-colors hover:text-white",
    "×",
  );
  close.type = "button";
  close.setAttribute("aria-label", closeLabel);
  close.addEventListener("click", onClose);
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
  // Sin foto, la "x" cae sobre el texto: se le deja sitio.
  if (!card.image) info.classList.add("pr-12");
  info.append(el("p", "font-display text-ink line-clamp-2 text-sm leading-snug", card.title));
  info.append(el("p", "text-muted truncate text-xs", card.place));
  const price = el("p", "text-ink mt-1 flex items-baseline gap-1.5");
  price.append(el("span", "text-base font-semibold tabular-nums", card.amount));
  price.append(el("span", "text-muted text-[0.65rem] font-bold tracking-wider", card.currency));
  info.append(price);
  body.append(info, close);
  root.append(body);
  // Punta de la tarjeta, sobre el punto exacto.
  root.append(
    el(
      "span",
      "border-line absolute bottom-[3.75rem] left-1/2 size-4 -translate-x-1/2 rotate-45 border-r border-b bg-white",
    ),
  );
  return root;
}

/** El pin, como boton: muestra u oculta la tarjeta. */
function buildPinButton(label: string, onToggle: () => void): HTMLButtonElement {
  const button = el(
    "button",
    "pointer-events-auto block h-[52px] w-10 -translate-x-1/2 -translate-y-full cursor-pointer drop-shadow-md transition-[filter] hover:brightness-110",
  );
  button.type = "button";
  button.innerHTML = PIN_HTML;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onToggle);
  return button;
}

/**
 * Mapa de OpenStreetMap con la propiedad marcada con un pin y su tarjeta. La tarjeta se cierra (con la "x" o
 * tocando el mapa) para ver el punto exacto, y el pin la vuelve a abrir. Carga la libreria y las teselas solo cuando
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
      const view = L.map(container, { scrollWheelZoom: false, zoomControl: true }).setView(
        [lat, lng],
        15,
      );
      map = view;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(view);

      const marker = (html: HTMLElement, zIndexOffset: number) => {
        // Los clics sobre la tarjeta o el pin no llegan al mapa (que cierra la tarjeta).
        L.DomEvent.disableClickPropagation(html);
        return L.marker([lat, lng], {
          interactive: false,
          keyboard: false,
          zIndexOffset,
          icon: L.divIcon({ className: "pcs-pin", html, iconSize: [0, 0], iconAnchor: [0, 0] }),
        });
      };
      let open = false;
      const show = (next: boolean, animate = true) => {
        if (next === open) return;
        open = next;
        if (next) cardMarker.addTo(view);
        else cardMarker.remove();
        pin.setAttribute("aria-expanded", String(next));
        // Abierta, el centro sube para que quepa la tarjeta; cerrada, el punto queda al medio.
        const center = view.project([lat, lng]).add([0, next ? -130 : 0]);
        view.panTo(view.unproject(center), { animate });
      };
      const cardMarker = marker(
        buildCard(card, t("Cerrar"), () => show(false)),
        0,
      );
      const pin = buildPinButton(t("Ver datos de la propiedad"), () => show(!open));
      marker(pin, 1000).addTo(view);
      view.on("click", () => show(false));
      show(true, false);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [near, lat, lng, card, t]);

  return (
    <div
      ref={box}
      role="region"
      aria-label={t("Mapa con la ubicación de {title}", { title: card.title })}
      className="border-line bg-surface-2 relative z-0 h-[22rem] overflow-hidden rounded-3xl border sm:h-[26rem]"
    />
  );
}
