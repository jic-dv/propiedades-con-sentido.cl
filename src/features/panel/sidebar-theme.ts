import type { CSSProperties } from "react";

// Colores del menu lateral. El texto se elige por contraste (>= 4.5:1 medido): sobre los colores de marca
// va azul noche, no blanco, porque el blanco no alcanza (azul 3.5:1, verde 3.0:1, naranja 2.6:1).
export const SIDEBAR_THEMES = [
  { key: "azul", label: "Azul", bg: "#008ce9", fg: "#04112b", lift: "255 255 255 / 0.22" },
  { key: "verde", label: "Verde", bg: "#47a83e", fg: "#04112b", lift: "255 255 255 / 0.22" },
  { key: "fucsia", label: "Fucsia", bg: "#ed2690", fg: "#04112b", lift: "255 255 255 / 0.22" },
  { key: "naranja", label: "Naranja", bg: "#f3821d", fg: "#04112b", lift: "255 255 255 / 0.22" },
  {
    key: "grafito",
    label: "Gris oscuro",
    bg: "#374151",
    fg: "#ffffff",
    lift: "255 255 255 / 0.12",
  },
] as const;

export type SidebarThemeKey = (typeof SIDEBAR_THEMES)[number]["key"];
export const DEFAULT_SIDEBAR_THEME: SidebarThemeKey = "azul";
export const SIDEBAR_COOKIE = "pcs-sidebar-theme";

export function parseSidebarTheme(value: string | undefined | null): SidebarThemeKey {
  return SIDEBAR_THEMES.find((t) => t.key === value)?.key ?? DEFAULT_SIDEBAR_THEME;
}

/** Variables CSS del menu: fondo, texto, y velos translucidos para hover, tarjetas y lineas. */
export function sidebarStyle(key: SidebarThemeKey): CSSProperties {
  const t = SIDEBAR_THEMES.find((x) => x.key === key) ?? SIDEBAR_THEMES[0];
  return {
    "--sb-bg": t.bg,
    "--sb-fg": t.fg,
    "--sb-soft": `rgb(${t.lift})`,
    "--sb-soft-2": `rgb(${t.lift.replace(/0\.\d+$/, (a) => String(Math.min(0.4, Number(a) * 1.6)))})`,
    "--sb-line": `color-mix(in srgb, ${t.fg} 28%, transparent)`,
  } as CSSProperties;
}
