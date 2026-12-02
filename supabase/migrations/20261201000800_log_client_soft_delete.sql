-- El borrado de clientes es logico (deleted_at): se registra en el centro de actividad.
-- Solo se vigila deleted_at; el resto de ediciones (datos personales) no se registran.
drop trigger clients_activity on public.clients;
create trigger clients_activity after insert or update or delete on public.clients
  for each row execute function private.log_row_change('', 'deleted_at');
