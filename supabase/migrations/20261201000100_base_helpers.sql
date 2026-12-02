-- Extensiones y utilidades base.
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;

-- Schema privado: no expuesto por la API (PostgREST solo publica "public").
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Las funciones nuevas no deben ser ejecutables por PUBLIC por defecto.
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
