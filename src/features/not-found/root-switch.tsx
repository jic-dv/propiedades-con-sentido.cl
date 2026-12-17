"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Una URL que no coincide con ninguna ruta se resuelve en el 404 raíz, que no pasa por los layouts del sitio ni
 * del panel. Aquí se elige la vista según la ruta pedida: el panel o la web pública (ya con su cabecera y pie).
 */
export default function RootSwitch({ panel, site }: { panel: ReactNode; site: ReactNode }) {
  const path = usePathname();
  return path === "/panel" || path.startsWith("/panel/") ? panel : site;
}
