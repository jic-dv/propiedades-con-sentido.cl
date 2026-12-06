"use client";

import { useEffect, useId, useRef, useState } from "react";
import { clientEnv } from "@/lib/env/client";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("turnstile")), { once: true });
    if (!existing) {
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/** Los tokens de Turnstile son de un solo uso: `resetSignal` pide uno nuevo tras cada envio. */
export default function Turnstile({ resetSignal }: { resetSignal: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState("");
  const [failed, setFailed] = useState(false);
  const errorId = useId();

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
          // El widget normal mide 300px fijos: en pantallas angostas se usa el compacto.
          size: containerRef.current.clientWidth < 300 ? "compact" : "normal",
          callback: (t: string) => setToken(t),
          "expired-callback": () => setToken(""),
          "error-callback": () => setFailed(true),
        });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  useEffect(() => {
    if (widgetId.current) {
      setToken("");
      window.turnstile?.reset(widgetId.current);
    }
  }, [resetSignal]);

  return (
    <div>
      <div ref={containerRef} className="min-h-[65px] w-full max-w-full" />
      <input type="hidden" name="captchaToken" value={token} />
      {failed ? (
        <p id={errorId} role="alert" className="text-danger text-sm">
          No se pudo cargar la verificación. Recarga la página e inténtalo de nuevo.
        </p>
      ) : null}
    </div>
  );
}
