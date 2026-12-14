/**
 * Orden optimista de las fotos. Tras arrastrar, se muestra el orden elegido hasta que el servidor devuelva ese
 * mismo orden; asi la foto no "vuelve" a su sitio anterior mientras se guarda. Las fotos nuevas que no estaban al
 * arrastrar se agregan al final y las eliminadas desaparecen.
 */
export function resolveOrder(serverIds: string[], optimistic: string[] | null): string[] {
  if (!optimistic) return serverIds;
  const present = new Set(serverIds);
  const kept = optimistic.filter((id) => present.has(id));
  const seen = new Set(kept);
  return [...kept, ...serverIds.filter((id) => !seen.has(id))];
}

export function moveId(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0 || to < 0 || to >= ids.length || from === to) return ids;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}
