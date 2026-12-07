// Variables publicas del navegador. Se validan sin zod a proposito: este modulo entra en todas las paginas y zod
// pesa ~30 KB comprimido, que la portada no necesita. (Las del servidor siguen validandose con zod en server.ts.)

function url(name: string, value: string | undefined): string {
  try {
    if (value) {
      new URL(value);
      return value;
    }
  } catch {
    // cae al error de abajo
  }
  throw new Error(`Variable de entorno invalida: ${name} debe ser una URL`);
}

function text(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Variable de entorno faltante: ${name}`);
  return value;
}

// Next solo inlinea NEXT_PUBLIC_* cuando se referencian de forma literal.
const imagesBase = url("NEXT_PUBLIC_IMAGES_BASE_URL", process.env.NEXT_PUBLIC_IMAGES_BASE_URL);
if (imagesBase.endsWith("/")) {
  throw new Error("Variable de entorno invalida: NEXT_PUBLIC_IMAGES_BASE_URL va sin barra final");
}

export const clientEnv = {
  NEXT_PUBLIC_SITE_URL: url("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL),
  NEXT_PUBLIC_SUPABASE_URL: url("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: text(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: text(
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  ),
  NEXT_PUBLIC_IMAGES_BASE_URL: imagesBase,
} as const;
