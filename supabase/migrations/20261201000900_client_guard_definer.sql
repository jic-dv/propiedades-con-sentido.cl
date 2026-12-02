-- El formulario publico inserta clientes con la clave de servicio (rol service_role), que no tiene acceso al
-- esquema private. El guard del cliente referencia private.has_permission() y fallaba con
-- "permission denied for schema private". Pasa a SECURITY DEFINER para no abrir el esquema a mas roles.
-- Sigue sin tener efecto cuando no hay sesion (auth.uid() es null): el guard solo restringe a usuarios.
alter function private.guard_client_write() security definer;
