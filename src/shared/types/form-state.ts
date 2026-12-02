export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  // Valores no sensibles para repoblar el formulario tras un error.
  values?: Record<string, string>;
  /** Contrasena generada para mostrarla una sola vez a quien creo la cuenta. */
  secret?: string;
};
