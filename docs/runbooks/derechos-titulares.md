# Derechos de los titulares de datos (acceso, rectificacion, supresion)

Aplica a quienes dejaron datos por el formulario de contacto (tabla `clients`) y a corredores (tabla `profiles`).
Plazo de respuesta y correo de privacidad: ver `src/features/legal/entity.ts` (completar antes de publicar).

## 1. Recibir y verificar

1. La solicitud llega al correo de privacidad. Pedir que escriba desde el correo con el que dejo sus datos
   (o confirmar identidad por otro medio razonable). No entregar datos a quien no pueda acreditarse.
2. Registrar fecha de recepcion y fecha de respuesta (planilla interna).

## 2. Acceso y portabilidad (consulta, solo lectura)

Ejecutar en el SQL Editor de Supabase (rol postgres), reemplazando `<CORREO>`:

```sql
select id, first_name, last_name, email, phone, message, source, status, property_id,
       consent_at, consent_version, created_at
from public.clients where email = '<CORREO>';
```

Entregar el resultado al titular en un archivo (CSV/JSON). Para corredores:

```sql
select id, first_name, last_name, email, status, terms_accepted_at, terms_version, created_at
from public.profiles where email = '<CORREO>';
```

## 3. Rectificacion

Corregir el dato desde el panel (Clientes) o con `update` puntual. Anotar en la planilla.

## 4. Supresion de un contacto (cliente)

El panel hace borrado logico (`deleted_at`). Para eliminar definitivamente:

```sql
delete from public.clients where email = '<CORREO>';
```

El centro de actividad guarda `clients.insert` sin nombre ni correo, por lo que no queda dato personal ahi.
Si el contacto escribio un mensaje con datos de terceros, tambien se elimina con la fila.

## 5. Supresion de un corredor

1. Reasignar o archivar sus propiedades y clientes (`owner_id` es `on delete restrict`: no se puede borrar un
   perfil con datos propios).
2. Eliminar la cuenta desde Usuarios > Eliminar (usa la Admin API de Auth; el perfil cae por cascada).
3. La actividad conserva `actor_id` en `null` (`on delete set null`).

## 6. Retiro del consentimiento

Equivale a supresion del contacto (seccion 4) si el titular lo pide asi.

## 7. Bloqueo temporal

Cambiar el estado del cliente a `descartado` y no contactarlo mientras dure el bloqueo.

## Pendiente de definir con el abogado

Plazos legales exactos, politica de conservacion (`<PLAZO_DE_CONSERVACION>`) y proceso automatico de purga.
