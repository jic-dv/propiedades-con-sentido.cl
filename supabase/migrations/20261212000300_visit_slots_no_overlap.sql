-- Los horarios de un mismo ejecutivo no pueden topar entre si (por ejemplo 09:00-10:00 y 09:30-10:30).
-- Publicar exactamente el mismo bloque dos veces sigue siendo inofensivo: el insert lo ignora por su indice unico.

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
  if exists (
    select 1
    from public.visit_slots s
    where s.owner_id = new.owner_id
      and s.starts_at < new.ends_at
      and s.ends_at > new.starts_at
      and not (s.starts_at = new.starts_at and s.ends_at = new.ends_at)
  ) then
    raise exception 'VISIT_SLOT_OVERLAP: el horario se topa con otro ya publicado' using errcode = '23514';
  end if;
  return new;
end;
$$;
