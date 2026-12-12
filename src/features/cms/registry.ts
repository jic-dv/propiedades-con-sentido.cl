import { VIDEO_PROVIDERS, VIDEO_URL_MAX } from "./video";

// Estructura de los contenidos de la web. Vive en codigo: la landing sabe que secciones y campos existen;
// el panel solo edita los textos. Los valores por defecto se usan mientras no haya contenido guardado.

export type FieldType = "text" | "textarea" | "url" | "video" | "image";
export type FieldDef = {
  key: string;
  label: string;
  type: FieldType;
  max: number;
  hint?: string;
  /** Campos que van juntos en el panel (un video: enlace, título y portada). */
  group?: number;
};
export type SectionDef = {
  key: string;
  label: string;
  description: string;
  fields: FieldDef[];
  defaults: Record<string, string>;
};
export type PageDef = { key: string; label: string; sections: SectionDef[] };

export const LOCALES = ["es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

type ServicePageDefaults = {
  title: string;
  intro: string;
  includes: string[];
  /** Entre cuatro y seis pasos. */
  steps: [string, string][];
};

// Servicios destacados del home (administracion, inversiones): misma estructura, contenido propio.
// Las claves de pagina se mantienen para conservar el contenido ya guardado.
function servicePage(key: string, label: string, d: ServicePageDefaults): PageDef {
  return {
    key,
    label,
    sections: [
      {
        key: "hero",
        label: "Presentación",
        description: "Título y presentación del servicio en el home.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "intro", label: "Introducción", type: "textarea", max: 400 },
        ],
        defaults: { title: d.title, intro: d.intro },
      },
      {
        key: "includes",
        label: "Qué incluye",
        description: "Lista de lo que incluye el servicio. Uno por línea.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 80 },
          { key: "items", label: "Elementos (uno por línea)", type: "textarea", max: 800 },
        ],
        defaults: { title: "Qué incluye", items: d.includes.join("\n") },
      },
      {
        key: "steps",
        label: "Cómo trabajamos",
        description:
          "Hasta seis pasos del proceso; los que queden vacíos no se muestran. Cada punto toma un color del logo.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 80 },
          ...[1, 2, 3, 4, 5, 6].flatMap((n) => [
            { key: `s${n}_title`, label: `Paso ${n}: título`, type: "text" as const, max: 60 },
            { key: `s${n}_text`, label: `Paso ${n}: texto`, type: "textarea" as const, max: 220 },
          ]),
        ],
        defaults: {
          title: "Cómo trabajamos",
          s1_title: d.steps[0]![0],
          s1_text: d.steps[0]![1],
          s2_title: d.steps[1]![0],
          s2_text: d.steps[1]![1],
          s3_title: d.steps[2]![0],
          s3_text: d.steps[2]![1],
          s4_title: d.steps[3]![0],
          s4_text: d.steps[3]![1],
          s5_title: d.steps[4]?.[0] ?? "",
          s5_text: d.steps[4]?.[1] ?? "",
          s6_title: d.steps[5]?.[0] ?? "",
          s6_text: d.steps[5]?.[1] ?? "",
        },
      },
    ],
  };
}

export const CMS_PAGES: PageDef[] = [
  {
    key: "inicio",
    label: "Página de inicio",
    sections: [
      {
        key: "seo",
        label: "Título y descripción (SEO)",
        description: "Lo que aparece en Google y al compartir el enlace.",
        fields: [
          {
            key: "title",
            label: "Título",
            type: "text",
            max: 65,
            hint: "Entre 30 y 65 caracteres. Si es más corto, se completa con «Corredora de propiedades en Chile».",
          },
          {
            key: "description",
            label: "Descripción",
            type: "textarea",
            max: 320,
            hint: "Entre 120 y 320 caracteres. Si es más corta, se completa con un texto sobre la corredora.",
          },
        ],
        defaults: {
          title: "Propiedades con Sentido | Corredora de propiedades en Chile",
          description:
            "Corredora boutique: venta, arriendo, administración y asesoría inmobiliaria con atención personalizada. Casas, departamentos y oficinas en Santiago y todo Chile.",
        },
      },
      {
        key: "hero",
        label: "Portada",
        description:
          "Lo primero que se ve al entrar. La barra | del título separa la segunda línea, en cursiva y subrayada.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "subtitle", label: "Subtítulo", type: "textarea", max: 300 },
          { key: "cta_label", label: "Botón principal: texto", type: "text", max: 40 },
          {
            key: "cta_href",
            label: "Botón principal: destino",
            type: "url",
            max: 200,
            hint: "Ruta interna (/propiedades) o https://...",
          },
          { key: "secondary_label", label: "Botón secundario: texto", type: "text", max: 40 },
          { key: "secondary_href", label: "Botón secundario: destino", type: "url", max: 200 },
        ],
        defaults: {
          title: "Tu próxima decisión inmobiliaria | merece sentido.",
          subtitle: "Te acompañamos con claridad, experiencia y compromiso\nen cada etapa.",
          cta_label: "Conversemos sobre tu propiedad",
          cta_href: "/#contacto",
          secondary_label: "Busco una propiedad",
          secondary_href: "/#propiedades",
        },
      },
      {
        key: "properties",
        label: "Propiedades",
        description: "Encabezado de la sección donde se listan las propiedades publicadas.",
        fields: [
          { key: "eyebrow", label: "Etiqueta superior", type: "text", max: 40 },
          { key: "title", label: "Título", type: "text", max: 80 },
          {
            key: "highlight",
            label: "Título: parte destacada",
            type: "text",
            max: 60,
            hint: "Va en cursiva a continuación del título.",
          },
          { key: "intro", label: "Introducción", type: "textarea", max: 300 },
        ],
        defaults: {
          eyebrow: "Propiedades",
          title: "Encuentra tu",
          highlight: "próxima propiedad",
          intro:
            "Propiedades en venta y arriendo seleccionadas por nuestro equipo. Busca por comuna o característica y afina por superficie, dormitorios, precio y más.",
        },
      },
      {
        key: "services",
        label: "Servicios",
        description:
          "Qué hace la corredora: hasta ocho servicios con un texto corto cada uno; los que queden vacíos no se muestran.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "intro", label: "Introducción", type: "textarea", max: 300 },
          ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [
            { key: `s${n}_title`, label: `Servicio ${n}: título`, type: "text" as const, max: 60 },
            {
              key: `s${n}_text`,
              label: `Servicio ${n}: texto`,
              type: "textarea" as const,
              max: 220,
            },
          ]),
        ],
        defaults: {
          title: "Cómo te acompañamos",
          intro: "Asesoría cercana y profesional en cada etapa de tu operación inmobiliaria.",
          s1_title: "Venta de propiedades",
          s1_text:
            "Te acompañamos en todo el proceso de venta, con información clara en cada paso.",
          s2_title: "Arriendo de propiedades",
          s2_text: "Encontramos al arrendatario adecuado y cuidamos que todo quede en orden.",
          s3_title: "Administración de arriendos",
          s3_text: "Nos hacemos cargo de la gestión de tu arriendo para que tú no te preocupes.",
          s4_title: "Asesoría para inversionistas",
          s4_text: "Te orientamos para que tomes decisiones de inversión informadas.",
          s5_title: "Acompañamiento en operaciones inmobiliarias",
          s5_text: "Estamos contigo antes, durante y después de la firma.",
          s6_title: "Aseo profundo",
          s6_text:
            "Nos preocupamos de que tu propiedad quede impecable, ya sea para venderla o al terminar un arriendo.",
          s7_title: "Pintura y renovación de espacios",
          s7_text:
            "Cuando un arrendatario se va, dejamos la propiedad lista para entregarla en perfectas condiciones.",
          s8_title: "Remodelación",
          s8_text:
            "Remodelamos casas, departamentos, oficinas y locales comerciales para que ganen valor.",
        },
      },
      {
        key: "about",
        label: "Nosotros",
        description: "Presentación de la corredora, junto a su foto.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "name", label: "Nombre", type: "text", max: 80 },
          { key: "role", label: "Cargo", type: "text", max: 80 },
          { key: "body", label: "Texto", type: "textarea", max: 3000 },
        ],
        defaults: {
          title: "Una marca boutique. Un equipo que te acompaña.",
          name: "Marcela Espinoza",
          role: "Directorio ejecutivo - Corredora Boutique de Propiedades con Sentido",
          body: "Más de 13 años de experiencia en corretaje inmobiliario.\n\nSomos una corredora boutique con atención personalizada, experiencia y un equipo de asesores que te acompaña para que recibas información clara y tomes buenas decisiones.",
        },
      },
      {
        key: "value_prop",
        label: "Propuesta de valor",
        description: "Por qué elegir la corredora: seis razones con un texto corto cada una.",
        fields: [
          { key: "eyebrow", label: "Etiqueta superior", type: "text", max: 40 },
          { key: "title", label: "Título", type: "text", max: 80 },
          { key: "intro", label: "Introducción", type: "textarea", max: 300 },
          ...[1, 2, 3, 4, 5, 6].flatMap((n) => [
            { key: `p${n}_title`, label: `Razón ${n}: título`, type: "text" as const, max: 60 },
            { key: `p${n}_text`, label: `Razón ${n}: texto`, type: "textarea" as const, max: 220 },
          ]),
        ],
        defaults: {
          eyebrow: "Propuesta de valor",
          title: "¿Por qué Propiedades con Sentido?",
          intro:
            "No solo gestionamos propiedades: creamos experiencias inmobiliarias con propósito, centradas en ti y en tu proyecto de vida.",
          p1_title: "Atención personal garantizada",
          p1_text:
            "Te atiende una persona de nuestro equipo, encabezado por Marcela. Sin call centers: tú llamas y te respondemos.",
          p2_title: "Cupos limitados, mejor servicio",
          p2_text:
            "No tomamos todos los clientes disponibles. Seleccionamos para garantizar excelencia real en cada caso.",
          p3_title: "Sin costos ocultos",
          p3_text:
            "Comisiones claras desde el inicio. Sin sorpresas ni cargos adicionales: transparencia total.",
          p4_title: "Red de contactos exclusiva",
          p4_text:
            "Acceso a propiedades fuera del mercado público, compradores calificados y vendedores serios.",
          p5_title: "Resultado o no cobro",
          p5_text:
            "Nuestro éxito está vinculado al tuyo. Trabajamos con seriedad y compromiso total hasta el cierre.",
          p6_title: "Acompañamiento post cierre",
          p6_text:
            "La relación no termina en la firma. Somos tu referente inmobiliario de confianza para siempre.",
        },
      },
      {
        key: "vision",
        label: "Visión de mercado",
        description: "La visión de la corredora y sus tres pilares.",
        fields: [
          { key: "eyebrow", label: "Etiqueta superior", type: "text", max: 40 },
          { key: "statement", label: "Visión", type: "textarea", max: 200 },
          ...[1, 2, 3].flatMap((n) => [
            { key: `v${n}_title`, label: `Pilar ${n}: título`, type: "text" as const, max: 60 },
            { key: `v${n}_text`, label: `Pilar ${n}: texto`, type: "textarea" as const, max: 220 },
          ]),
        ],
        defaults: {
          eyebrow: "Nuestra visión de mercado",
          statement: "Ser una corredora boutique líder, marcando la diferencia en cada operación.",
          v1_title: "Confianza absoluta",
          v1_text:
            "Asesoría siempre alineada a tus intereses. Te decimos la verdad, aunque no sea lo que querías escuchar.",
          v2_title: "Integridad intachable",
          v2_text:
            "Contratos transparentes, sin letra chica. Información completa y honesta en cada etapa del proceso.",
          v3_title: "Alto estándar profesional",
          v3_text:
            "Más de 13 años de trayectoria. Cada operación con el mismo rigor y excelencia que la primera.",
        },
      },
      {
        key: "team",
        label: "Nuestro equipo",
        description:
          "Encabezado de la sección con los ejecutivos verificados. Quién aparece se administra en Equipo.",
        fields: [
          { key: "eyebrow", label: "Etiqueta superior", type: "text", max: 40 },
          { key: "title", label: "Título", type: "text", max: 80 },
          { key: "intro", label: "Introducción", type: "textarea", max: 300 },
        ],
        defaults: {
          eyebrow: "Equipo",
          title: "Nuestro equipo",
          intro: "Profesionales que te acompañan en tus decisiones inmobiliarias.",
        },
      },
      {
        key: "values",
        label: "Valores",
        description: "Lo que guía a la corredora. Uno por línea.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 80 },
          { key: "statement", label: "Frase de la marca", type: "textarea", max: 300 },
          { key: "items", label: "Valores (uno por línea)", type: "textarea", max: 300 },
        ],
        defaults: {
          title: "Lo que nos guía",
          statement:
            "Una experiencia inmobiliaria donde recibes asesoría profesional, información clara y acompañamiento durante todo el proceso.",
          items: "Claridad\nTransparencia\nConfianza\nOrden\nCompromiso",
        },
      },
      {
        key: "contact",
        label: "Contacto",
        description: "Datos de contacto visibles en la web.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "body", label: "Texto", type: "textarea", max: 1000 },
          { key: "email", label: "Correo", type: "text", max: 120 },
          {
            key: "email_cc",
            label: "Correo en copia",
            type: "text",
            max: 120,
            hint: "Se agrega en copia cuando alguien escribe desde el botón de correo.",
          },
          {
            key: "phone",
            label: "Teléfono y WhatsApp",
            type: "text",
            max: 30,
            hint: "Con código de país, por ejemplo +56 9 1234 5678. Se usa también para WhatsApp.",
          },
          { key: "address", label: "Dirección", type: "text", max: 200 },
          { key: "form_title", label: "Formulario: título", type: "text", max: 60 },
          { key: "form_text", label: "Formulario: texto", type: "textarea", max: 200 },
        ],
        defaults: {
          form_title: "Escríbenos",
          form_text: "Completa el formulario y te contactamos a la brevedad.",
          title: "Conversemos",
          body: "Cuéntanos qué necesitas: vender, arrendar, encontrar tu próxima propiedad o invertir.",
          email: "contacto@propiedadesconsentido.cl",
          email_cc: "propiedadesconsentido@gmail.com",
          phone: "+56 9 4227 6410",
          address: "",
        },
      },
    ],
  },
  {
    key: "asistente",
    label: "Asistente virtual",
    sections: [
      {
        key: "faq",
        label: "Preguntas frecuentes",
        description:
          "Lo que responde el asistente del botón flotante. Responde comparando la consulta con las preguntas y palabras clave.",
        fields: [
          { key: "greeting", label: "Saludo inicial", type: "textarea", max: 300 },
          { key: "fallback", label: "Respuesta cuando no entiende", type: "textarea", max: 300 },
          ...[1, 2, 3, 4, 5, 6].flatMap((n) => [
            { key: `q${n}`, label: `Pregunta ${n}`, type: "text" as const, max: 120 },
            { key: `a${n}`, label: `Respuesta ${n}`, type: "textarea" as const, max: 600 },
            {
              key: `k${n}`,
              label: `Palabras clave ${n}`,
              type: "text" as const,
              max: 200,
              hint: "Separadas por espacios. Ayudan a reconocer la pregunta.",
            },
            { key: `l${n}`, label: `Enlace ${n}`, type: "url" as const, max: 200 },
          ]),
        ],
        defaults: {
          greeting: "¡Hola! Soy el asistente de Propiedades con Sentido. ¿En qué te puedo ayudar?",
          fallback:
            "No tengo una respuesta para eso, pero nuestro equipo sí. Déjanos tu consulta en el formulario de contacto y te responderemos a la brevedad.",
          q1: "¿Qué servicios ofrecen?",
          a1: "Te acompañamos en la venta y el arriendo de propiedades, la administración de arriendos, la asesoría para inversionistas y el acompañamiento en operaciones inmobiliarias.",
          k1: "servicios ofrecen hacen trabajan",
          l1: "/#servicios",
          q2: "Quiero vender o arrendar mi propiedad",
          a2: "Te acompañamos de principio a fin y te explicamos cada paso con claridad. Déjanos tus datos en el formulario de contacto y te llamamos.",
          k2: "vender venta arrendar arriendo publicar tasar mi propiedad",
          l2: "/#contacto",
          q3: "Busco una propiedad",
          a3: "En la sección de propiedades puedes buscar por comuna o característica y filtrar por operación, tipo, precio, dormitorios y superficie. Si no encuentras lo que buscas, escríbenos.",
          k3: "busco buscar comprar arrendar departamento casa propiedades disponibles",
          l3: "/#propiedades",
          q4: "¿Administran arriendos?",
          a4: "Sí. Nos hacemos cargo de la gestión de tu arriendo con orden y comunicación clara, para que tú no te preocupes.",
          k4: "administracion administran administrar arriendo gestion",
          l4: "/#administracion",
          q5: "¿Asesoran a inversionistas?",
          a5: "Sí. Te orientamos para evaluar oportunidades y tomar decisiones de inversión informadas.",
          k5: "inversion invertir inversionista rentabilidad",
          l5: "/#inversiones",
          q6: "¿Quiénes son?",
          a6: "Somos Propiedades con Sentido, una corredora boutique dirigida por Marcela Espinoza, con más de 13 años de experiencia en corretaje inmobiliario.",
          k6: "quienes son equipo marcela experiencia corredora",
          l6: "/#nosotros",
        },
      },
    ],
  },
  {
    key: "resenas",
    label: "Reseñas",
    sections: [
      {
        key: "testimonios",
        label: "Testimonios",
        description: `Videos de clientes en la página de inicio. Se pegan enlaces de ${VIDEO_PROVIDERS}. Sin videos, la sección no se muestra.`,
        fields: [
          { key: "title", label: "Título de la sección", type: "text", max: 80 },
          { key: "intro", label: "Descripción", type: "textarea", max: 300 },
          ...[1, 2, 3, 4, 5, 6].flatMap((n): FieldDef[] => [
            {
              key: `v${n}_url`,
              label: "Enlace del video",
              type: "video",
              max: VIDEO_URL_MAX,
              group: n,
            },
            {
              key: `v${n}_name`,
              label: "Nombre o frase (opcional)",
              type: "text",
              max: 80,
              group: n,
            },
            { key: `v${n}_cover`, label: "Portada (opcional)", type: "image", max: 80, group: n },
          ]),
        ],
        defaults: {
          title: "Testimonios",
          intro: "Personas que confiaron en nosotros cuentan su experiencia.",
        },
      },
    ],
  },
  servicePage("administracion", "Inicio: Administración de arriendos", {
    title: "Nos hacemos cargo de tu arriendo, para que tú no te preocupes.",
    intro:
      "Gestionamos tu propiedad con orden y comunicación clara, desde la búsqueda del arrendatario hasta el seguimiento del contrato.",
    includes: [
      "Publicación y difusión de tu propiedad",
      "Búsqueda y evaluación de arrendatarios",
      "Elaboración del contrato de arriendo",
      "Seguimiento del arriendo y de los pagos",
      "Comunicación clara y periódica contigo",
    ],
    steps: [
      ["Conversamos", "Conocemos tu propiedad y lo que esperas de tu arriendo."],
      ["Gestionamos", "Nos encargamos de cada paso con orden y transparencia."],
      ["Te acompañamos", "Seguimos disponibles durante todo el contrato."],
      [
        "Relación duradera",
        "Al terminar el contrato seguimos contigo: renovación, nuevo arrendatario o lo que tu propiedad necesite.",
      ],
      ["Aseo profundo", "Nos preocupamos de que tu propiedad quede impecable."],
      [
        "Pintura y renovación de espacios",
        "Cuando un arrendatario se va, la dejamos lista para entregarla en perfectas condiciones.",
      ],
    ],
  }),
  servicePage("inversiones", "Inicio: Asesoría para inversionistas", {
    title: "Decisiones de inversión inmobiliaria, con información clara.",
    intro:
      "Te orientamos para que evalúes oportunidades con criterio y tomes decisiones informadas, con acompañamiento en cada etapa.",
    includes: [
      "Búsqueda de oportunidades según tu objetivo",
      "Análisis de la propiedad y de su entorno",
      "Orientación en la operación de compra",
      "Opciones de arriendo y administración posterior",
      "Acompañamiento antes, durante y después de la firma",
    ],
    steps: [
      ["Conocemos tu objetivo", "Conversamos sobre lo que buscas y el plazo que tienes."],
      ["Evaluamos opciones", "Te presentamos alternativas con información clara."],
      ["Te acompañamos", "Estamos contigo en la operación, de principio a fin."],
      [
        "Relación de largo plazo",
        "Después de la firma seguimos a tu lado: arriendo, administración y nuevas oportunidades para tu patrimonio.",
      ],
    ],
  }),
];

export const TESTIMONIAL_SLOTS = [1, 2, 3, 4, 5, 6] as const;

export function findPage(pageKey: string): PageDef | undefined {
  return CMS_PAGES.find((p) => p.key === pageKey);
}

export function findSection(pageKey: string, sectionKey: string): SectionDef | undefined {
  return findPage(pageKey)?.sections.find((s) => s.key === sectionKey);
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
