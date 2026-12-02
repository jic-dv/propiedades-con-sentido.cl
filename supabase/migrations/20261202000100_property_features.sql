-- Caracteristicas filtrables y datos adicionales para la ficha publica.
--
-- features: objeto con las caracteristicas marcadas ({"piscina": true, ...}). La lista de claves
--   permitidas vive en la aplicacion (src/features/properties/features.ts) y se valida al guardar.
-- attributes: lista de pares {label, value} que se muestran en la ficha ("Frente de playa": "250 metros").

alter type public.property_type add value if not exists 'campo' after 'parcela';

alter table public.properties
  add column attributes jsonb not null default '[]'::jsonb
    constraint attributes_is_short_array
    check (jsonb_typeof(attributes) = 'array' and jsonb_array_length(attributes) <= 40);

alter table public.properties
  add constraint features_is_small_object
    check (jsonb_typeof(features) = 'object' and pg_column_size(features) <= 4096);

-- Ambos se muestran en la web publica: el rol anonimo puede leerlos.
grant select (features, attributes) on public.properties to anon;
