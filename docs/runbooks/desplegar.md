# Despliegue y operacion

Estado: **guia sin ejecutar**. Nada de esto se ha probado contra un proyecto remoto de Supabase ni contra Vercel. Marcado como (verificado) lo comprobado en local o en el codigo, y (por verificar) lo que depende de cuentas externas.

## Arquitectura de produccion

- App Next.js 16: Vercel (recomendado, sin servidor propio). Requiere Node 22 o superior (`engines`); el repo usa 24 (`.nvmrc`).
- Base de datos y autenticacion: proyecto Supabase remoto.
- Imagenes: bucket Cloudflare R2 con dominio propio (ver `configurar-r2.md`).
- Captcha del formulario: Cloudflare Turnstile.

## Variables de entorno (Vercel, entorno Production y Preview)

| Variable                                                           | Tipo                  | Origen                            |
| ------------------------------------------------------------------ | --------------------- | --------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                             | publica               | dominio final, con `https://`     |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publica               | Supabase > Project Settings > API |
| `SUPABASE_SECRET_KEY`                                              | **secreta**           | Supabase > API keys (secret)      |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`           | publica / **secreta** | widget Turnstile real             |
| `STORAGE_ENDPOINT`, `STORAGE_REGION` (`auto`), `STORAGE_BUCKET`    | servidor              | R2                                |
| `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`               | **secreta**           | token R2 limitado al bucket       |
| `NEXT_PUBLIC_IMAGES_BASE_URL`                                      | publica               | dominio publico del bucket        |

Las variables `NEXT_PUBLIC_*` se incrustan al compilar: cambiarlas exige redeploy. Nunca usar las claves de prueba de Turnstile en produccion. La app falla al arrancar si falta una variable de servidor (verificado, `src/lib/env/server.ts`).

## Orden del primer despliegue

1. Crear el proyecto Supabase. Aplicar migraciones: `pnpm exec supabase link --project-ref <REF>` y `pnpm exec supabase db push`. **No** ejecutar `seed.sql` en produccion: contiene usuarios sinteticos.
2. En Supabase Auth: URL del sitio y URLs de redireccion permitidas (`https://<DOMINIO>/auth/**`), confirmacion de correo activada, SMTP propio (el de pruebas tiene limite bajo) y politica de contrasenas igual a la local (`supabase/config.jsonc`) (por verificar).
3. Configurar R2 y CORS segun `configurar-r2.md`.
4. Crear el widget Turnstile para el dominio.
5. Cargar las variables en Vercel y conectar el repositorio.
6. **Build con acceso a datos:** la home se prerenderiza consultando la BD (verificado: el build falla sin BD). Por eso el build de Vercel debe tener `NEXT_PUBLIC_SUPABASE_*` apuntando a un proyecto con las migraciones ya aplicadas. Aplicar migraciones **antes** de cada deploy que las incluya.
7. Crear el primer superadmin con `crear-superadmin.md`.
8. Completar datos de la entidad y revisar los textos legales (`src/features/legal/entity.ts`, `documents.ts`) con un abogado y cambiar `LEGAL_VERSION`. Mientras sea borrador el sitio muestra aviso y `noindex`.

## Cada despliegue

1. CI en verde (`.github/workflows/ci.yml`): formato, lint, tipos, Jest, RLS (pgTAP), build y E2E con accesibilidad.
2. Si hay migraciones: `supabase db push` primero. Escribir migraciones compatibles hacia atras (agregar antes de quitar) para poder revertir la app sin revertir la BD.
3. Merge a `main`; Vercel despliega.
4. Prueba de humo en produccion: home carga, `/propiedades`, enviar un contacto real de prueba (aparece en el panel), ingresar al panel, `/sitemap.xml` y `/robots.txt`.

## Rollback

- **App:** en Vercel, promover el despliegue anterior (inmediato). Valido si las migraciones fueron compatibles hacia atras.
- **BD:** no hay rollback automatico. Crear una migracion nueva que revierta; no editar migraciones ya aplicadas.
- **Contenido del CMS:** las secciones se editan en el panel; el cache se invalida al guardar. Un valor erroneo se corrige desde `/panel/contenidos`.

## Respaldos y datos

- Activar respaldos diarios de Supabase (plan Pro) o programar `pg_dump` externo (por verificar segun plan). Probar una restauracion antes de salir a produccion.
- Las imagenes viven en R2: activar versionado o una copia periodica; borrar una propiedad no elimina sus objetos (limpieza manual o tarea futura).
- Datos personales de clientes: ver `derechos-titulares.md`.

## Incidentes frecuentes

| Sintoma                                       | Causa probable                                             | Accion                                                           |
| --------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| Build falla al prerenderizar                  | BD inaccesible o sin migraciones                           | Revisar variables `NEXT_PUBLIC_SUPABASE_*` y aplicar migraciones |
| Formulario de contacto siempre rechaza        | Secreto o clave de Turnstile incorrectos o de otro dominio | Revisar `TURNSTILE_SECRET_KEY` y dominios del widget             |
| Subida de imagenes falla en el navegador      | CORS de R2 o token sin permisos                            | Revisar `configurar-r2.md`                                       |
| Cambios del CMS no se ven                     | Cache de la web                                            | Guardar de nuevo; la invalidacion es por etiqueta `cms`          |
| Nadie recibe correos de registro/recuperacion | SMTP sin configurar o limite del servicio de pruebas       | Configurar SMTP propio en Supabase Auth                          |

## Pendientes conocidos

- Limite del formulario de contacto: 8 envios por hora por IP (tabla `contact_attempts`, solo hash del IP, se borra a las 24 h). Depende de `x-forwarded-for` que fija la plataforma: verificar en Vercel que no sea falsificable por el cliente (por verificar). Sin cabecera (local) no limita. Mencionar este tratamiento del IP en la politica de privacidad al revisarla con el abogado.
- CSP definida en `next.config.ts` sin nonces (los nonces obligan a render dinamico y rompen Cache Components), por lo que permite scripts y estilos en linea; el resto de origenes esta cerrado. Los origenes de R2 salen de `NEXT_PUBLIC_IMAGES_BASE_URL` y `STORAGE_ENDPOINT`: deben estar definidos al construir. Verificada en local solo para la web publica y el login (E2E sin violaciones); la subida de imagenes del panel con R2 real queda por verificar. `CSP_REPORT_ONLY=1` la pasa a modo solo reporte sin tocar codigo. Si se agrega un servicio externo (analitica, mapas, fuentes), hay que sumar su origen.
- Un slug inexistente responde 200 con `noindex` (limite de Cache Components); revisar "soft 404" en Search Console.
- Catalogo oficial de regiones y comunas.
