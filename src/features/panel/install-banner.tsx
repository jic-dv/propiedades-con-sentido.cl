"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LuDownload, LuShare, LuX } from "react-icons/lu";

const DISMISSED_KEY = "pcs-install-dismissed";

// Evento de Chrome, Edge y Android: guarda la invitacion nativa para lanzarla desde nuestro boton.
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const noop = () => () => {};

/** iPhone y iPad no avisan que se puede instalar: ahi se explica el camino desde "Compartir". */
function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
}

function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Aviso superior para instalar el panel como app. Se puede cerrar y no vuelve a aparecer en ese navegador. */
export default function InstallBanner() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  // Se lee en el navegador (en el servidor nada se muestra): sin parpadeo ni desajuste de hidratacion.
  const eligible = useSyncExternalStore(
    noop,
    () => !isInstalled() && localStorage.getItem(DISMISSED_KEY) !== "1",
    () => false,
  );
  const ios = useSyncExternalStore(noop, isIos, () => false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setPrompt(null);
      setHidden(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!eligible || hidden || (!prompt && !ios)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setHidden(true);
  };

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") setHidden(true);
  };

  return (
    <div
      role="region"
      aria-label="Instalar la aplicación"
      className="bg-ink relative z-50 flex items-center gap-3 px-4 py-2 text-white print:hidden"
    >
      <Image
        src="/images/favicon/android-chrome-192x192.png"
        alt=""
        width={32}
        height={32}
        className="size-8 shrink-0 rounded-lg"
      />
      <p className="min-w-0 flex-1 text-sm leading-snug">
        <strong className="font-semibold">Instala la app de Propiedades con Sentido</strong>
        <span className="hidden text-white/80 sm:inline">
          {" "}
          ·{" "}
          {ios && !prompt
            ? "Entra más rápido desde el icono de tu dispositivo."
            : "Ábrela como un icono en tu dispositivo, sin buscarla en el navegador."}
        </span>
        {ios && !prompt ? (
          <span className="block text-xs text-white/80">
            Toca <LuShare aria-label="Compartir" className="inline size-3.5 align-text-bottom" /> y
            luego «Agregar a pantalla de inicio».
          </span>
        ) : null}
      </p>
      {prompt ? (
        <button
          type="button"
          onClick={install}
          className="text-ink inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold transition-colors hover:bg-white/90"
        >
          <LuDownload aria-hidden="true" className="size-4" />
          Instalar
        </button>
      ) : null}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Cerrar aviso de instalación"
        title="Cerrar"
        className="grid size-9 shrink-0 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        <LuX aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
