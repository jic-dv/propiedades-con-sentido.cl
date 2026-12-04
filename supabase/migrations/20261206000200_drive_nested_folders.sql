-- Carpetas dentro de carpetas (recursivo). Eliminar una carpeta elimina todo su subarbol.

alter table public.drive_folders
  add column parent_id uuid references public.drive_folders (id) on delete cascade;
create index drive_folders_parent_idx on public.drive_folders (parent_id);

-- La carpeta padre debe ser del mismo espacio, no puede ser ella misma ni una descendiente (sin ciclos)
-- y el arbol admite como maximo 8 niveles.
create or replace function private.guard_drive_folder()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  depth int := 1;
  cursor_id uuid := new.parent_id;
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'Una carpeta no puede estar dentro de si misma' using errcode = '23514';
  end if;
  if not exists (
    select 1 from public.drive_folders p where p.id = new.parent_id and p.section = new.section
  ) then
    raise exception 'La carpeta no pertenece a este espacio' using errcode = '23514';
  end if;
  while cursor_id is not null loop
    if cursor_id = new.id then
      raise exception 'Una carpeta no puede moverse dentro de su propio contenido' using errcode = '23514';
    end if;
    depth := depth + 1;
    if depth > 8 then
      raise exception 'Se admiten como maximo 8 niveles de carpetas' using errcode = '23514';
    end if;
    select p.parent_id into cursor_id from public.drive_folders p where p.id = cursor_id;
  end loop;
  return new;
end;
$$;
create trigger drive_folders_guard before insert or update of parent_id, section on public.drive_folders
  for each row execute function private.guard_drive_folder();
