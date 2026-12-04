-- Modulo Drive: carpetas y archivos en dos espacios ("links" = Links de interes, "archivos" = Archivos de utilidad).
-- Lectura para quien tenga drive.read; crear/editar/eliminar se controlan por permiso desde Roles y permisos.
-- Los archivos viven en el almacenamiento de objetos; aqui solo se guarda su registro.

create type public.drive_section as enum ('links', 'archivos');

create table public.drive_folders (
  id         uuid primary key default gen_random_uuid(),
  section    public.drive_section not null,
  name       text not null check (char_length(btrim(name)) between 1 and 80),
  color      text not null default 'gris'
             check (color in ('gris', 'azul', 'verde', 'fucsia', 'naranja', 'amarillo', 'morado', 'rojo')),
  owner_id   uuid references public.profiles (id) on delete set null,
  -- Copia del nombre: quien lee no necesita acceso a profiles para ver el propietario.
  owner_name text not null,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now()
);
create index drive_folders_section_idx on public.drive_folders (section, created_at);

create table public.drive_files (
  id          uuid primary key default gen_random_uuid(),
  section     public.drive_section not null,
  -- Sin carpeta: archivo suelto en la raiz del espacio. Eliminar la carpeta elimina sus archivos.
  folder_id   uuid references public.drive_folders (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  ext         text not null check (ext ~ '^[a-z0-9]{1,5}$'),
  storage_key text not null unique,
  size_bytes  bigint not null check (size_bytes > 0 and size_bytes <= 15 * 1024 * 1024),
  owner_id    uuid references public.profiles (id) on delete set null,
  owner_name  text not null,
  created_at  timestamptz(3) not null default now(),
  updated_at  timestamptz(3) not null default now()
);
create index drive_files_folder_idx on public.drive_files (folder_id);
create index drive_files_section_idx on public.drive_files (section, created_at);

create trigger drive_folders_set_updated_at before update on public.drive_folders
  for each row execute function private.set_updated_at();
create trigger drive_files_set_updated_at before update on public.drive_files
  for each row execute function private.set_updated_at();

-- Un archivo solo puede estar en una carpeta de su mismo espacio.
create or replace function private.guard_drive_file()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.folder_id is not null and not exists (
    select 1 from public.drive_folders f where f.id = new.folder_id and f.section = new.section
  ) then
    raise exception 'La carpeta no pertenece a este espacio' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger drive_files_guard before insert or update of folder_id, section on public.drive_files
  for each row execute function private.guard_drive_file();

-- Permisos.
insert into public.permissions (key, description) values
  ('drive.read',   'Ver y descargar carpetas y archivos del Drive'),
  ('drive.create', 'Crear carpetas y subir archivos al Drive'),
  ('drive.edit',   'Renombrar, cambiar color, actualizar y mover elementos del Drive'),
  ('drive.delete', 'Eliminar carpetas y archivos del Drive')
on conflict (key) do update set description = excluded.description;

-- Por defecto el rol Ejecutivo (clave interna "corredor") solo lee. El superadministrador tiene todo.
insert into public.role_permissions (role_id, permission_key)
select r.id, 'drive.read' from public.roles r where r.key = 'corredor'
on conflict do nothing;

-- RLS.
alter table public.drive_folders enable row level security;
alter table public.drive_files enable row level security;
revoke all on public.drive_folders, public.drive_files from anon, authenticated, service_role;
grant select, insert, update, delete on public.drive_folders, public.drive_files to authenticated;

create policy drive_folders_select on public.drive_folders for select to authenticated
  using ((select private.has_permission('drive.read')));
create policy drive_folders_insert on public.drive_folders for insert to authenticated
  with check ((select private.has_permission('drive.create')) and owner_id = (select auth.uid()));
create policy drive_folders_update on public.drive_folders for update to authenticated
  using ((select private.has_permission('drive.edit')))
  with check ((select private.has_permission('drive.edit')));
create policy drive_folders_delete on public.drive_folders for delete to authenticated
  using ((select private.has_permission('drive.delete')));

create policy drive_files_select on public.drive_files for select to authenticated
  using ((select private.has_permission('drive.read')));
create policy drive_files_insert on public.drive_files for insert to authenticated
  with check ((select private.has_permission('drive.create')) and owner_id = (select auth.uid()));
create policy drive_files_update on public.drive_files for update to authenticated
  using ((select private.has_permission('drive.edit')))
  with check ((select private.has_permission('drive.edit')));
create policy drive_files_delete on public.drive_files for delete to authenticated
  using ((select private.has_permission('drive.delete')));
