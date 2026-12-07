"use client";

import { useEffect, useState } from "react";
import AccountDropdown, { AccountInline, type AccountUser } from "./account-dropdown";

// Una sola consulta por carga de pagina aunque el menu se muestre dos veces (escritorio y movil).
let pending: Promise<AccountUser | null> | null = null;
function loadAccount(): Promise<AccountUser | null> {
  pending ??= fetch("/api/cuenta", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? (r.json() as Promise<AccountUser | null>) : null))
    .catch(() => null)
    .finally(() => {
      // Solo se comparte dentro de la misma carga: al navegar despues (o tras ingresar) se vuelve a consultar.
      setTimeout(() => (pending = null), 1000);
    });
  return pending;
}

/**
 * Menu de cuenta de la cabecera. La sesion se consulta desde el navegador: asi las paginas publicas no dependen
 * de cookies y se sirven estaticas (rapidas y cacheables). Mientras responde, se muestra el acceso de equipo.
 */
export default function AccountMenu({ variant }: { variant: "dropdown" | "inline" }) {
  const [user, setUser] = useState<AccountUser | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAccount().then((u) => {
      if (alive) setUser(u);
    });
    return () => {
      alive = false;
    };
  }, []);
  return variant === "inline" ? <AccountInline user={user} /> : <AccountDropdown user={user} />;
}
