export type NavItem = {
  href: string;
  label: string;
  /** Basta con tener uno de estos permisos. Sin permisos: visible para todo usuario activo. */
  anyOf?: string[];
  /** Agrupacion desplegable del menu. Sin grupo: enlace suelto. */
  group?: string;
};

/** Orden de los desplegables en el menu; un enlace suelto se ubica segun su posicion en NAV_ITEMS. */
export const NAV_GROUPS = ["Gestión", "Sitio web", "Administración"] as const;

// Solo se listan paginas que existen. El menu es comodidad de UI: cada pagina y
// accion vuelve a verificar el permiso en el servidor.
export const NAV_ITEMS: NavItem[] = [
  { href: "/panel", label: "Resumen" },
  {
    href: "/panel/propiedades",
    group: "Gestión",
    label: "Propiedades",
    anyOf: ["properties.create", "properties.manage_all"],
  },
  {
    href: "/panel/clientes",
    group: "Gestión",
    label: "Clientes",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  {
    href: "/panel/solicitudes-contacto",
    group: "Gestión",
    label: "Solicitudes de contacto",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  {
    href: "/panel/agenda-visitas",
    group: "Gestión",
    label: "Agenda de visitas",
    anyOf: ["clients.manage_own", "clients.manage_all"],
  },
  {
    href: "/panel/archivos",
    label: "Archivos",
    group: "Gestión",
    anyOf: ["drive.read"],
  },
  { href: "/panel/contenidos", group: "Sitio web", label: "Contenidos", anyOf: ["cms.manage"] },
  { href: "/panel/usuarios", group: "Administración", label: "Usuarios", anyOf: ["users.read"] },
  { href: "/panel/equipo", group: "Sitio web", label: "Equipo", anyOf: ["users.manage"] },
  {
    href: "/panel/roles",
    group: "Administración",
    label: "Roles y permisos",
    anyOf: ["roles.manage"],
  },
  { href: "/panel/soporte", label: "Soporte", anyOf: ["support.create", "support.manage"] },
  // Siempre al final: videos de capacitacion; cada rol ve los suyos (ver features/tutorials/videos.ts).
  {
    href: "/panel/tutoriales",
    label: "Tutoriales",
    anyOf: ["roles.manage", "properties.create", "clients.manage_own"],
  },
];
