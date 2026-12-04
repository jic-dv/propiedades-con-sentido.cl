"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useToast, type ToastTone } from "./toaster";

// Mensajes que llegan por `?mensaje=` tras una accion que redirige (eliminar, crear...).
const FLASH: Record<string, { tone: ToastTone; message: string }> = {
  "usuario-eliminado": { tone: "success", message: "Usuario eliminado." },
  "propiedad-eliminada": { tone: "success", message: "Propiedad eliminada." },
  "propiedad-creada": {
    tone: "success",
    message: "Propiedad creada. Ya puedes seguir con las fotos.",
  },
  "cliente-eliminado": { tone: "success", message: "Cliente eliminado." },
  "cliente-creado": { tone: "success", message: "Cliente creado." },
  "equipo-agregado": { tone: "success", message: "Ejecutivo agregado al equipo." },
  "equipo-retirado": { tone: "success", message: "Ejecutivo retirado del equipo." },
};

/** Muestra el aviso del parametro `mensaje` y lo quita de la URL para que no se repita al recargar. */
export default function FlashToast() {
  const params = useSearchParams();
  const { notify } = useToast();
  const key = params.get("mensaje");
  useEffect(() => {
    const flash = key ? FLASH[key] : undefined;
    if (!flash) return;
    notify({ ...flash, key: `flash-${key}` });
    const url = new URL(window.location.href);
    url.searchParams.delete("mensaje");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [key, notify]);
  return null;
}
