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
          description: "Corredora de propiedades: casas, departamentos y terrenos.",
        },
      },
      {
        key: "hero",
        label: "Portada",
        description: "Lo primero que se ve al entrar.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "subtitle", label: "Subtítulo", type: "textarea", max: 300 },
          { key: "cta_label", label: "Texto del botón", type: "text", max: 40 },
          {
            key: "cta_href",
            label: "Destino del botón",
            type: "url",
            max: 200,
            hint: "Ruta interna (/propiedades) o https://...",
          },
        ],
        defaults: {
          title: "Encuentra el lugar que tiene sentido para ti",
          subtitle: "Te acompañamos en la compra, venta y arriendo de tu propiedad.",
          cta_label: "Ver propiedades",
          cta_href: "/propiedades",
        },
      },
      {
        key: "about",
        label: "Quiénes somos",
        description: "Presentación de la corredora.",
        fields: [
          { key: "title", label: "Título", type: "text", max: 120 },
          { key: "body", label: "Texto", type: "textarea", max: 3000 },
        ],
        defaults: {
          title: "Quiénes somos",
          body: "Somos una corredora de propiedades enfocada en un trato cercano y transparente.",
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
