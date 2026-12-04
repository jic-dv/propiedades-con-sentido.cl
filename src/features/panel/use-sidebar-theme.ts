"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SIDEBAR_COOKIE, parseSidebarTheme, type SidebarThemeKey } from "./sidebar-theme";

const EVENT = "pcs-sidebar-theme-change";

function readCookie(): string {
  const m = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE}=([^;]*)`));
  return parseSidebarTheme(m?.[1]);
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** Tema del menu: la cookie lo recuerda por navegador y el servidor lo lee para pintar sin parpadeo. */
export function useSidebarTheme(
  initial: SidebarThemeKey,
): [SidebarThemeKey, (k: SidebarThemeKey) => void] {
  const theme = useSyncExternalStore(subscribe, readCookie, () => initial) as SidebarThemeKey;
  const set = useCallback((key: SidebarThemeKey) => {
    document.cookie = `${SIDEBAR_COOKIE}=${key}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [theme, set];
}
