-- Solo quien administra soporte puede eliminar solicitudes (los mensajes se borran en cascada).
grant delete on public.support_tickets to authenticated;

create policy tickets_delete on public.support_tickets for delete to authenticated
  using ((select private.has_permission('support.manage')));
