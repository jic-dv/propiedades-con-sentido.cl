// Cola de subida de fotos. Cada foto elegida se guarda en el navegador hasta que el servidor la confirma, asi una
// recarga o un corte de internet no obligan a volver a elegirlas: se reanuda donde quedo. La logica es pura (las
// operaciones de red y de almacenamiento se inyectan) para poder probarla.

export type UploadedInfo = { imageId: string; width: number; height: number };

export type QueueItem = {
  id: string;
  userId: string;
  propertyId: string;
  name: string;
  file: Blob;
  type: string;
  addedAt: number;
  /** La persona pidio publicarla con marca de agua (se aplica antes de subir). */
  watermark?: boolean;
  /** Ya esta en el almacenamiento y solo falta que el servidor la registre. */
  uploaded?: UploadedInfo;
};

export type ItemState = "en-cola" | "optimizando" | "subiendo" | "guardando" | "error";

export type QueueStore = {
  all(userId: string, propertyId: string): Promise<QueueItem[]>;
  put(item: QueueItem): Promise<void>;
  remove(ids: string[]): Promise<void>;
};

export type Compressed = { large: Blob; thumb: Blob; width: number; height: number };
export type Ticket = { imageId: string; urls: { large: string; thumb: string } };

export type QueueDeps = {
  store: QueueStore;
  compress(item: QueueItem): Promise<Compressed>;
  requestTickets(
    files: { large: number; thumb: number }[],
  ): Promise<{ ok: true; tickets: Ticket[] } | { ok: false; message: string }>;
  put(url: string, blob: Blob): Promise<void>;
  confirm(
    images: UploadedInfo[],
  ): Promise<{ ok: true; saved: number } | { ok: false; message: string }>;
  onState(id: string, state: ItemState, message?: string): void;
  onSaved(ids: string[]): void;
  wait?(ms: number): Promise<void>;
  isOnline?(): boolean;
};

export type QueueResult = {
  saved: number;
  /** Fotos que no se pudieron procesar (formato, tamaño...): se quitan de la cola. */
  rejected: { name: string; message: string }[];
  /** Fotos que siguen guardadas para reintentar (red, servidor). */
  pending: number;
  /** Se detuvo por falta de conexion: se reanuda al volver. */
  offline: boolean;
  message?: string;
};

/** Fallo pasajero al preparar una foto (no se pudo bajar el logo): se conserva para reintentar. */
export class RetryableError extends Error {}

export const BATCH_SIZE = 3;
const RETRIES = 3;

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>, deps: QueueDeps): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= RETRIES || deps.isOnline?.() === false) throw error;
      await (deps.wait ?? delay)(attempt * 800);
    }
  }
}

/** Sube en lotes pequeños y confirma cada lote: lo ya subido queda guardado aunque algo falle despues. */
export async function runUploadQueue(items: QueueItem[], deps: QueueDeps): Promise<QueueResult> {
  const result: QueueResult = { saved: 0, rejected: [], pending: 0, offline: false };
  const queue = [...items].sort((a, b) => a.addedAt - b.addedAt);

  for (let start = 0; start < queue.length; start += BATCH_SIZE) {
    const batch = queue.slice(start, start + BATCH_SIZE);
    if (deps.isOnline?.() === false) {
      result.offline = true;
      result.pending += queue.length - start;
      break;
    }
    const ready: QueueItem[] = batch.filter((i) => i.uploaded);
    const toUpload: { item: QueueItem; data: Compressed }[] = [];

    for (const item of batch) {
      if (item.uploaded) continue;
      deps.onState(item.id, "optimizando");
      try {
        toUpload.push({ item, data: await deps.compress(item) });
      } catch (error) {
        if (error instanceof RetryableError) {
          result.pending += 1;
          result.message = error.message;
          deps.onState(item.id, "error", error.message);
          continue;
        }
        const message = error instanceof Error ? error.message : "no se pudo procesar";
        result.rejected.push({ name: item.name, message });
        await deps.store.remove([item.id]);
        deps.onSaved([item.id]);
      }
    }

    try {
      if (toUpload.length > 0) {
        const ticket = await withRetry(
          () =>
            deps.requestTickets(
              toUpload.map((u) => ({ large: u.data.large.size, thumb: u.data.thumb.size })),
            ),
          deps,
        );
        if (!ticket.ok) {
          // El servidor no admite mas (limite de fotos, sin permiso): reintentar no sirve.
          result.message = ticket.message;
          const rest = queue.slice(start).filter((i) => !i.uploaded);
          rest.forEach((i) => deps.onState(i.id, "error", ticket.message));
          result.pending += queue.length - start;
          break;
        }
        await Promise.all(
          toUpload.map(async ({ item, data }, index) => {
            const t = ticket.tickets[index];
            if (!t) return;
            deps.onState(item.id, "subiendo");
            try {
              await withRetry(
                () =>
                  Promise.all([
                    deps.put(t.urls.large, data.large),
                    deps.put(t.urls.thumb, data.thumb),
                  ]),
                deps,
              );
              item.uploaded = { imageId: t.imageId, width: data.width, height: data.height };
              await deps.store.put(item);
              ready.push(item);
            } catch {
              result.pending += 1;
              deps.onState(item.id, "error", "Falló la subida. Se puede reintentar.");
            }
          }),
        );
      }

      if (ready.length === 0) continue;
      ready.sort((a, b) => a.addedAt - b.addedAt);
      ready.forEach((i) => deps.onState(i.id, "guardando"));
      // Confirmar es repetible: si la respuesta se pierde, volver a enviarlo no duplica ni borra nada.
      const res = await withRetry(() => deps.confirm(ready.map((i) => i.uploaded!)), deps);
      if (res.ok) {
        result.saved += res.saved;
        await deps.store.remove(ready.map((i) => i.id));
        deps.onSaved(ready.map((i) => i.id));
      } else {
        result.message = res.message;
        result.pending += ready.length;
        // Los objetos ya no sirven (se rechazaron): se vuelven a subir en el proximo intento.
        for (const item of ready) {
          delete item.uploaded;
          await deps.store.put(item);
          deps.onState(item.id, "error", res.message);
        }
      }
    } catch {
      // Sin respuesta del servidor (corte de red, sesion vencida...): todo queda guardado.
      result.offline = true;
      const rest = queue.slice(start);
      rest.forEach((i) => deps.onState(i.id, "error", "Sin conexión. Se reanudará sola."));
      result.pending = queue.length - start;
      break;
    }
  }
  return result;
}

/** Una sola subida por propiedad a la vez, aunque haya otra pestaña o se vuelva a la sección a mitad de camino. */
export function withUploadLock<T>(propertyId: string, fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  return locks ? (locks.request(`pcs-upload-${propertyId}`, fn) as Promise<T>) : fn();
}

// --- Almacenamiento en el navegador (IndexedDB), con memoria como respaldo ------------------------------------

export function memoryStore(): QueueStore {
  const map = new Map<string, QueueItem>();
  return {
    async all(userId, propertyId) {
      return [...map.values()].filter((i) => i.userId === userId && i.propertyId === propertyId);
    },
    async put(item) {
      map.set(item.id, item);
    },
    async remove(ids) {
      ids.forEach((id) => map.delete(id));
    },
  };
}

const DB_NAME = "pcs-uploads";
const STORE = "fotos";
export const QUEUE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
  });
}

async function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = run(t.objectStore(STORE));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

/** IndexedDB; si el navegador no lo permite (modo privado, sin espacio) sigue funcionando en memoria. */
export function browserStore(): QueueStore {
  const fallback = memoryStore();
  return {
    async all(userId, propertyId) {
      const inMemory = await fallback.all(userId, propertyId);
      try {
        const all = ((await tx("readonly", (s) => s.getAll())) ?? []) as QueueItem[];
        const old = all.filter((i) => Date.now() - i.addedAt > QUEUE_TTL_MS).map((i) => i.id);
        if (old.length) await this.remove(old);
        const mine = all.filter(
          (i) => i.userId === userId && i.propertyId === propertyId && !old.includes(i.id),
        );
        const extra = new Set(inMemory.map((i) => i.id));
        return [...mine.filter((i) => !extra.has(i.id)), ...inMemory];
      } catch {
        return inMemory;
      }
    },
    async put(item) {
      try {
        await tx("readwrite", (s) => void s.put(item));
      } catch {
        await fallback.put(item);
      }
    },
    async remove(ids) {
      await fallback.remove(ids);
      try {
        await tx("readwrite", (s) => ids.forEach((id) => s.delete(id)));
      } catch {
        // si no hay IndexedDB, ya se quito de la memoria
      }
    },
  };
}

/** Borra todo lo pendiente (al cerrar sesion a proposito). */
export async function clearUploadQueue(): Promise<void> {
  try {
    await tx("readwrite", (s) => void s.clear());
  } catch {
    // nada que borrar
  }
}
