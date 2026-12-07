// Corre en el navegador antes que el resto del codigo de la app.
// Zod compila validadores con `new Function` cuando puede y, para saberlo, prueba `Function("")` al crear el primer
// esquema. La CSP no permite eval, asi que esa prueba quedaba registrada como violacion (y restaba en Best Practices
// de Lighthouse). Sin JIT valida igual, solo sin esa optimizacion.
// Zod lee su configuracion global de `globalThis.__zod_globalConfig` (y la crea solo si no existe), asi que basta con
// dejarla puesta aqui, sin importar zod: importarlo lo cargaria en todas las paginas aunque no lo usen.
const g = globalThis as { __zod_globalConfig?: Record<string, unknown> };
g.__zod_globalConfig = { ...g.__zod_globalConfig, jitless: true };

export {};
