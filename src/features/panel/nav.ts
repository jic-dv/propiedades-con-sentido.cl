export type NavItem = {
  href: string;
  label: string;
  /** Basta con tener uno de estos permisos. Sin permisos: visible para todo usuario activo. */
  anyOf?: string[];
};

// Solo se listan paginas que existen. El menu es comodidad de UI: cada pagina y
// accion vuelve a verificar el permiso en el servidor.
export const NAV_ITEMS: NavItem[] = [
  { href: "/panel", label: "Resumen" },
  {
    href: "/panel/propiedades",
    label: "Propiedades",
    anyOf: ["properties.create", "properties.manage_all"],
  },
  {
    href: "/panel/clientes",
    label: "Clientes",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  {
    href: "/panel/solicitudes-contacto",
    label: "Solicitudes de contacto",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  {
    href: "/panel/agenda-visitas",
    label: "Agenda de visitas",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  { href: "/panel/contenidos", label: "Contenidos", anyOf: ["cms.manage"] },
  { href: "/panel/actividad", label: "Actividad" },
  { href: "/panel/usuarios", label: "Usuarios", anyOf: ["users.read"] },
  { href: "/panel/equipo", label: "Equipo", anyOf: ["users.manage"] },
  { href: "/panel/roles", label: "Roles y permisos", anyOf: ["roles.manage"] },
  { href: "/panel/soporte", label: "Soporte", anyOf: ["support.create", "support.manage"] },
];
