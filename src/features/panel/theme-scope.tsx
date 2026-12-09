"use client";

import type { ReactNode } from "react";
import { sidebarStyle, type SidebarThemeKey } from "./sidebar-theme";
import { useSidebarTheme } from "./use-sidebar-theme";

/**
 * Envuelve todo el panel con las variables de color del tema elegido (--sb-bg, --sb-fg...). Asi el color del
 * menu lateral tambien llega al contenido, por ejemplo al borde de las fotos de las propiedades.
 */
export default function PanelThemeScope({
  initial,
  className,
  children,
}: {
  initial: SidebarThemeKey;
  className?: string;
  children: ReactNode;
}) {
  const [theme] = useSidebarTheme(initial);
  return (
    <div style={sidebarStyle(theme)} className={className}>
      {children}
    </div>
  );
}
