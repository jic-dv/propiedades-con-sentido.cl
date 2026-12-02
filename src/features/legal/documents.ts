import { LEGAL_ENTITY as E } from "./entity";

export type LegalSection = { id: string; heading: string; paragraphs?: string[]; items?: string[] };
export type LegalDocument = { title: string; intro: string; sections: LegalSection[] };

// BORRADOR redactado por el equipo tecnico a partir de lo que el sistema realmente hace con los datos.
// No es asesoria legal: debe revisarlo y aprobarlo un abogado (Ley 19.628 y Ley 21.719) antes de publicar.

export const PRIVACY: LegalDocument = {
  title: "Política de privacidad",
  intro:
    "Explicamos qué datos personales tratamos en este sitio, para qué, con quién los compartimos y cómo puedes ejercer tus derechos.",
  sections: [
    {
      id: "responsable",
      heading: "1. Quién es el responsable",
      paragraphs: [
        `El responsable del tratamiento es ${E.name}, RUT ${E.rut}, con domicilio en ${E.address}. Para consultas sobre privacidad escribe a ${E.privacyEmail}.`,
      ],
    },
    {
      id: "datos",
      heading: "2. Qué datos tratamos",
      items: [
        "Formulario de contacto: nombre, correo, teléfono (opcional), mensaje y la propiedad por la que consultas.",
        "Cuentas de corredores: nombre, apellido, correo, contraseña (guardada de forma cifrada por nuestro proveedor de autenticación) y la versión de estos textos que aceptaste, con su fecha.",
        "Datos técnicos: información de sesión necesaria para mantener tu acceso y registros de seguridad de nuestros proveedores (por ejemplo, dirección IP).",
      ],
    },
    {
      id: "finalidades",
      heading: "3. Para qué los usamos y con qué fundamento",
      items: [
        "Responder tu consulta y ponerte en contacto con el corredor a cargo de la propiedad. Fundamento: tu consentimiento, que das al enviar el formulario y puedes retirar cuando quieras.",
        "Administrar las cuentas de corredores y su acceso al panel. Fundamento: la relación con el corredor y nuestro interés legítimo en la seguridad del sistema.",
        "Proteger el sitio frente a abusos (captcha y registros de seguridad). Fundamento: interés legítimo.",
      ],
      paragraphs: ["No usamos tus datos para publicidad ni los vendemos."],
    },
    {
      id: "destinatarios",
      heading: "4. Con quién los compartimos",
      items: [
        "El corredor asignado a tu consulta, que verá tus datos de contacto y tu mensaje.",
        "Proveedores que nos prestan servicios técnicos: Supabase (base de datos y autenticación), Cloudflare (verificación anti-bots y almacenamiento de imágenes) y nuestro proveedor de hosting <PROVEEDOR_DE_HOSTING>.",
        "Autoridades, cuando la ley lo exija.",
      ],
    },
    {
      id: "transferencias",
      heading: "5. Transferencias internacionales",
      paragraphs: [
        "Nuestros proveedores pueden tratar datos en servidores fuera de Chile. Elegimos proveedores con medidas de seguridad contractuales y técnicas. Región de la base de datos: <REGION_DE_LA_BASE_DE_DATOS>.",
      ],
    },
    {
      id: "plazos",
      heading: "6. Cuánto tiempo los conservamos",
      paragraphs: [
        `Conservamos los datos de contacto mientras sea necesario para atender tu consulta y, como máximo, ${E.retention}. Los datos de cuentas de corredores se conservan mientras la cuenta esté activa. Luego se eliminan o se anonimizan, salvo que la ley exija conservarlos.`,
      ],
    },
    {
      id: "derechos",
      heading: "7. Tus derechos",
      paragraphs: [
        "Puedes solicitar el acceso a tus datos, su rectificación, supresión, oposición a su tratamiento, portabilidad y bloqueo temporal.",
        `Para ejercerlos escribe a ${E.privacyEmail} indicando el correo con el que nos contactaste. Responderemos dentro de ${E.responseDays}. Si consideras que no atendimos bien tu solicitud, puedes reclamar ante la autoridad de protección de datos personales.`,
      ],
    },
    {
      id: "cookies",
      heading: "8. Cookies y tecnologías similares",
      paragraphs: [
        "Usamos únicamente cookies esenciales: la de sesión que mantiene el acceso de los corredores al panel. No usamos cookies de publicidad ni de análisis.",
        "El formulario de contacto y el acceso al panel cargan la verificación anti-bots de Cloudflare (Turnstile), que puede usar recursos del navegador para distinguir personas de programas automáticos.",
      ],
    },
    {
      id: "seguridad",
      heading: "9. Seguridad",
      paragraphs: [
        "Aplicamos controles de acceso por rol, cifrado en tránsito y registros de actividad. Ningún sistema es infalible; si ocurriera un incidente que afecte tus datos, actuaremos conforme a la ley.",
      ],
    },
    {
      id: "cambios",
      heading: "10. Cambios en esta política",
      paragraphs: [
        "Si cambiamos esta política publicaremos la nueva versión en esta página con su identificador. Cuando el cambio sea relevante, volveremos a pedir tu aceptación.",
      ],
    },
  ],
};

export const TERMS: LegalDocument = {
  title: "Términos y condiciones",
  intro: "Reglas para usar este sitio y las cuentas de corredores.",
  sections: [
    {
      id: "objeto",
      heading: "1. Objeto y aceptación",
      paragraphs: [
        `Este sitio, operado por ${E.name} (RUT ${E.rut}), muestra propiedades en venta y arriendo y permite contactar a nuestros corredores. Al usarlo o al crear una cuenta aceptas estos términos y la política de privacidad.`,
      ],
    },
    {
      id: "uso",
      heading: "2. Uso del sitio",
      items: [
        "La información de las propiedades (precios, superficies, disponibilidad e imágenes) es referencial y puede cambiar sin aviso. No constituye una oferta vinculante.",
        "Debes usar el sitio de buena fe, sin intentar acceder a áreas restringidas, automatizar consultas masivas ni afectar su funcionamiento.",
        "Al enviar el formulario de contacto declaras que los datos que entregas son tuyos o que tienes derecho a usarlos.",
      ],
    },
    {
      id: "cuentas",
      heading: "3. Cuentas de corredores",
      items: [
        "El registro requiere aprobación de un administrador, que puede rechazar, deshabilitar o eliminar cuentas.",
        "Eres responsable de mantener la confidencialidad de tu contraseña y de la actividad realizada con tu cuenta.",
        "Debes publicar solo información veraz y actualizada de las propiedades que gestionas.",
      ],
    },
    {
      id: "contenido",
      heading: "4. Contenido publicado por corredores",
      paragraphs: [
        "Quien publica una propiedad declara tener derecho a usar y mostrar sus textos e imágenes, y nos autoriza a exhibirlos en este sitio mientras la publicación esté activa. Podemos retirar contenido que sea falso, ilícito o infrinja derechos de terceros.",
      ],
    },
    {
      id: "propiedad-intelectual",
      heading: "5. Propiedad intelectual",
      paragraphs: [
        "El diseño, marca y código del sitio pertenecen a su titular o a sus licenciantes. No puedes copiarlos ni reutilizarlos sin autorización.",
      ],
    },
    {
      id: "responsabilidad",
      heading: "6. Limitación de responsabilidad",
      paragraphs: ["<CLAUSULA_DE_LIMITACION_DE_RESPONSABILIDAD: a definir por el abogado>"],
    },
    {
      id: "cambios",
      heading: "7. Cambios en estos términos",
      paragraphs: [
        "Podemos actualizar estos términos. Publicaremos la nueva versión en esta página con su identificador y, si el cambio es relevante, pediremos tu aceptación nuevamente.",
      ],
    },
    {
      id: "ley",
      heading: "8. Ley aplicable y contacto",
      paragraphs: [
        `Estos términos se rigen por las leyes de Chile. Cualquier controversia se someterá a los tribunales de ${E.city}. Contacto: ${E.privacyEmail}.`,
      ],
    },
  ],
};
