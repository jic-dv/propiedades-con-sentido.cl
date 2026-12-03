-- Solicitudes del formulario de contacto del inicio (sin propiedad): las recibe la administracion.
-- La web escribe con la clave de servicio; solo quien gestiona todos los clientes puede leerlas.
create table public.contact_requests (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 2 and 80),
  email            text not null check (char_length(email) <= 254),
  phone            text,
  message          text not null check (char_length(message) between 5 and 2000),
  terms_accepted   boolean not null,
  consent_version  text,
  created_at       timestamptz(3) not null default now()
);
create index contact_requests_created_idx on public.contact_requests (created_at desc);

alter table public.contact_requests enable row level security;
revoke all on public.contact_requests from anon, authenticated;
grant select on public.contact_requests to authenticated;

create policy contact_requests_select on public.contact_requests for select to authenticated
  using ((select private.has_permission('clients.manage_all')));
