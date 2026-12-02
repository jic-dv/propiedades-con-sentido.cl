// Version unica de los textos legales (terminos y privacidad). Se guarda al aceptar (profiles.terms_version
// y clients.consent_version). Reglas:
// - Cualquier cambio de fondo en un texto exige una version nueva.
// - Mientras empiece con "borrador" los textos no son definitivos: las paginas se marcan como borrador y
//   no se indexan. Al publicar los definitivos, cambiar a una version fechada (ej. "2027-01").
export const LEGAL_VERSION = "borrador-2026-12";

export const IS_LEGAL_DRAFT = LEGAL_VERSION.startsWith("borrador");
