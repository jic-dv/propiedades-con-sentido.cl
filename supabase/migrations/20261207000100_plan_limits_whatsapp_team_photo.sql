-- 1) Foto propia de "Nuestro equipo": cuadrada, la administra solo quien gestiona usuarios.
alter table public.profiles add column team_photo_key text check (team_photo_key is null or char_length(team_photo_key) <= 300);
grant update (team_photo_key) on public.profiles to authenticated;

create or replace function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.has_permission('users.manage') then
    if new.id is distinct from old.id
       or new.email is distinct from old.email
       or new.role_id is distinct from old.role_id
       or new.status is distinct from old.status then
      raise exception 'No autorizado a modificar rol, estado o correo' using errcode = '42501';
    end if;
    if new.team_verified_at is distinct from old.team_verified_at
       or new.team_title is distinct from old.team_title
       or new.team_communes is distinct from old.team_communes
       or new.team_code is distinct from old.team_code
       or new.team_email is distinct from old.team_email
       or new.team_form is distinct from old.team_form
       or new.team_position is distinct from old.team_position
       or new.team_photo_key is distinct from old.team_photo_key then
      raise exception 'No autorizado a modificar los datos del equipo' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- 2) Plan: maximo 50 propiedades (sin contar las eliminadas) y 30 imagenes por propiedad.
create or replace function private.limit_properties()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.properties where deleted_at is null) >= 50 then
    raise exception 'LIMIT_PROPERTIES' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger properties_limit before insert on public.properties
  for each row execute function private.limit_properties();

-- Ya existia el trigger property_images_limit (60): se reemplaza el cuerpo de su funcion por el limite del plan.
create or replace function private.guard_image_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.property_images where property_id = new.property_id) >= 30 then
    raise exception 'LIMIT_IMAGES' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- 3) Un administrador (superadministrador) no baja de rol: queda bloqueado para todos los usuarios con sesion.
create or replace function private.guard_superadmin_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
     and new.role_id is distinct from old.role_id
     and old.role_id = (select id from public.roles where key = 'superadmin') then
    raise exception 'ROLE_LOCKED' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_superadmin_role before update on public.profiles
  for each row execute function private.guard_superadmin_role();

-- 4) Consultas por WhatsApp: se registran antes de abrir el chat del ejecutivo. Las escribe la web con la clave
-- de servicio; solo quien gestiona todos los clientes (administracion) las lee.
create table public.whatsapp_leads (
  id             uuid primary key default gen_random_uuid(),
  first_name     text not null check (char_length(first_name) between 1 and 80),
  last_name      text not null check (char_length(last_name) between 1 and 80),
  phone          text not null check (char_length(phone) between 8 and 24),
  property_id    uuid references public.properties (id) on delete set null,
  property_title text check (property_title is null or char_length(property_title) <= 200),
  broker_id      uuid references public.profiles (id) on delete set null,
  broker_name    text check (broker_name is null or char_length(broker_name) <= 200),
  consent_version text,
  read_at        timestamptz(3),
  created_at     timestamptz(3) not null default now()
);
create index whatsapp_leads_created_idx on public.whatsapp_leads (created_at desc);
create index whatsapp_leads_unread_idx on public.whatsapp_leads (created_at desc) where read_at is null;

alter table public.whatsapp_leads enable row level security;
revoke all on public.whatsapp_leads from anon, authenticated;
grant select on public.whatsapp_leads to authenticated;
grant update (read_at) on public.whatsapp_leads to authenticated;

create policy whatsapp_leads_select on public.whatsapp_leads for select to authenticated
  using ((select private.has_permission('clients.manage_all')));
create policy whatsapp_leads_update on public.whatsapp_leads for update to authenticated
  using ((select private.has_permission('clients.manage_all')))
  with check ((select private.has_permission('clients.manage_all')));
