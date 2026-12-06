// Nombres legibles de los campos para el aviso de errores (ruta del payload -> etiqueta).
const LABELS: Record<string, string> = {
  "main.customerId": "Cliente",
  "main.operation": "Tipo de operación",
  "main.type": "Tipo de inmueble",
  "main.currency": "Moneda",
  "main.price": "Precio",
  "main.title": "Título",
  "main.description": "Descripción",
  "main.observations": "Observaciones",
  "main.adminFeePct": "Porcentaje de administración",
  "main.commonExpenses": "Gastos comunes",
  "main.commonExpensesCurrency": "Moneda de los gastos comunes",
  "main.availableFrom": "Disponible desde",
  "main.availableTo": "Disponible hasta",
  "characteristics.builtAreaM2": "Superficie total construida",
  "characteristics.usefulAreaM2": "Superficie útil",
  "characteristics.landAreaM2": "Superficie de terreno",
  "characteristics.balconyM2": "Superficie balcón",
  "characteristics.terraceM2": "Superficie terraza",
  "characteristics.commonAreaM2": "Superficie espacios comunes",
  "characteristics.coveredAreaM2": "Superficie cubierta",
  "characteristics.uncoveredAreaM2": "Superficie descubierta",
  "characteristics.storageUnits": "Número de bodegas",
  "characteristics.unitsPerFloor": "Departamentos por piso",
  "characteristics.unitName": "Nombre de la unidad",
  "characteristics.sector": "Sector",
  "characteristics.block": "Manzana",
  "characteristics.yearBuilt": "Año de construcción",
  "characteristics.cadastralRoll": "Rol inmueble",
  "characteristics.storageRoll": "Rol bodega",
  "characteristics.parkingRoll": "Rol estacionamiento",
  "characteristics.extras": "Otros datos",
  "location.regionId": "Región",
  "location.communeId": "Comuna",
  "location.street": "Calle",
  "location.number": "Número",
  "location.letter": "Letra",
  "location.reference": "Referencia",
  "location.latitude": "Punto en el mapa",
};

/** Lista corta y sin repetidos de "Campo: mensaje" para el toast. */
export function summarizeErrors(errors: Record<string, string[]>, max = 4): string[] {
  const out: string[] = [];
  for (const [path, messages] of Object.entries(errors)) {
    const message = messages[0];
    if (!message) continue;
    const line = `${LABELS[path] ?? "Dato"}: ${message}`;
    if (!out.includes(line)) out.push(line);
  }
  return out.length > max ? [...out.slice(0, max), `y ${out.length - max} más`] : out;
}
