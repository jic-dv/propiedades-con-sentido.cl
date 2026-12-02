"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useToast } from "@/shared/components/ui/toaster";

const EVERY_MS = 20_000;

/**
 * Mantiene el panel al dia: pide datos nuevos cada 20 segundos y al volver a la pestana, y avisa con un
 * toast cuando llega una solicitud nueva (ademas del punto rojo del menu).
 */
export default function AutoRefresh({ pending }: { pending: number }) {
  const router = useRouter();
  const { notify } = useToast();
  const last = useRef(pending);

  useEffect(() => {
    if (pending > last.current) {
      notify({
        tone: "success",
        title: "Nueva solicitud",
        message:
          pending - last.current === 1
            ? "Llegó una solicitud de contacto."
            : `Llegaron ${pending - last.current} solicitudes de contacto.`,
        key: `new-request-${pending}`,
      });
    }
    last.current = pending;
  }, [pending, notify]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = window.setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);

  return null;
}
