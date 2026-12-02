-- El rol anonimo solo puede leer las columnas que muestra la web publica. Antes tenia SELECT sobre toda
-- la tabla y la API REST exponia direccion exacta, coordenadas y datos internos de propiedades publicadas.
revoke select on public.properties from anon;
grant select (
  id, owner_id, slug, title, description, operation, type, status, price, currency,
  common_expenses_clp, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2,
  commune_id, published_at, deleted_at, created_at, updated_at
) on public.properties to anon;
