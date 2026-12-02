-- Reemplaza de forma atomica los permisos de un rol. SECURITY INVOKER: las politicas
-- RLS de role_permissions (roles.manage) siguen aplicando al usuario que llama.
create or replace function public.set_role_permissions(p_role_id uuid, p_keys text[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (select 1 from public.roles where id = p_role_id and key = 'superadmin') then
    raise exception 'El superadministrador tiene todos los permisos de forma implicita'
      using errcode = 'P0001';
  end if;

  delete from public.role_permissions where role_id = p_role_id;

  insert into public.role_permissions (role_id, permission_key)
  select p_role_id, k from unnest(coalesce(p_keys, '{}')) as k;
end;
$$;

revoke execute on function public.set_role_permissions(uuid, text[]) from public, anon;
grant execute on function public.set_role_permissions(uuid, text[]) to authenticated;
