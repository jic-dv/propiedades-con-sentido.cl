// Tutoriales del CRM (administradores y ejecutivos). Los videos viven en Cloudinary (cuenta ehp26llz) y se reproducen directo
// desde ahí, igual en desarrollo y en producción. Para cambiar uno, se sube a Cloudinary y se ajusta su publicId.

const CLOUDINARY = "https://res.cloudinary.com/ehp26llz/video/upload";

export type Audience = "admin" | "ejecutivo";

export type Tutorial = {
  id: string;
  audience: Audience;
  number: number;
  title: string;
  description: string;
  /** Identificador del video en Cloudinary (el `public_id` del enlace del reproductor). */
  publicId: string;
};

export const AUDIENCE_LABEL: Record<Audience, string> = {
  admin: "Para administradores",
  ejecutivo: "Para ejecutivos",
};

/**
 * Quién puede ver cada grupo (basta un permiso): los de administración, solo quien gestiona roles
 * (administrador y superadministrador); los de ejecutivos, quien gestiona propiedades o clientes.
 */
export const AUDIENCE_PERMISSIONS: Record<Audience, readonly string[]> = {
  admin: ["roles.manage"],
  ejecutivo: ["properties.create", "clients.manage_own"],
};

type Entry = Omit<Tutorial, "number" | "audience">;

const ADMIN: readonly Entry[] = [
  {
    id: "iniciar-sesion-y-dashboard",
    title: "¿Cómo iniciar sesión y leer el resumen?",
    description: "Ingresa al CRM, conoce el menú y entiende los indicadores del resumen.",
    publicId: "Video_01_-_Como_iniciar_sesion_y_dashboard",
  },
  {
    id: "admin-crear-una-propiedad",
    title: "¿Cómo crear una propiedad?",
    description: "Publica una propiedad paso a paso: datos, características, ubicación y fotos.",
    publicId: "Video_02_-_Crear_una_propiedad",
  },
  {
    id: "admin-solicitudes-de-contacto",
    title: "¿Cómo gestionar las solicitudes de contacto?",
    description: "Revisa y responde los mensajes que llegan desde la web y el asistente.",
    publicId: "Video_03_-_Solicitudes_de_contacto",
  },
  {
    id: "admin-agenda-de-visitas",
    title: "¿Cómo administrar la agenda de visitas?",
    description: "Publica horarios, confirma reservas y gestiona las visitas de cada ejecutivo.",
    publicId: "Video_04_-_Agrenda_de_visitas",
  },
  {
    id: "administracion-de-archivos",
    title: "¿Cómo administrar los archivos?",
    description: "Organiza carpetas, links de interés y archivos de utilidad del equipo.",
    publicId: "Video_05_-_Administracion_de_archivo",
  },
  {
    id: "contenidos-de-la-pagina-web",
    title: "¿Cómo editar el contenido de la web?",
    description: "Cambia los textos y secciones de la web pública sin tocar código.",
    publicId: "Video_06_-_Administracion_de_contenido_pagina_web",
  },
  {
    id: "gestion-del-equipo",
    title: "¿Cómo gestionar el equipo en la web?",
    description: "Elige quién aparece en la sección de equipo: cargo, foto y comunas.",
    publicId: "Video_07_-_Gestion_del_equipo",
  },
  {
    id: "gestion-de-usuarios",
    title: "¿Cómo gestionar los usuarios?",
    description: "Crea cuentas, activa o desactiva usuarios y asigna sus roles.",
    publicId: "Video_08-Gestion_de_usuarios",
  },
  {
    id: "gestion-de-roles",
    title: "¿Cómo configurar roles y permisos?",
    description: "Define qué puede ver y hacer cada rol dentro del CRM.",
    publicId: "Video_9_-_Gestion_de_roles",
  },
  {
    id: "soporte-a-ejecutivos",
    title: "¿Cómo dar soporte a los ejecutivos?",
    description: "Atiende las solicitudes de ayuda que envían los ejecutivos.",
    publicId: "Video_10_-_Soporte_a_ejecutivos",
  },
];

const EJECUTIVO: readonly Entry[] = [
  {
    id: "dashboard",
    title: "¿Cómo funciona tu resumen?",
    description: "Conoce tus indicadores, las solicitudes nuevas y los accesos rápidos del panel.",
    publicId: "Dashboard",
  },
  {
    id: "crear-una-propiedad",
    title: "¿Cómo crear una propiedad?",
    description: "Publica una propiedad paso a paso: datos, características, ubicación y fotos.",
    publicId: "Crear_una_Propiedad",
  },
  {
    id: "solicitudes-de-contacto",
    title: "¿Cómo atender las solicitudes de contacto?",
    description: "Revisa y responde los mensajes de tus clientes que llegan desde la web.",
    publicId: "Solicitudes_de_contacto",
  },
  {
    id: "crear-agenda-de-visitas",
    title: "¿Cómo crear tu agenda de visitas?",
    description: "Publica tus horarios para que los clientes reserven una visita.",
    publicId: "Crear_agenda_de_visitas",
  },
  {
    id: "recursos-de-utilidad",
    title: "¿Dónde encuentro los recursos de utilidad?",
    description: "Accede a los links de interés y a los archivos de apoyo del equipo.",
    publicId: "Recursos_de_utilidad",
  },
  {
    id: "solicitud-de-soporte",
    title: "¿Cómo pedir ayuda a soporte?",
    description: "Crea una solicitud de soporte cuando algo no funcione como esperas.",
    publicId: "Como_crear_una_solicitud_de_soporte",
  },
];

const numbered = (audience: Audience, list: readonly Entry[]): Tutorial[] =>
  list.map((t, i) => ({ ...t, audience, number: i + 1 }));

/** Catálogo completo, en el orden en que lo ve el administrador. */
export const TUTORIALS: readonly Tutorial[] = [
  ...numbered("admin", ADMIN),
  ...numbered("ejecutivo", EJECUTIVO),
];

/** Archivo MP4 (H.264) para el reproductor. */
export const tutorialSrc = (t: Tutorial) => `${CLOUDINARY}/${t.publicId}.mp4`;
/** Portada: un cuadro del segundo 2, reducida. */
export const tutorialPoster = (t: Tutorial) =>
  `${CLOUDINARY}/so_2,c_limit,w_1280,q_auto/${t.publicId}.jpg`;
