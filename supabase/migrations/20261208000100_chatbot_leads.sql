-- Solicitudes que deja un cliente desde el asistente virtual (chatbot) de la web. Las escribe el servidor con la
-- clave de servicio, despues de validar nombre, apellido y telefono; solo la administracion las lee.
--  channel = 'mensaje'  : pidio que lo contacten (deja su consulta).
--  channel = 'whatsapp' : se le derivo al WhatsApp del ejecutivo responsable de la propiedad.
create table public.chatbot_leads (
  id              uuid primary key default gen_random_uuid(),
  first_name      text not null check (char_length(first_name) between 1 and 80),
  last_name       text not null check (char_length(last_name) between 1 and 80),
  phone           text not null check (char_length(phone) between 8 and 24),
  channel         text not null check (channel in ('mensaje', 'whatsapp')),
  topic           text not null check (topic in ('propiedad', 'busqueda', 'propietario', 'servicios', 'equipo', 'otro')),
  message         text check (message is null or char_length(message) <= 500),
  property_id     uuid references public.properties (id) on delete set null,
  property_title  text check (property_title is null or char_length(property_title) <= 200),
  broker_id       uuid references public.profiles (id) on delete set null,
  broker_name     text check (broker_name is null or char_length(broker_name) <= 200),
  consent_version text,
  read_at         timestamptz(3),
  created_at      timestamptz(3) not null default now()
);
create index chatbot_leads_created_idx on public.chatbot_leads (created_at desc);
create index chatbot_leads_unread_idx on public.chatbot_leads (created_at desc) where read_at is null;

alter table public.chatbot_leads enable row level security;
revoke all on public.chatbot_leads from anon, authenticated;
grant select on public.chatbot_leads to authenticated;
grant update (read_at) on public.chatbot_leads to authenticated;

create policy chatbot_leads_select on public.chatbot_leads for select to authenticated
  using ((select private.has_permission('clients.manage_all')));
create policy chatbot_leads_update on public.chatbot_leads for update to authenticated
  using ((select private.has_permission('clients.manage_all')))
  with check ((select private.has_permission('clients.manage_all')));
