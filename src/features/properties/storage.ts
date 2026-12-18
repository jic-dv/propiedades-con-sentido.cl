// Qué decir de las bodegas en las tarjetas: combina el interruptor "Bodega" con "Número de bodegas".

export type StorageLabel = { count: number | null; plural: boolean };

/**
 * - Con número (1 o más): "1 Bodega", "5 Bodegas", tenga o no el interruptor activado.
 * - Solo el interruptor, sin número: "Bodega".
 * - Ninguno de los dos (o el número en 0): nada.
 */
export function storageLabel(hasSwitch: boolean, units: unknown): StorageLabel | null {
  const n = typeof units === "number" && Number.isInteger(units) && units >= 1 ? units : null;
  if (n !== null) return { count: n, plural: n > 1 };
  return hasSwitch ? { count: null, plural: false } : null;
}
