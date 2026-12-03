-- Las solicitudes del formulario tambien se marcan como leidas (alimenta el pin rojo del menu).
alter table public.contact_requests add column read_at timestamptz(3);
create index contact_requests_unread_idx on public.contact_requests (created_at desc) where read_at is null;

grant update (read_at) on public.contact_requests to authenticated;
create policy contact_requests_update on public.contact_requests for update to authenticated
  using ((select private.has_permission('clients.manage_all')))
  with check ((select private.has_permission('clients.manage_all')));
