// Estructura de los contenidos de la web. Vive en codigo: la landing sabe que secciones y campos existen;
// el panel solo edita los textos. Los valores por defecto se usan mientras no haya contenido guardado.

export type FieldType = "text" | "textarea" | "url";
export type FieldDef = { key: string; label: string; type: FieldType; max: number; hint?: string };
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
  seoTitle: string;
  seoDescription: string;
  title: string;
  intro: string;
  includes: string[];
  steps: [string, string][];
  ctaTitle: string;
  ctaBody: string;
};

// Paginas de servicio (administracion, inversiones): misma estructura, contenido propio y editable.
function servicePage(key: string, label: string, d: ServicePageDefaults): PageDef {
  return {
    key,
    label,
    sections: [
      {
        key: "seo",
        label: "Título y descripción (SEO)",
        description: "Lo que aparece en Google y al compartir el enlace.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 70, hint: "Hasta 70 caracteres." },
          { key: "description", label: "Descripción", type: "textarea", max: 160 },
        ],
        defaults: { title: d.seoTitle, description: d.seoDescription },
      },
      {
        key: "hero",
        label: "Portada de la página",
        description: "Título y presentación del servicio.",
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
        description: "Tres pasos del proceso.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 80 },
          ...[1, 2, 3].flatMap((n) => [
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
        },
      },
      {
        key: "cta",
        label: "Cierre y contacto",
        description: "Texto sobre el formulario de contacto al final de la página.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "body", label: "Texto", type: "textarea", max: 400 },
        ],
        defaults: { title: d.ctaTitle, body: d.ctaBody },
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
          { key: "title", label: "Título", type: "text", max: 70, hint: "Hasta 70 caracteres." },
          {
            key: "description",
            label: "Descripción",
            type: "textarea",
            max: 160,
            hint: "Hasta 160 caracteres.",
          },
        ],
        defaults: {
          title: "Propiedades con Sentido",
          description:
            "Corredora boutique: venta, arriendo, administración y asesoría inmobiliaria con atención personalizada.",
        },
      },
      {
        key: "hero",
        label: "Portada",
        description:
          "Lo primero que se ve al entrar. La coma del título separa la parte en cursiva.",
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
          title: "Más que propiedades, construimos confianza.",
          subtitle:
            "Te acompañamos de principio a fin en la venta, el arriendo o la administración de tu propiedad. Te explicamos cada paso con claridad y seguimos disponibles después de la firma.",
          cta_label: "Conversemos sobre tu propiedad",
          cta_href: "/#contacto",
          secondary_label: "Busco una propiedad",
          secondary_href: "/#propiedades",
        },
      },
      {
        key: "services",
        label: "Servicios",
        description: "Qué hace la corredora: cinco servicios con un texto corto cada uno.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "intro", label: "Introducción", type: "textarea", max: 300 },
          ...[1, 2, 3, 4, 5].flatMap((n) => [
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
          role: "Directora de Propiedades Con Sentido",
          body: "Más de 13 años de experiencia en corretaje inmobiliario.\n\nSomos una corredora boutique con atención personalizada, experiencia y un equipo de asesores que te acompaña para que recibas información clara y tomes buenas decisiones.",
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
          { key: "phone", label: "Teléfono", type: "text", max: 30 },
          { key: "address", label: "Dirección", type: "text", max: 200 },
        ],
        defaults: {
          title: "Contáctanos",
          body: "Cuéntanos qué buscas y te responderemos a la brevedad.",
          email: "",
          phone: "",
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
          a3: "En la sección de propiedades puedes filtrar por operación, tipo, comuna, precio y dormitorios. Si no encuentras lo que buscas, escríbenos.",
          k3: "busco buscar comprar arrendar departamento casa propiedades disponibles",
          l3: "/#propiedades",
          q4: "¿Administran arriendos?",
          a4: "Sí. Nos hacemos cargo de la gestión de tu arriendo con orden y comunicación clara, para que tú no te preocupes.",
          k4: "administracion administran administrar arriendo gestion",
          l4: "/administracion",
          q5: "¿Asesoran a inversionistas?",
          a5: "Sí. Te orientamos para evaluar oportunidades y tomar decisiones de inversión informadas.",
          k5: "inversion invertir inversionista rentabilidad",
          l5: "/inversiones",
          q6: "¿Quiénes son?",
          a6: "Somos Propiedades con Sentido, una corredora boutique dirigida por Marcela Espinoza, con más de 13 años de experiencia en corretaje inmobiliario.",
          k6: "quienes son equipo marcela experiencia corredora",
          l6: "/#nosotros",
        },
      },
    ],
  },
  servicePage("administracion", "Administración de arriendos", {
    seoTitle: "Administración de arriendos",
    seoDescription:
      "Nos hacemos cargo de la gestión de tu arriendo con orden y comunicación clara, para que tú no te preocupes.",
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
    ],
    ctaTitle: "¿Quieres que administremos tu propiedad?",
    ctaBody: "Cuéntanos sobre ella y te contactaremos a la brevedad.",
  }),
  servicePage("inversiones", "Asesoría para inversionistas", {
    seoTitle: "Asesoría para inversionistas",
    seoDescription:
      "Te orientamos para evaluar oportunidades inmobiliarias y tomar decisiones de inversión informadas.",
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
    ],
    ctaTitle: "¿Estás pensando en invertir?",
    ctaBody: "Cuéntanos tu objetivo y conversemos sobre las alternativas.",
  }),
];

export function findPage(pageKey: string): PageDef | undefined {
  return CMS_PAGES.find((p) => p.key === pageKey);
}

export function findSection(pageKey: string, sectionKey: string): SectionDef | undefined {
  return findPage(pageKey)?.sections.find((s) => s.key === sectionKey);
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
