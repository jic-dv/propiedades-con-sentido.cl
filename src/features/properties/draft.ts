// Borrador automatico del asistente de propiedades: se guarda en este dispositivo para que una recarga, un cierre
// de pagina o un corte de internet no borren lo escrito. Sin dependencias de servidor: se usa en el navegador.
import { emptyPayload, type PropertyPayload } from "./payload";

export const DRAFT_PREFIX = "pcs:property-draft:v1:";
/** Pasada una semana sin guardar, el borrador se descarta (no dejar datos de clientes indefinidamente). */
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type PropertyDraft = {
  payload: PropertyPayload;
  step: number;
  reached: number;
  savedAt: number;
  /** Id que tendra la propiedad nueva: reintentar el guardado nunca la duplica. */
  draftId: string;
  /** En edicion: los datos del servidor de los que partio. Si cambiaron, se avisa al recuperar. */
  base: string | null;
};

export type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/** Cada usuario y propiedad tiene su borrador: en un equipo compartido no se mezclan. */
export const draftKey = (userId: string, propertyId?: string) =>
  `${DRAFT_PREFIX}${userId}:${propertyId ?? "nueva"}`;

export function browserStorage(): DraftStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // Almacenamiento bloqueado por el navegador.
  }
}

/** Completa lo que falte con los valores por defecto: un borrador antiguo o dañado no rompe el formulario. */
function withDefaults(stored: unknown): PropertyPayload | null {
  if (!stored || typeof stored !== "object") return null;
  const s = stored as Partial<PropertyPayload>;
  if (!s.main || !s.characteristics || !s.location) return null;
  const base = emptyPayload();
  return {
    status: s.status ?? base.status,
    main: { ...base.main, ...s.main },
    characteristics: { ...base.characteristics, ...s.characteristics },
    location: { ...base.location, ...s.location },
  };
}

export function readDraft(
  storage: DraftStorage | null,
  key: string,
  now = Date.now(),
): PropertyDraft | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<PropertyDraft>;
    const payload = withDefaults(d.payload);
    if (!payload || typeof d.savedAt !== "number" || now - d.savedAt > DRAFT_TTL_MS) {
      storage.removeItem(key);
      return null;
    }
    const clamp = (n: unknown) => Math.min(3, Math.max(0, Number(n) || 0));
    return {
      payload,
      step: clamp(d.step),
      reached: Math.max(clamp(d.reached), clamp(d.step)),
      savedAt: d.savedAt,
      draftId: typeof d.draftId === "string" ? d.draftId : "",
      base: typeof d.base === "string" ? d.base : null,
    };
  } catch {
    return null;
  }
}

/** Devuelve false si el navegador no deja guardar (cuota llena o modo privado). */
export function writeDraft(
  storage: DraftStorage | null,
  key: string,
  draft: PropertyDraft,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function removeDraft(storage: DraftStorage | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // sin almacenamiento no hay nada que borrar
  }
}

/** Al cerrar sesion a proposito no se deja nada en el equipo. */
export function clearAllDrafts(storage: DraftStorage | null = browserStorage()): void {
  if (!storage) return;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k?.startsWith(DRAFT_PREFIX)) keys.push(k);
  }
  keys.forEach((k) => removeDraft(storage, k));
}

/** ¿La persona escribio algo que valga la pena conservar? */
export function hasContent(payload: PropertyPayload, initial: PropertyPayload): boolean {
  return JSON.stringify(payload) !== JSON.stringify(initial);
}
