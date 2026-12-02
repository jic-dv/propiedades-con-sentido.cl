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
}: {
  ok: boolean;
  message?: string;
  tone?: ToastTone;
  signal?: unknown;
}) {
  const { notify } = useToast();
  useEffect(() => {
    if (!message) return;
    notify({ tone: tone ?? (ok ? "success" : "error"), message });
  }, [message, ok, tone, signal, notify]);
  return null;
}
