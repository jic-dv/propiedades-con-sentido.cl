# Crear el primer superadministrador (produccion)

No existe ruta publica para crear superadmins: el registro siempre produce un corredor pendiente.

1. La persona se registra desde `/registro` y confirma su correo.
2. En el SQL Editor de Supabase (o con una conexion de administracion), ejecutar:

```sql
update public.profiles
set role_id = (select id from public.roles where key = 'superadmin'),
    status = 'active'
where email = 'correo@dominio.cl';
```

3. Verificar que puede ingresar a `/panel` y ver el menu de Usuarios y Roles.
4. Activar MFA para esa cuenta.

Notas:

- Siempre debe existir al menos un superadmin activo (lo impone un trigger).
- Registrar la operacion en el registro de cambios del equipo: este paso se hace fuera de la aplicacion.
