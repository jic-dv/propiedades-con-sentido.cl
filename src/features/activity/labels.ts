const LABELS: Record<string, string> = {
  "properties.insert": "creó la propiedad",
  "properties.update": "cambió el estado de la propiedad",
  "properties.delete": "eliminó la propiedad",
  "clients.insert": "registró un cliente",
  "clients.update": "eliminó un cliente",
  "clients.delete": "eliminó definitivamente un cliente",
  "cms_sections.insert": "creó un contenido",
  "cms_sections.update": "editó un contenido",
  "cms_sections.delete": "eliminó un contenido",
  "profiles.update": "cambió el estado de una cuenta",
};

export function activityLabel(action: string): string {
  return LABELS[action] ?? action;
}

// Enlace a la entidad si existe una pagina de detalle.
export function entityHref(action: string, entityType: string, id: string | null): string | null {
  // Entidades eliminadas (fisica o logicamente) ya no tienen pagina de detalle.
  if (!id || action.endsWith(".delete") || action === "clients.update") return null;
  if (entityType === "properties") return `/panel/propiedades/${id}`;
  if (entityType === "clients") return `/panel/clientes/${id}`;
  if (entityType === "profiles") return `/panel/usuarios/${id}`;
  return null;
}
