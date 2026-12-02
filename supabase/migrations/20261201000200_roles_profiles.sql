-- Roles, permisos y perfiles. Los permisos son un catalogo fijo definido por el codigo;
-- los roles y su asignacion de permisos son editables desde el panel.

create table public.permissions (
  key         text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.roles (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique check (key ~ '^[a-z][a-z0-9_]{1,31}$'),
  name       text not null check (char_length(name) between 2 and 60),
  is_system  boolean not null default false,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now()
);

create table public.role_permissions (
  role_id        uuid not null references public.roles (id) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_id, permission_key)
);

create type public.profile_status as enum ('pending', 'active', 'disabled');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       extensions.citext not null,
  first_name  text not null check (char_length(first_name) between 1 and 80),
  last_name   text not null check (char_length(last_name) between 1 and 80),
  phone       text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,20}$'),
  avatar_key  text,
  role_id     uuid not null references public.roles (id) on delete restrict,
  status      public.profile_status not null default 'pending',
  created_at  timestamptz(3) not null default now(),
  updated_at  timestamptz(3) not null default now()
);
create index profiles_role_id_idx on public.profiles (role_id);
create index profiles_status_idx on public.profiles (status);
create index profiles_name_trgm_idx on public.profiles
  using gin ((first_name || ' ' || last_name) extensions.gin_trgm_ops);

create trigger roles_set_updated_at before update on public.roles
  for each row execute function private.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Datos de referencia (idempotentes).
insert into public.permissions (key, description) values
  ('properties.create',      'Crear, editar y eliminar propiedades propias'),
  ('properties.publish',     'Publicar propiedades en la web'),
  ('properties.manage_all',  'Ver y gestionar propiedades de todos los corredores'),
  ('clients.manage_own',     'Gestionar clientes propios'),
  ('clients.manage_all',     'Ver y gestionar clientes de todos los corredores'),
  ('users.read',             'Ver usuarios y sus perfiles'),
  ('users.manage',           'Aprobar, deshabilitar y cambiar el rol de usuarios'),
  ('roles.manage',           'Crear roles y asignar permisos'),
  ('cms.manage',             'Editar los contenidos de la web'),
  ('support.create',         'Abrir solicitudes de soporte'),
  ('support.manage',         'Atender todas las solicitudes de soporte'),
  ('activity.read_all',      'Ver el centro de actividad completo'),
  ('dashboard.read_all',     'Ver estadisticas globales')
on conflict (key) do update set description = excluded.description;

insert into public.roles (key, name, is_system) values
  ('superadmin', 'Superadministrador', true),
  ('corredor',   'Corredor',           true)
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key
from public.roles r
join (values
  ('properties.create'), ('properties.publish'), ('clients.manage_own'), ('support.create')
) as p(key) on true
where r.key = 'corredor'
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Autorizacion. SECURITY DEFINER para evitar recursion de RLS sobre profiles.
-- Un usuario pendiente o deshabilitado no tiene ningun permiso.
-- ---------------------------------------------------------------------------
create or replace function private.has_permission(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = (select auth.uid())
      and p.status = 'active'
      and (
        r.key = 'superadmin'
        or exists (
          select 1 from public.role_permissions rp
          where rp.role_id = r.id and rp.permission_key = p_key
        )
      )
  );
$$;

create or replace function private.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = (select auth.uid()) and p.status = 'active' and r.key = 'superadmin'
  );
$$;

grant execute on function private.has_permission(text) to authenticated;
grant execute on function private.is_superadmin() to authenticated;

-- ---------------------------------------------------------------------------
-- Alta de perfil al registrarse. El rol y el estado NUNCA vienen del cliente.
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role uuid;
begin
  select id into v_role from public.roles where key = 'corredor';

  insert into public.profiles (id, email, first_name, last_name, role_id, status)
  values (
    new.id,
    new.email,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), 80),
    left(btrim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), 80),
    v_role,
    'pending'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_user_email();

-- ---------------------------------------------------------------------------
-- Guardas de integridad.
-- auth.uid() nulo = backend de confianza (service role, migraciones): se permite.
-- ---------------------------------------------------------------------------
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
  end if;
  return new;
end;
$$;

create trigger profiles_guard_update before update on public.profiles
  for each row execute function private.guard_profile_update();

-- Siempre debe quedar al menos un superadministrador activo.
create or replace function private.guard_last_superadmin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_super uuid;
  v_remaining int;
begin
  select id into v_super from public.roles where key = 'superadmin';

  if old.role_id = v_super and old.status = 'active'
     and (tg_op = 'DELETE' or new.role_id <> v_super or new.status <> 'active') then
    select count(*) into v_remaining
    from public.profiles
    where role_id = v_super and status = 'active' and id <> old.id;
    if v_remaining = 0 then
      raise exception 'Debe existir al menos un superadministrador activo' using errcode = 'P0001';
    end if;
  end if;

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger profiles_guard_last_superadmin
  before update or delete on public.profiles
  for each row execute function private.guard_last_superadmin();

-- Los roles de sistema no se eliminan ni se renombran su clave; superadmin no se edita.
create or replace function private.guard_system_roles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.is_system then
    raise exception 'Los roles de sistema no se pueden eliminar' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and old.is_system and new.key is distinct from old.key then
    raise exception 'No se puede cambiar la clave de un rol de sistema' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger roles_guard_system before update or delete on public.roles
  for each row execute function private.guard_system_roles();

-- Evita editar permisos del superadmin (siempre los tiene todos, de forma implicita).
create or replace function private.guard_superadmin_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role uuid := coalesce(new.role_id, old.role_id);
begin
  if exists (select 1 from public.roles where id = v_role and key = 'superadmin') then
    raise exception 'El superadministrador tiene todos los permisos de forma implicita'
      using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger role_permissions_guard_superadmin
  before insert or update or delete on public.role_permissions
  for each row execute function private.guard_superadmin_permissions();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;

revoke all on public.permissions, public.roles, public.role_permissions, public.profiles
  from anon, authenticated;
grant select on public.permissions, public.roles, public.role_permissions to authenticated;
grant insert, update, delete on public.roles, public.role_permissions to authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, avatar_key, role_id, status)
  on public.profiles to authenticated;

create policy permissions_select on public.permissions
  for select to authenticated using (true);

create policy roles_select on public.roles
  for select to authenticated using (true);
create policy roles_write on public.roles
  for all to authenticated
  using ((select private.has_permission('roles.manage')))
  with check ((select private.has_permission('roles.manage')));

create policy role_permissions_select on public.role_permissions
  for select to authenticated using (true);
create policy role_permissions_write on public.role_permissions
  for all to authenticated
  using ((select private.has_permission('roles.manage')))
  with check ((select private.has_permission('roles.manage')));

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.has_permission('users.read')));
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.has_permission('users.manage')))
  with check (id = (select auth.uid()) or (select private.has_permission('users.manage')));

-- Eliminar usuarios se hace con la Admin API de Auth desde el servidor (cascada a profiles).
