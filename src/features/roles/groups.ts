export const PERMISSION_GROUP_LABEL: Record<string, string> = {
  properties: "Propiedades",
  clients: "Clientes",
  users: "Usuarios",
  roles: "Roles",
  cms: "Contenidos de la web",
  support: "Soporte",
  activity: "Actividad",
  dashboard: "Estadísticas",
  drive: "Archivos (Drive)",
};

export function groupPermissions<T extends { key: string }>(permissions: T[]) {
  const groups = new Map<string, T[]>();
  for (const p of permissions) {
    const prefix = p.key.split(".")[0] ?? p.key;
    groups.set(prefix, [...(groups.get(prefix) ?? []), p]);
  }
  return [...groups.entries()].map(([prefix, items]) => ({
    prefix,
    label: PERMISSION_GROUP_LABEL[prefix] ?? prefix,
    items,
  }));
}
