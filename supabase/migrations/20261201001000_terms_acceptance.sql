-- Registro de la aceptacion de terminos y privacidad de los corredores (Ley 21.719: poder acreditar
-- que version del texto se acepto y cuando). La version llega en los metadatos del registro; la fecha
-- la pone el servidor, nunca el cliente.
alter table public.profiles
  add column terms_accepted_at timestamptz(3),
  add column terms_version text check (terms_version is null or char_length(terms_version) <= 40);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role uuid;
  v_terms text := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'terms_version', '')), 40), '');
begin
  select id into v_role from public.roles where key = 'corredor';

  insert into public.profiles (id, email, first_name, last_name, role_id, status, terms_version, terms_accepted_at)
  values (
    new.id,
    new.email,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), 80),
    left(btrim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), 80),
    v_role,
    'pending',
    v_terms,
    case when v_terms is not null then now() end
  );
  return new;
end;
$$;

-- La aceptacion registrada no se edita desde la sesion de un usuario sin users.manage.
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
       or new.status is distinct from old.status
       or new.terms_accepted_at is distinct from old.terms_accepted_at
       or new.terms_version is distinct from old.terms_version then
      raise exception 'No autorizado a modificar rol, estado, correo o aceptacion de terminos' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
