// Tutoriales del CRM. Los archivos viven en public/videos/crm/tutorial/<publico>, pero NO se sirven desde ahi: la
// ruta /panel/tutoriales/video/[id] los entrega solo a quien tiene permiso (ver access.ts).

export type Audience = "admin" | "ejecutivo";

export type Tutorial = {
  id: string;
  audience: Audience;
  number: number;
  title: string;
  description: string;
  /** Archivo dentro de la carpeta de su publico. Solo se lee lo que esta en esta lista (nunca un nombre que llegue por la URL). */
  file: string;
};

export const TUTORIAL_DIRS: Record<Audience, string> = {
  admin: "public/videos/crm/tutorial/admin",
  ejecutivo: "public/videos/crm/tutorial/ejecutivo",
};

export const AUDIENCE_LABEL: Record<Audience, string> = {
  admin: "Para administradores",
  ejecutivo: "Para ejecutivos",
};

/**
 * Quien puede ver cada grupo: el administrador es quien gestiona roles (el superadministrador lo tiene siempre);
 * el ejecutivo es quien gestiona propiedades o clientes propios. El administrador ve ambos grupos.
 */
export const AUDIENCE_PERMISSIONS: Record<Audience, readonly string[]> = {
  admin: ["roles.manage"],
  ejecutivo: ["properties.create", "clients.manage_own"],
};

/** Permisos con los que el menu muestra "Tutoriales" (basta uno). */
export const TUTORIAL_NAV_PERMISSIONS = [
  ...AUDIENCE_PERMISSIONS.admin,
  ...AUDIENCE_PERMISSIONS.ejecutivo,
];

const ADMIN: readonly Tutorial[] = [
  {
    id: "iniciar-sesion-y-dashboard",
    audience: "admin",
    number: 1,
    title: "Cómo iniciar sesión y el dashboard",
    description: "Ingresa al CRM, conoce el menú y entiende los indicadores del resumen.",
    file: "01-iniciar-sesion-y-dashboard.mp4",
  },
  {
    id: "crear-una-propiedad",
    audience: "admin",
    number: 2,
    title: "Crear una propiedad",
    description:
      "Paso a paso para publicar una propiedad: datos, características, ubicación y fotos.",
    file: "02-crear-una-propiedad.mp4",
  },
  {
    id: "solicitudes-de-contacto",
    audience: "admin",
    number: 3,
    title: "Solicitudes de contacto",
    description: "Revisa y responde los mensajes que llegan desde la web y el asistente.",
    file: "03-solicitudes-de-contacto.mp4",
  },
  {
    id: "agenda-de-visitas",
    audience: "admin",
    number: 4,
    title: "Agenda de visitas",
    description:
      "Publica horarios, confirma las reservas y gestiona las visitas de cada ejecutivo.",
    file: "04-agenda-de-visitas.mp4",
  },
  {
    id: "administracion-de-archivos",
    audience: "admin",
    number: 5,
    title: "Administración de archivos",
    description: "Organiza carpetas, links de interés y archivos de utilidad del equipo.",
    file: "05-administracion-de-archivos.mp4",
  },
  {
    id: "contenidos-de-la-pagina-web",
    audience: "admin",
    number: 6,
    title: "Contenidos de la página web",
    description: "Edita los textos y secciones de la web pública sin tocar código.",
    file: "06-contenidos-de-la-pagina-web.mp4",
  },
  {
    id: "gestion-del-equipo",
    audience: "admin",
    number: 7,
    title: "Gestión del equipo",
    description: "Elige quién aparece en la sección de equipo de la web: cargo, foto y comunas.",
    file: "07-gestion-del-equipo.mp4",
  },
  {
    id: "gestion-de-usuarios",
    audience: "admin",
    number: 8,
    title: "Gestión de usuarios",
    description: "Crea cuentas, activa o desactiva usuarios y asigna sus roles.",
    file: "08-gestion-de-usuarios.mp4",
  },
  {
    id: "gestion-de-roles",
    audience: "admin",
    number: 9,
    title: "Gestión de roles y permisos",
    description: "Define qué puede ver y hacer cada rol dentro del CRM.",
    file: "09-gestion-de-roles.mp4",
  },
  {
    id: "soporte-a-ejecutivos",
    audience: "admin",
    number: 10,
    title: "Soporte a ejecutivos",
    description: "Atiende las solicitudes de ayuda que envían los ejecutivos.",
    file: "10-soporte-a-ejecutivos.mp4",
  },
];

const EJECUTIVO: readonly Tutorial[] = [
  {
    id: "ejecutivo-dashboard",
    audience: "ejecutivo",
    number: 1,
    title: "Tu resumen (dashboard)",
    description: "Conoce tu panel: indicadores, solicitudes nuevas y accesos rápidos.",
    file: "01-dashboard.mp4",
  },
  {
    id: "ejecutivo-crear-una-propiedad",
    audience: "ejecutivo",
    number: 2,
    title: "Crear una propiedad",
    description:
      "Paso a paso para publicar una propiedad: datos, características, ubicación y fotos.",
    file: "02-crear-una-propiedad.mp4",
  },
  {
    id: "ejecutivo-solicitudes-de-contacto",
    audience: "ejecutivo",
    number: 3,
    title: "Solicitudes de contacto",
    description: "Revisa y responde los mensajes de tus clientes que llegan desde la web.",
    file: "03-solicitudes-de-contacto.mp4",
  },
  {
    id: "ejecutivo-crear-agenda-de-visitas",
    audience: "ejecutivo",
    number: 4,
    title: "Crear tu agenda de visitas",
    description: "Publica tus horarios para que los clientes reserven una visita.",
    file: "04-crear-agenda-de-visitas.mp4",
  },
  {
    id: "ejecutivo-recursos-de-utilidad",
    audience: "ejecutivo",
    number: 5,
    title: "Recursos de utilidad",
    description: "Encuentra los links de interés y los archivos de utilidad del equipo.",
    file: "05-recursos-de-utilidad.mp4",
  },
  {
    id: "ejecutivo-crear-una-solicitud-de-soporte",
    audience: "ejecutivo",
    number: 6,
    title: "Cómo crear una solicitud de soporte",
    description: "Pide ayuda al equipo de soporte cuando algo no funcione como esperas.",
    file: "06-crear-una-solicitud-de-soporte.mp4",
  },
];

/** Catalogo completo, en el orden en que se muestra al administrador (primero sus videos, luego los de ejecutivos). */
export const TUTORIALS: readonly Tutorial[] = [...ADMIN, ...EJECUTIVO];

export const tutorialById = (id: string) => TUTORIALS.find((t) => t.id === id) ?? null;
export const tutorialSrc = (id: string) => `/panel/tutoriales/video/${id}`;
