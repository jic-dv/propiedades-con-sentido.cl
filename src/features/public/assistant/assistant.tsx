import { getSection } from "../queries";
import ChatWidget from "./chat-widget";

/**
 * Monta el asistente flotante con el saludo del CMS. Lo que sabe (propiedades, equipo, servicios, contacto y
 * preguntas frecuentes) se carga recien al abrirlo, desde /api/asistente.
 */
export default async function Assistant() {
  const faq = await getSection("asistente", "faq");
  if (!faq.visible) return null;
  return <ChatWidget greeting={faq.content.greeting ?? ""} />;
}
