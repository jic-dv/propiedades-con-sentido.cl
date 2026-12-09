-- Cowork: la propiedad puede ofrecerse como espacio de trabajo compartido.
-- Es un dato publico (se muestra en la web), igual que la exclusividad.

alter table public.properties
  add column cowork boolean not null default false;

grant select (cowork) on public.properties to anon;
