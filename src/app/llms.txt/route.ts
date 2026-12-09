import { formatPrice, OPERATION_LABEL, TYPE_LABEL } from "@/features/properties/constants";
import { getSection, listPublishedProperties } from "@/features/public/queries";
import { clientEnv } from "@/lib/env/client";
import { SITE_DESCRIPTION, SITE_FOUNDER, SITE_NAME } from "@/lib/seo";

/**
 * llms.txt (https://llmstxt.org): resumen en Markdown para asistentes y buscadores con IA. Solo informacion
 * publica de la web, armada con los textos del CMS y las propiedades publicadas; se regenera con ellos.
 */
export async function GET() {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL;
  const [services, contact, properties] = await Promise.all([
    getSection("inicio", "services"),
    getSection("inicio", "contact"),
    listPublishedProperties(),
  ]);

  const serviceLines = [1, 2, 3, 4, 5, 6, 7, 8]
    .map((n) => [services.content[`s${n}_title`], services.content[`s${n}_text`]] as const)
    .filter(([title]) => title)
    .map(([title, text]) => `- ${title}: ${text ?? ""}`.trim());

  const propertyLines = properties.slice(0, 100).map((p) => {
    const where = p.commune ? ` en ${p.commune}` : "";
    const facts = [
      `${TYPE_LABEL[p.type]} en ${OPERATION_LABEL[p.operation].toLowerCase()}${where}`,
      formatPrice(p.price, p.currency),
      p.bedrooms ? `${p.bedrooms} dormitorios` : null,
      p.bathrooms ? `${p.bathrooms} baños` : null,
    ]
      .filter(Boolean)
      .join(", ");
    return `- [${p.title}](${site}/propiedades/${p.slug}): ${facts}`;
  });

  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Corredora boutique fundada en 2012 y dirigida por ${SITE_FOUNDER}, con más de 13 años de experiencia en corretaje inmobiliario en Chile. Atención personalizada, cupos limitados y acompañamiento antes, durante y después de cada operación.`,
    "",
    "## Servicios",
    "",
    ...(serviceLines.length
      ? serviceLines
      : ["- Venta, arriendo y administración de propiedades."]),
    "",
    "## Secciones",
    "",
    `- [Propiedades en venta y arriendo](${site}/#propiedades): buscador por comuna, operación, tipo, precio, dormitorios y superficie.`,
    `- [Administración de arriendos](${site}/#administracion): gestión del arriendo de principio a fin.`,
    `- [Asesoría para inversionistas](${site}/#inversiones): evaluación de oportunidades inmobiliarias.`,
    `- [Nosotros](${site}/#nosotros): la corredora y su equipo.`,
    `- [Contacto](${site}/#contacto): formulario, WhatsApp y correo.`,
    "",
    "## Propiedades publicadas",
    "",
    ...(propertyLines.length ? propertyLines : ["- Por ahora no hay propiedades publicadas."]),
    "",
    "## Contacto",
    "",
    ...(contact.content.phone ? [`- Teléfono y WhatsApp: ${contact.content.phone}`] : []),
    ...(contact.content.email ? [`- Correo: ${contact.content.email}`] : []),
    `- [Formulario de contacto](${site}/#contacto)`,
    "",
    "## Optional",
    "",
    `- [Mapa del sitio](${site}/sitemap.xml)`,
    `- [Términos y condiciones](${site}/terminos)`,
    `- [Política de privacidad](${site}/privacidad)`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
