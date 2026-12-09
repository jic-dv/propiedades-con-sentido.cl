-- Solicitudes de colaboracion inmobiliaria ("Captacion compartida con nosotros"): las envia otra corredora o
-- corredor desde el pie de la web para proponer captacion compartida, canje o colaboracion en otra region.
-- Las escribe el servidor con la clave de servicio tras validar captcha, consentimiento y datos; solo la
-- administracion las lee. Los enlaces a redes sociales sirven para verificar que la persona es corredora.
create table public.alliance_requests (
  id              uuid primary key default gen_random_uuid(),
  first_name      text not null check (char_length(first_name) between 1 and 80),
  last_name       text not null check (char_length(last_name) between 1 and 80),
  role            text not null check (char_length(role) between 2 and 80),
  brokerage       text not null check (char_length(brokerage) between 2 and 120),
  proposal_type   text not null check (proposal_type in ('captacion_compartida', 'canje', 'otra_region', 'otro')),
  interest        text not null check (char_length(interest) between 10 and 1500),
  reason          text not null check (char_length(reason) between 10 and 1500),
  phone           text not null check (char_length(phone) between 8 and 24),
  email           text not null check (char_length(email) <= 254),
  social_links    text[] not null check (cardinality(social_links) between 1 and 3),
  consent_version text,
  read_at         timestamptz(3),
  created_at      timestamptz(3) not null default now()
);
create index alliance_requests_created_idx on public.alliance_requests (created_at desc);
create index alliance_requests_unread_idx on public.alliance_requests (created_at desc) where read_at is null;

alter table public.alliance_requests enable row level security;
revoke all on public.alliance_requests from anon, authenticated;
grant select on public.alliance_requests to authenticated;
grant update (read_at) on public.alliance_requests to authenticated;

create policy alliance_requests_select on public.alliance_requests for select to authenticated
  using ((select private.has_permission('clients.manage_all')));
create policy alliance_requests_update on public.alliance_requests for update to authenticated
  using ((select private.has_permission('clients.manage_all')))
  with check ((select private.has_permission('clients.manage_all')));
