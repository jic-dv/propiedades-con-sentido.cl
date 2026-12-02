-- Datos de la ficha publica: bodegas, pisos, ano de construccion, orientacion y rol.
-- Direccion y coordenadas ya existian. El rol anonimo sigue sin leerlas por la API REST: la web las lee
-- en el servidor (clave de servicio) solo para la ficha de una propiedad publicada.

alter table public.properties
  add column storage_units smallint check (storage_units is null or storage_units between 0 and 50),
  add column floors smallint check (floors is null or floors between 1 and 200),
  add column year_built smallint check (year_built is null or year_built between 1800 and 2200),
  add column orientation text check (orientation is null or char_length(orientation) <= 40),
  add column cadastral_roll text check (cadastral_roll is null or char_length(cadastral_roll) <= 40);
