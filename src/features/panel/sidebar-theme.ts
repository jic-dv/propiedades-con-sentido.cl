import type { CSSProperties } from "react";

// Colores del menu lateral. Verde, fucsia y naranja llevan texto blanco por decision de marca (no alcanza 4.5:1);
// azul y gris claro conservan azul noche, que si contrasta. En los de texto blanco el velo de hover es oscuro.
export const SIDEBAR_THEMES = [
  { key: "azul", label: "Azul", bg: "#008ce9", fg: "#04112b", lift: "255 255 255 / 0.22" },
  { key: "verde", label: "Verde", bg: "#47a83e", fg: "#ffffff", lift: "0 0 0 / 0.14" },
  { key: "fucsia", label: "Fucsia", bg: "#ed2690", fg: "#ffffff", lift: "0 0 0 / 0.14" },
  { key: "gris", label: "Gris claro", bg: "#9ca3af", fg: "#04112b", lift: "255 255 255 / 0.28" },
  { key: "naranja", label: "Naranja", bg: "#f3821d", fg: "#ffffff", lift: "0 0 0 / 0.14" },
  {
    key: "grafito",
    label: "Gris oscuro",
    bg: "#374151",
    fg: "#ffffff",
    lift: "255 255 255 / 0.12",
  },
  { key: "carbon", label: "Carbón", bg: "#1f2937", fg: "#ffffff", lift: "255 255 255 / 0.1" },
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
