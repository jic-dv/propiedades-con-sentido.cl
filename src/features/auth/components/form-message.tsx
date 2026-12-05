"use client";

import { useEffect } from "react";
import { useToast, type ToastTone } from "@/shared/components/ui/toaster";

/**
 * Ya no dibuja un mensaje suelto en el formulario: lo muestra como aviso flotante (toast).
 * `signal` (normalmente el estado de la accion) hace que un mismo mensaje vuelva a avisar en un envio nuevo.
 */
export default function FormMessage({
  ok,
  message,
  tone,
  signal,
  link,
}: {
  ok: boolean;
  message?: string;
  tone?: ToastTone;
  signal?: unknown;
  link?: { label: string; href: string };
}) {
  const { notify } = useToast();
  useEffect(() => {
    if (!message) return;
    notify({ tone: tone ?? (ok ? "success" : "error"), message, link });
  }, [message, ok, tone, signal, link, notify]);
  return null;
}
