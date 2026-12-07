-- El cargo del equipo deja de ser una lista cerrada ('ejecutivo' / 'ejecutiva'): la administracion lo escribe
-- libremente (por ejemplo "Agente Inmobiliario PCS"). Se guardan los textos completos de los valores existentes.

alter table public.profiles drop constraint if exists profiles_team_title_check;

update public.profiles
set team_title = case team_title
  when 'ejecutivo' then 'Ejecutivo Inmobiliario PCS'
  when 'ejecutiva' then 'Ejecutiva Inmobiliaria PCS'
  else team_title
end
where team_title in ('ejecutivo', 'ejecutiva');

alter table public.profiles
  add constraint profiles_team_title_check
  check (team_title is null or char_length(btrim(team_title)) between 2 and 60);
