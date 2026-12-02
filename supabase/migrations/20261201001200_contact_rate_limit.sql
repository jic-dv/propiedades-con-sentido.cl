-- Limite de envios del formulario publico por origen. Solo se guarda un hash del IP y se borra tras 1 dia.
create table public.contact_attempts (
  id bigint generated always as identity primary key,
  key_hash text not null,
  created_at timestamptz not null default now()
);
create index contact_attempts_key_idx on public.contact_attempts (key_hash, created_at desc);
alter table public.contact_attempts enable row level security;
revoke all on public.contact_attempts from public, anon, authenticated;

-- Registra un intento y devuelve true si sigue dentro del limite. Solo la clave de servicio puede llamarla.
create function public.register_contact_attempt(p_key_hash text, p_limit int, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  delete from public.contact_attempts where created_at < now() - interval '1 day';
  insert into public.contact_attempts (key_hash) values (p_key_hash);
  select count(*) into v_count
  from public.contact_attempts
  where key_hash = p_key_hash and created_at > now() - p_window;
  return v_count <= p_limit;
end;
$$;
revoke all on function public.register_contact_attempt(text, int, interval) from public, anon, authenticated;
grant execute on function public.register_contact_attempt(text, int, interval) to service_role;
grant select, insert, delete on public.contact_attempts to service_role;
