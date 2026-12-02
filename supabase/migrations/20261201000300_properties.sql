-- Ubicaciones, propiedades e imagenes.

create table public.regions (
  id    smallint primary key,
  name  text not null unique
);

create table public.communes (
  id         integer primary key,
  region_id  smallint not null references public.regions (id),
  name       text not null,
  unique (region_id, name)
);
create index communes_region_id_idx on public.communes (region_id);

create type public.property_operation as enum ('venta', 'arriendo');
create type public.property_type as enum
  ('casa', 'departamento', 'terreno', 'parcela', 'oficina', 'local', 'bodega', 'estacionamiento');
create type public.property_status as enum
  ('borrador', 'publicada', 'pausada', 'vendida', 'arrendada', 'archivada');
create type public.price_currency as enum ('CLP', 'UF', 'USD');

create table public.properties (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles (id) on delete restrict,
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title          text not null check (char_length(title) between 5 and 140),
  description    text not null default '' check (char_length(description) <= 10000),
  operation      public.property_operation not null,
  type           public.property_type not null,
  status         public.property_status not null default 'borrador',
  -- CLP sin decimales; UF y USD con 2 decimales.
  price          numeric(14, 2) not null check (price >= 0),
  currency       public.price_currency not null default 'CLP',
  common_expenses_clp integer check (common_expenses_clp is null or common_expenses_clp >= 0),
  bedrooms       smallint check (bedrooms between 0 and 50),
  bathrooms      smallint check (bathrooms between 0 and 50),
  parking_spots  smallint check (parking_spots between 0 and 50),
  built_area_m2  numeric(10, 2) check (built_area_m2 is null or built_area_m2 > 0),
  land_area_m2   numeric(12, 2) check (land_area_m2 is null or land_area_m2 > 0),
  commune_id     integer references public.communes (id),
  address        text check (address is null or char_length(address) <= 200),
  latitude       numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude      numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  features       jsonb not null default '{}'::jsonb check (jsonb_typeof(features) = 'object'),
  published_at   timestamptz(3),
  deleted_at     timestamptz(3),
  created_at     timestamptz(3) not null default now(),
  updated_at     timestamptz(3) not null default now(),
  constraint clp_is_integer check (currency <> 'CLP' or price = trunc(price)),
  constraint published_needs_location check (status <> 'publicada' or commune_id is not null)
);

-- Listado publico: solo publicadas y no eliminadas.
create index properties_public_idx on public.properties (published_at desc, id desc)
  where status = 'publicada' and deleted_at is null;
create index properties_public_filter_idx on public.properties (operation, type, commune_id)
  where status = 'publicada' and deleted_at is null;
-- Listado por corredor (paginacion por cursor).
create index properties_owner_idx on public.properties (owner_id, created_at desc, id desc)
  where deleted_at is null;
create index properties_title_trgm_idx on public.properties
  using gin (title extensions.gin_trgm_ops) where deleted_at is null;

create table public.property_images (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references public.properties (id) on delete cascade,
  -- Clave del objeto en el bucket (proveedor por definir). Nunca una URL completa.
  storage_key   text not null unique check (char_length(storage_key) between 5 and 300),
  position      integer not null check (position >= 0),
  alt           text check (alt is null or char_length(alt) <= 200),
  width         integer check (width is null or width > 0),
  height        integer check (height is null or height > 0),
  created_at    timestamptz(3) not null default now(),
  unique (property_id, position) deferrable initially deferred
);
create index property_images_property_idx on public.property_images (property_id, position);

create trigger properties_set_updated_at before update on public.properties
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Guardas
-- ---------------------------------------------------------------------------
create or replace function private.guard_property_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is not null then
    if tg_op = 'INSERT' then
      if new.owner_id <> v_uid and not private.has_permission('properties.manage_all') then
        raise exception 'No autorizado a crear propiedades para otro usuario' using errcode = '42501';
      end if;
    else
      if new.owner_id is distinct from old.owner_id
         and not private.has_permission('properties.manage_all') then
        raise exception 'No autorizado a cambiar el propietario' using errcode = '42501';
      end if;
    end if;

    if new.status = 'publicada'
       and (tg_op = 'INSERT' or old.status is distinct from 'publicada')
       and not (private.has_permission('properties.publish')
                or private.has_permission('properties.manage_all')) then
      raise exception 'No autorizado a publicar propiedades' using errcode = '42501';
    end if;
  end if;

  if new.status = 'publicada' and (tg_op = 'INSERT' or old.status is distinct from 'publicada') then
    new.published_at = coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create trigger properties_guard_write before insert or update on public.properties
  for each row execute function private.guard_property_write();

-- Maximo de imagenes por propiedad (control de abuso y de costo de almacenamiento).
create or replace function private.guard_image_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.property_images where property_id = new.property_id) >= 60 then
    raise exception 'Una propiedad admite como maximo 60 imagenes' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger property_images_limit before insert on public.property_images
  for each row execute function private.guard_image_limit();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.regions enable row level security;
alter table public.communes enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;

revoke all on public.regions, public.communes, public.properties, public.property_images
  from anon, authenticated;
grant select on public.regions, public.communes to anon, authenticated;
grant select on public.properties, public.property_images to anon, authenticated;
grant insert, update, delete on public.properties, public.property_images to authenticated;

create policy regions_select on public.regions for select to anon, authenticated using (true);
create policy communes_select on public.communes for select to anon, authenticated using (true);

create policy properties_select_public on public.properties
  for select to anon, authenticated
  using (status = 'publicada' and deleted_at is null);
create policy properties_select_owner on public.properties
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_permission('properties.manage_all')));
create policy properties_insert on public.properties
  for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
    or (select private.has_permission('properties.manage_all'))
  );
create policy properties_update on public.properties
  for update to authenticated
  using (
    (owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
    or (select private.has_permission('properties.manage_all'))
  )
  with check (
    (owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
    or (select private.has_permission('properties.manage_all'))
  );
create policy properties_delete on public.properties
  for delete to authenticated
  using (
    (owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
    or (select private.has_permission('properties.manage_all'))
  );

create policy property_images_select_public on public.property_images
  for select to anon, authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = property_id and p.status = 'publicada' and p.deleted_at is null
  ));
create policy property_images_select_owner on public.property_images
  for select to authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = property_id
      and (p.owner_id = (select auth.uid()) or (select private.has_permission('properties.manage_all')))
  ));
create policy property_images_write on public.property_images
  for all to authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = property_id
      and ((p.owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
           or (select private.has_permission('properties.manage_all')))
  ))
  with check (exists (
    select 1 from public.properties p
    where p.id = property_id
      and ((p.owner_id = (select auth.uid()) and (select private.has_permission('properties.create')))
           or (select private.has_permission('properties.manage_all')))
  ));

-- Datos publicos minimos del corredor para mostrar junto a la propiedad.
-- Vista con permisos del propietario: expone solo estas columnas, solo de corredores
-- activos con al menos una propiedad publicada.
create view public.public_brokers as
select p.id, p.first_name, p.last_name, p.avatar_key
from public.profiles p
where p.status = 'active'
  and exists (
    select 1 from public.properties pr
    where pr.owner_id = p.id and pr.status = 'publicada' and pr.deleted_at is null
  );
revoke all on public.public_brokers from anon, authenticated;
grant select on public.public_brokers to anon, authenticated;
