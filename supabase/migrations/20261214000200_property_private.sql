-- Datos internos de una propiedad (comision, deudas, direccion completa, llaves...). Van en una tabla
-- aparte porque cualquier usuario autenticado puede leer las filas publicadas de `properties`: aqui solo
-- entran quien publico la propiedad y quien administra todas. El rol anonimo no tiene acceso.

create table public.property_private (
  property_id uuid primary key references public.properties (id) on delete cascade,
  data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 4000)
);

alter table public.property_private enable row level security;

revoke all on public.property_private from anon, authenticated;
grant select, insert, update on public.property_private to authenticated;
grant all on public.property_private to service_role;

create policy property_private_manage on public.property_private
  for all to authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and (p.owner_id = (select auth.uid()) or (select private.has_permission('properties.manage_all')))
    )
  )
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and (p.owner_id = (select auth.uid()) or (select private.has_permission('properties.manage_all')))
    )
  );
