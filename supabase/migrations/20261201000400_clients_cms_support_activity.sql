-- Clientes (contactos/leads), contenidos de la web, soporte y centro de actividad.

-- ---------------------------------------------------------------------------
-- Clientes. Datos personales de terceros: minimizados y con registro de consentimiento
-- (Ley 21.719). Los contactos del formulario publico se insertan desde el servidor.
-- ---------------------------------------------------------------------------
create type public.client_source as enum ('manual', 'web');
create type public.client_status as enum ('nuevo', 'contactado', 'en_proceso', 'cerrado', 'descartado');

create table public.clients (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.profiles (id) on delete restrict,
  property_id      uuid references public.properties (id) on delete set null,
  first_name       text not null check (char_length(first_name) between 1 and 80),
  last_name        text check (last_name is null or char_length(last_name) <= 80),
  email            extensions.citext check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+$')),
  phone            text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,20}$'),
  message          text check (message is null or char_length(message) <= 2000),
  notes            text check (notes is null or char_length(notes) <= 5000),
  source           public.client_source not null default 'manual',
  status           public.client_status not null default 'nuevo',
  consent_at       timestamptz(3),
  consent_version  text,
  deleted_at       timestamptz(3),
  created_at       timestamptz(3) not null default now(),
  updated_at       timestamptz(3) not null default now(),
  constraint client_has_contact check (email is not null or phone is not null),
  constraint web_client_has_consent check (source <> 'web' or (consent_at is not null and consent_version is not null))
);
create index clients_owner_idx on public.clients (owner_id, created_at desc, id desc) where deleted_at is null;
create index clients_property_idx on public.clients (property_id) where property_id is not null;

create trigger clients_set_updated_at before update on public.clients
  for each row execute function private.set_updated_at();

create or replace function private.guard_client_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.has_permission('clients.manage_all') then
    if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then
      raise exception 'No autorizado a cambiar el propietario del cliente' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger clients_guard_write before insert or update on public.clients
  for each row execute function private.guard_client_write();

alter table public.clients enable row level security;
revoke all on public.clients from anon, authenticated;
grant select, insert, update, delete on public.clients to authenticated;

create policy clients_select on public.clients for select to authenticated
  using (
    (owner_id = (select auth.uid()) and (select private.has_permission('clients.manage_own')))
    or (select private.has_permission('clients.manage_all'))
  );
create policy clients_insert on public.clients for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) and (select private.has_permission('clients.manage_own')))
    or (select private.has_permission('clients.manage_all'))
  );
create policy clients_update on public.clients for update to authenticated
  using (
    (owner_id = (select auth.uid()) and (select private.has_permission('clients.manage_own')))
    or (select private.has_permission('clients.manage_all'))
  )
  with check (
    (owner_id = (select auth.uid()) and (select private.has_permission('clients.manage_own')))
    or (select private.has_permission('clients.manage_all'))
  );
create policy clients_delete on public.clients for delete to authenticated
  using (
    (owner_id = (select auth.uid()) and (select private.has_permission('clients.manage_own')))
    or (select private.has_permission('clients.manage_all'))
  );

-- ---------------------------------------------------------------------------
-- CMS: secciones de contenido por pagina e idioma (locale listo para multi-idioma).
-- ---------------------------------------------------------------------------
create table public.cms_sections (
  id            uuid primary key default gen_random_uuid(),
  page_key      text not null check (page_key ~ '^[a-z0-9_-]{1,60}$'),
  section_key   text not null check (section_key ~ '^[a-z0-9_-]{1,60}$'),
  locale        text not null default 'es' check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  content       jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object' and pg_column_size(content) <= 200000),
  is_published  boolean not null default true,
  updated_by    uuid references public.profiles (id) on delete set null,
  updated_at    timestamptz(3) not null default now(),
  unique (page_key, section_key, locale)
);

create trigger cms_sections_set_updated_at before update on public.cms_sections
  for each row execute function private.set_updated_at();

alter table public.cms_sections enable row level security;
revoke all on public.cms_sections from anon, authenticated;
grant select on public.cms_sections to anon, authenticated;
grant insert, update, delete on public.cms_sections to authenticated;

create policy cms_select_public on public.cms_sections for select to anon, authenticated
  using (is_published);
create policy cms_select_editor on public.cms_sections for select to authenticated
  using ((select private.has_permission('cms.manage')));
create policy cms_write on public.cms_sections for all to authenticated
  using ((select private.has_permission('cms.manage')))
  with check ((select private.has_permission('cms.manage')));

-- ---------------------------------------------------------------------------
-- Soporte
-- ---------------------------------------------------------------------------
create type public.ticket_status as enum ('abierto', 'en_curso', 'resuelto', 'cerrado');

create table public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles (id) on delete cascade,
  subject     text not null check (char_length(subject) between 3 and 140),
  status      public.ticket_status not null default 'abierto',
  created_at  timestamptz(3) not null default now(),
  updated_at  timestamptz(3) not null default now()
);
create index support_tickets_author_idx on public.support_tickets (author_id, created_at desc);
create index support_tickets_status_idx on public.support_tickets (status, created_at desc);

create table public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.support_tickets (id) on delete cascade,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 5000),
  created_at  timestamptz(3) not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);

create trigger support_tickets_set_updated_at before update on public.support_tickets
  for each row execute function private.set_updated_at();

-- Solo quien atiende soporte puede cambiar el estado del ticket o su autor.
create or replace function private.guard_ticket_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.has_permission('support.manage') then
    if new.author_id is distinct from old.author_id or new.status is distinct from old.status then
      raise exception 'No autorizado a modificar el estado del ticket' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger support_tickets_guard_update before update on public.support_tickets
  for each row execute function private.guard_ticket_update();

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
revoke all on public.support_tickets, public.support_messages from anon, authenticated;
grant select, insert, update on public.support_tickets to authenticated;
grant select, insert on public.support_messages to authenticated;

create policy tickets_select on public.support_tickets for select to authenticated
  using (author_id = (select auth.uid()) or (select private.has_permission('support.manage')));
create policy tickets_insert on public.support_tickets for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.has_permission('support.create')));
create policy tickets_update on public.support_tickets for update to authenticated
  using (author_id = (select auth.uid()) or (select private.has_permission('support.manage')))
  with check (author_id = (select auth.uid()) or (select private.has_permission('support.manage')));

create policy messages_select on public.support_messages for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id
      and (t.author_id = (select auth.uid()) or (select private.has_permission('support.manage')))
  ));
create policy messages_insert on public.support_messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and (t.author_id = (select auth.uid()) or (select private.has_permission('support.manage')))
    )
  );

-- ---------------------------------------------------------------------------
-- Centro de actividad: insercion solo por triggers (a prueba de manipulacion).
-- No registra datos personales: solo accion, entidad y una etiqueta no sensible.
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  action       text not null,
  entity_type  text not null,
  entity_id    uuid,
  label        text,
  created_at   timestamptz(3) not null default now()
);
create index activity_log_actor_idx on public.activity_log (actor_id, created_at desc);
create index activity_log_created_idx on public.activity_log (created_at desc);

create or replace function private.log_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_label text := left(v_row ->> nullif(tg_argv[0], ''), 140);
begin
  if tg_op = 'UPDATE' and nullif(tg_argv[1], '') is not null
     and to_jsonb(new) -> tg_argv[1] is not distinct from to_jsonb(old) -> tg_argv[1] then
    return new; -- solo se registran cambios del campo vigilado (p. ej. status)
  end if;

  insert into public.activity_log (actor_id, action, entity_type, entity_id, label)
  values ((select auth.uid()), tg_table_name || '.' || lower(tg_op), tg_table_name,
          (v_row ->> 'id')::uuid, v_label);
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger properties_activity after insert or update or delete on public.properties
  for each row execute function private.log_row_change('title', 'status');
create trigger clients_activity after insert or delete on public.clients
  for each row execute function private.log_row_change();
create trigger cms_sections_activity after insert or update or delete on public.cms_sections
  for each row execute function private.log_row_change('section_key');
create trigger profiles_activity after update on public.profiles
  for each row execute function private.log_row_change('', 'status');

alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;

create policy activity_select on public.activity_log for select to authenticated
  using (actor_id = (select auth.uid()) or (select private.has_permission('activity.read_all')));
