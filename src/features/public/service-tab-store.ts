// Pestana activa de la seccion Administracion / Inversiones. Vive fuera del componente para que los
// enlaces "/#inversiones" (menu, franja del hero, asistente) puedan elegirla antes de desplazarse.

export const SERVICE_TABS = ["administracion", "inversiones"] as const;
export type ServiceTab = (typeof SERVICE_TABS)[number];

export function isServiceTab(id: string): id is ServiceTab {
  return (SERVICE_TABS as readonly string[]).includes(id);
}

let current: ServiceTab = "administracion";
const listeners = new Set<() => void>();

export function setServiceTab(tab: ServiceTab) {
  if (tab === current) return;
  current = tab;
  listeners.forEach((l) => l());
}

export function getServiceTab(): ServiceTab {
  return current;
}

export function getServerServiceTab(): ServiceTab {
  return "administracion";
}

function fromHash() {
  const id = window.location.hash.slice(1);
  if (isServiceTab(id)) setServiceTab(id);
}

export function subscribeServiceTab(listener: () => void) {
  listeners.add(listener);
  // Entrar directo a /#inversiones abre esa pestana.
  fromHash();
  window.addEventListener("hashchange", fromHash);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", fromHash);
  };
}
