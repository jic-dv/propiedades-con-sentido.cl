-- Seccion publica "Nuestro equipo": ejecutivos verificados por la administracion.
-- Todos estos datos los gestiona solo la administracion (el rol authenticated solo puede actualizar
-- las columnas listadas en 20261201000200, que no incluyen estas). La web publica expone unicamente
-- nombre, foto, cargo, comunas, codigo y correo institucional; nunca el telefono ni el correo personal.

alter table public.profiles
  add column team_verified_at timestamptz(3),
  add column team_title       text check (team_title in ('ejecutivo', 'ejecutiva')),
  add column team_communes    text[] not null default '{}',
  add column team_code        text unique check (team_code is null or team_code ~ '^[A-Z0-9-]{3,20}$'),
  add column team_email       text check (team_email is null or team_email ~ '^[^@\s]+@[^@\s]+$'),
  add column team_form        boolean not null default true,
  add column team_position    integer not null default 0;

create index profiles_team_idx on public.profiles (team_position)
  where team_verified_at is not null;

create sequence public.team_code_seq start 1;

-- Al verificar a alguien sin codigo, se le asigna el siguiente: PCS-0001, PCS-0002...
create or replace function private.assign_team_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.team_verified_at is not null and new.team_code is null then
    new.team_code := 'PCS-' || lpad(nextval('public.team_code_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger profiles_assign_team_code
  before insert or update on public.profiles
  for each row execute function private.assign_team_code();

-- Solo quien gestiona usuarios puede cambiar los datos del equipo (la propia persona no puede
-- verificarse ni cambiar su codigo): se amplia la guarda y se habilitan las columnas.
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
       or new.team_position is distinct from old.team_position then
      raise exception 'No autorizado a modificar los datos del equipo' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

grant update (team_verified_at, team_title, team_communes, team_code, team_email, team_form, team_position)
  on public.profiles to authenticated;
