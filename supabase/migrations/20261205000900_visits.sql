-- Agenda de visitas: cada ejecutivo publica horarios (maximo un mes hacia adelante) y los clientes
-- reservan desde la ficha de una propiedad. Un horario no puede reservarse dos veces: lo garantiza
-- un indice unico parcial, no el codigo de la aplicacion.

create type public.visit_status as enum ('pendiente', 'confirmada', 'realizada', 'cancelada');

create table public.visit_slots (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  starts_at  timestamptz(0) not null,
  ends_at    timestamptz(0) not null,
  created_at timestamptz(3) not null default now(),
  check (ends_at > starts_at and ends_at - starts_at <= interval '4 hours'),
  unique (owner_id, starts_at)
);
create index visit_slots_owner_start_idx on public.visit_slots (owner_id, starts_at);

-- El calendario publico abarca como maximo 31 dias desde hoy y no admite horarios en el pasado.
create or replace function private.guard_visit_slot()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.starts_at < now() - interval '5 minutes' then
    raise exception 'No se pueden crear horarios en el pasado' using errcode = '23514';
  end if;
  if new.starts_at > now() + interval '31 days' then
    raise exception 'El calendario abarca como maximo un mes' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger visit_slots_guard before insert on public.visit_slots
  for each row execute function private.guard_visit_slot();

create table public.visit_requests (
  id              uuid primary key default gen_random_uuid(),
  slot_id         uuid not null references public.visit_slots (id) on delete restrict,
  owner_id        uuid not null references public.profiles (id) on delete cascade,
  property_id     uuid references public.properties (id) on delete set null,
  -- Copia del titulo: el historial se entiende aunque la propiedad cambie o se elimine.
  property_title  text not null,
  name            text not null check (char_length(name) between 2 and 80),
  email           text not null check (char_length(email) <= 254),
  phone           text not null check (phone ~ '^\+?[0-9 ()-]{6,20}$'),
  message         text check (message is null or char_length(message) <= 1000),
  status          public.visit_status not null default 'pendiente',
  consent_at      timestamptz(3) not null default now(),
  consent_version text not null,
  read_at         timestamptz(3),
  created_at      timestamptz(3) not null default now(),
  updated_at      timestamptz(3) not null default now()
);
-- Un horario solo puede tener una visita vigente; al cancelarla vuelve a quedar libre.
create unique index visit_requests_active_slot_idx on public.visit_requests (slot_id)
  where status <> 'cancelada';
create index visit_requests_owner_idx on public.visit_requests (owner_id, created_at desc);
create index visit_requests_unread_idx on public.visit_requests (owner_id) where read_at is null;

create trigger visit_requests_set_updated_at before update on public.visit_requests
  for each row execute function private.set_updated_at();

alter table public.visit_slots enable row level security;
alter table public.visit_requests enable row level security;

create policy visit_slots_select on public.visit_slots for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')));
create policy visit_slots_insert on public.visit_slots for insert to authenticated
  with check (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')));
create policy visit_slots_delete on public.visit_slots for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')));

create policy visit_requests_select on public.visit_requests for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')));
create policy visit_requests_update on public.visit_requests for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')))
  with check (owner_id = (select auth.uid()) or (select private.has_permission('clients.manage_all')));

revoke all on public.visit_slots, public.visit_requests from anon, authenticated;
grant select, insert, delete on public.visit_slots to authenticated;
grant select on public.visit_requests to authenticated;
grant update (status, read_at) on public.visit_requests to authenticated;
-- La web publica reserva con la clave de servicio, tras validar captcha, consentimiento y datos.
grant select, insert, update, delete on public.visit_slots, public.visit_requests to service_role;
