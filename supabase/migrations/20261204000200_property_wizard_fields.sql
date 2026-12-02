-- Datos de la creacion de propiedades por pasos.
--
-- Los tipos "local" y "campo" pasan a "local_comercial" y "agricola" (los valores antiguos quedan en el
-- enum sin uso). Datos privados del corredor (observaciones, cliente vinculado, numero y letra exactos,
-- referencia) NO se otorgan al rol anonimo: la web los lee en el servidor solo si hay que mostrarlos.

update public.properties set type = 'agricola' where type = 'campo';
update public.properties set type = 'local_comercial' where type = 'local';

alter table public.properties
  add column customer_id uuid references public.clients (id) on delete set null,
  add column highlighted boolean not null default false,
  add column observations text check (observations is null or char_length(observations) <= 2000),
  add column available_from date,
  add column available_to date,
  add column address_number text check (address_number is null or char_length(address_number) <= 20),
  add column address_letter text check (address_letter is null or char_length(address_letter) <= 10),
  add column location_reference text
    check (location_reference is null or char_length(location_reference) <= 200),
  -- Datos que no se filtran ni ordenan en SQL: tipo de cocina, calefaccion, casa, seguridad, cobertura de
  -- estacionamiento, piso de la unidad y unidades por piso. La forma exacta la valida la aplicacion.
  add column characteristics jsonb not null default '{}'::jsonb
    constraint characteristics_is_small_object
    check (jsonb_typeof(characteristics) = 'object' and pg_column_size(characteristics) <= 4096),
  add constraint available_range_is_ordered
    check (available_from is null or available_to is null or available_to >= available_from);

create index properties_customer_idx on public.properties (customer_id) where customer_id is not null;
