// Arma la dirección completa (interna) a partir de lo escrito y de lo que el mapa sabe del punto.

export type FullAddressInput = {
  street: string | null;
  number: string | null;
  letter: string | null;
  stage: string | null;
  condominium: string | null;
  commune?: string;
  region?: string;
};

export function buildFullAddress(
  v: FullAddressInput,
  map: { road: string | null; houseNumber: string | null } | null,
  isApartment: boolean,
): string {
  const unit = [v.number, v.letter].filter(Boolean).join("");
  // En una casa el número escrito es el de la calle; en un departamento es la unidad.
  const street = v.street ?? map?.road ?? null;
  const streetNumber = isApartment
    ? v.street
      ? null
      : map?.houseNumber
    : unit || map?.houseNumber;
  return [
    [street, streetNumber].filter(Boolean).join(" "),
    isApartment && unit ? `Depto ${unit}` : null,
    v.condominium ? `Condominio ${v.condominium.replace(/^condominio\s+/i, "")}` : null,
    v.stage ? `Etapa ${v.stage.replace(/^etapa\s+/i, "")}` : null,
    v.commune,
    v.region,
  ]
    .filter(Boolean)
    .join(", ")
    .slice(0, 300);
}
