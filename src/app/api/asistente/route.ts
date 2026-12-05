import { getAssistantKnowledge } from "@/features/public/assistant/knowledge";

/**
 * Base de conocimiento del asistente virtual (solo informacion publica). Se pide recien al abrir el chat, para no
 * cargar las propiedades en cada pagina.
 */
export async function GET() {
  const kb = await getAssistantKnowledge();
  return Response.json(kb, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
