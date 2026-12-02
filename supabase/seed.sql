-- Datos SINTETICOS solo para desarrollo local. Nunca se ejecuta en produccion.
-- Ubicaciones de ejemplo; el catalogo oficial completo se carga en una migracion aparte.
insert into public.regions (id, name) values (13, 'Region Metropolitana de Santiago')
on conflict do nothing;
insert into public.communes (id, region_id, name) values
  (13101, 13, 'Santiago'), (13123, 13, 'Providencia'), (13114, 13, 'Las Condes')
on conflict do nothing;
