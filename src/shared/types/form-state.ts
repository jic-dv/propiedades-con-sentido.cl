export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  // Valores no sensibles para repoblar el formulario tras un error.
  values?: Record<string, string>;
  /** Contrasena generada para mostrarla una sola vez a quien creo la cuenta. */
  secret?: string;
  /** Enlace que acompana al aviso (por ejemplo, ir a Soporte). */
  link?: { label: string; href: string };
  /** Destino externo al que continuar tras registrar el dato (por ejemplo, el chat de WhatsApp). */
  url?: string;
};
