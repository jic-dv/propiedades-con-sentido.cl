-- Se retira el centro de actividad: cada cambio en propiedades, clientes, contenidos y perfiles insertaba
-- una fila en activity_log y la tabla crecia sin limite con datos de poco uso. Se eliminan sus triggers,
-- la funcion que escribia, la tabla (con sus filas) y el permiso para verla.

drop trigger if exists properties_activity on public.properties;
drop trigger if exists clients_activity on public.clients;
drop trigger if exists cms_sections_activity on public.cms_sections;
drop trigger if exists profiles_activity on public.profiles;

drop function if exists private.log_row_change();

drop table if exists public.activity_log;

-- role_permissions referencia permissions con on delete cascade: se quita de todos los roles.
delete from public.permissions where key = 'activity.read_all';
