-- Ordenes de visita.
--
-- Cada orden queda registrada con un codigo correlativo unico: iniciales del ejecutivo + "PCS" + numero
-- (JCPCS00100). El numero sale de una secuencia global que parte en 100, asi que nunca se repite ni retrocede.
-- El RUT del cliente NO se guarda: se escribe al emitir la orden y vive solo en el documento impreso.

create sequence public.visit_order_seq start with 100 minvalue 100 no cycle;

create table public.visit_orders (
  id            uuid primary key default gen_random_uuid(),
  number        integer not null unique default nextval('public.visit_order_seq'),
  code          text not null unique default '',  -- lo arma el trigger a partir del numero
  property_id   uuid not null references public.properties (id) on delete restrict,
  executive_id  uuid not null references public.profiles (id) on delete restrict,
  client_id     uuid references public.clients (id) on delete set null,
  client_name   text not null check (char_length(btrim(client_name)) between 2 and 160),
  client_phone  text check (client_phone is null or char_length(client_phone) <= 40),
  client_email  text check (client_email is null or char_length(client_email) <= 254),
  visit_date    date not null,
  visit_time    time,
  valid_until   date not null,
  meeting_note  text check (meeting_note is null or char_length(meeting_note) <= 300),
  created_by    uuid not null references public.profiles (id) on delete restrict default auth.uid(),
  created_at    timestamptz(3) not null default now(),
  constraint visit_order_valid_until check (valid_until >= visit_date)
);
create index visit_orders_property_idx on public.visit_orders (property_id, created_at desc);
create index visit_orders_executive_idx on public.visit_orders (executive_id, created_at desc);

-- Arma el codigo con las iniciales del ejecutivo. Corre con permisos de definer porque quien emite la orden
-- puede no poder leer el perfil de otro ejecutivo.
create or replace function private.set_visit_order_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first text;
  v_last  text;
  v_ini   text;
begin
  select first_name, last_name into v_first, v_last from public.profiles where id = new.executive_id;
  v_ini := upper(
    translate(left(btrim(coalesce(v_first, '')), 1), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun') ||
    translate(left(btrim(coalesce(v_last, '')), 1), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')
  );
  if v_ini !~ '^[A-Z]{2}$' then
    v_ini := 'XX';
  end if;
  new.code := v_ini || 'PCS' || lpad(new.number::text, 5, '0');
  return new;
end;
$$;
revoke all on function private.set_visit_order_code() from public, anon, authenticated;

create trigger visit_orders_set_code before insert on public.visit_orders
  for each row execute function private.set_visit_order_code();

alter table public.visit_orders enable row level security;
grant select, insert on public.visit_orders to authenticated;
grant usage on sequence public.visit_order_seq to authenticated;

create policy visit_orders_select on public.visit_orders for select to authenticated
  using (
    created_by = (select auth.uid())
    or executive_id = (select auth.uid())
    or (select private.has_permission('properties.manage_all'))
  );
create policy visit_orders_insert on public.visit_orders for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      (select private.has_permission('properties.create'))
      or (select private.has_permission('properties.manage_all'))
    )
  );
