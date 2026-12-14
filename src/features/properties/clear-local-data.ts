import { clearAllDrafts } from "./draft";
import { clearUploadQueue } from "./upload-queue";

/** Al cerrar sesion a proposito no queda en el equipo nada a medias (datos de clientes, fotos). */
export function clearLocalPropertyData(): void {
  clearAllDrafts();
  void clearUploadQueue();
}
