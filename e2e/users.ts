// Usuarios SINTETICOS del seed local (supabase/seed.sql). Nunca existen en produccion.
// Se pueden sobreescribir por entorno para apuntar a otro entorno de pruebas.
export const USERS = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL ?? "admin@example.com",
    password: process.env.E2E_ADMIN_PASSWORD ?? "admin-local-solo-desarrollo",
    state: "e2e/.auth/admin.json",
  },
  broker: {
    email: process.env.E2E_BROKER_EMAIL ?? "corredor@example.com",
    password: process.env.E2E_BROKER_PASSWORD ?? "corredor-local-prueba-1",
    state: "e2e/.auth/broker.json",
  },
  broker2: {
    email: "corredor2@example.com",
    password: "corredor-local-prueba-2",
    state: "e2e/.auth/broker.json",
  },
} as const;

export const SEED_PROPERTY_SLUG = "casa-demo-seed";
