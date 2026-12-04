# Configurar Cloudflare R2 para las imagenes

Las imagenes se suben directo desde el navegador con una URL firmada de corta vida (5 min). El servidor solo firma y verifica.

## 1. Bucket

1. En Cloudflare: R2 > Create bucket (nombre sugerido: `propiedades`).
2. Settings > Public access > conectar un dominio propio (ej. `img.<TU_DOMINIO>`). No usar `r2.dev` en produccion: tiene limite de tasa y sin cache.
3. Valor de `NEXT_PUBLIC_IMAGES_BASE_URL`: `https://img.<TU_DOMINIO>` (sin barra final).

## 2. Credenciales

R2 > Manage API tokens > Create API token:

- Permiso: **Object Read & Write**.
- Alcance: **solo este bucket**.
- Guardar Access Key ID y Secret en el gestor de secretos del hosting. Nunca en el repositorio.

Variables: `STORAGE_ENDPOINT` (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`), `STORAGE_REGION=auto`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`.

## 3. CORS del bucket

Necesario para el PUT directo desde el navegador:

```json
[
  {
    "AllowedOrigins": ["https://<TU_DOMINIO_DEL_PANEL>"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type", "cache-control"],
    "MaxAgeSeconds": 3600
  }
]
```

La lectura publica de imagenes no requiere CORS.

## 3b. Bucket privado de documentos (Drive)

El modulo Archivos guarda documentos en un segundo bucket, **privado** (sin dominio publico ni acceso `r2.dev`):

- Crear el bucket `documentos` (o el nombre que se defina en `STORAGE_DOCUMENTS_BUCKET`).
- El token de la seccion 2 debe tener **Object Read & Write** sobre ambos buckets.
- CORS del bucket `documentos`: igual al de arriba pero con `"AllowedHeaders": ["content-type"]`.
- Las descargas usan URLs firmadas de 2 minutos emitidas tras verificar el permiso `drive.read`.
- Limite por archivo: 15 MB, validado en el servidor (formato y contenido real).

## 4. Mantenimiento

- Las imagenes llevan `Cache-Control: public, max-age=31536000, immutable`. Cada subida usa un id nuevo, asi que nunca se invalida cache.
- Si una subida termina pero la confirmacion falla (cierre de pestana), queda un objeto huerfano. Es barato; se puede barrer con un job que compare `properties/{id}/{imageId}` contra la tabla `property_images`.
- Eliminar una propiedad es logico (`deleted_at`): sus objetos se conservan.

## 5. Local

`pnpm db:start` y luego `pnpm db:buckets` crean el bucket `propiedades` en el Supabase local, que expone la misma API S3. Las claves locales salen de `pnpm exec supabase status -o json` (campos `S3_PROTOCOL_*`).
