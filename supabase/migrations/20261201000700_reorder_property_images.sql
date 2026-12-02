-- Reordena las imagenes de una propiedad en una sola operacion. La posicion 0 es la portada.
-- SECURITY INVOKER: la RLS de property_images decide quien puede hacerlo.
create or replace function public.reorder_property_images(p_property_id uuid, p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_expected integer;
  v_updated integer;
begin
  if p_ids is null or cardinality(p_ids) = 0 then
    raise exception 'Lista de imagenes vacia' using errcode = 'P0001';
  end if;
  if cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) as x) then
    raise exception 'Imagenes repetidas' using errcode = 'P0001';
  end if;

  select count(*) into v_expected from public.property_images where property_id = p_property_id;
  if v_expected <> cardinality(p_ids) then
    raise exception 'La lista no coincide con las imagenes de la propiedad' using errcode = 'P0001';
  end if;

  -- La restriccion unique (property_id, position) es diferible: se valida al final de la sentencia.
  update public.property_images i
     set position = o.ord - 1
    from unnest(p_ids) with ordinality as o(id, ord)
   where i.id = o.id and i.property_id = p_property_id;
  get diagnostics v_updated = row_count;

  -- Si la RLS oculto filas o algun id no pertenece a la propiedad, no se aplica nada.
  if v_updated <> v_expected then
    raise exception 'No se pudo reordenar' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.reorder_property_images(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_property_images(uuid, uuid[]) to authenticated;
