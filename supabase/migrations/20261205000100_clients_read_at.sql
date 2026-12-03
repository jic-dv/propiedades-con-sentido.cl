-- Lectura de mensajes: un mensaje web esta "sin leer" mientras read_at sea nulo. Es independiente del estado
-- comercial del cliente (nuevo, contactado...), asi se puede leer sin cambiar su estado y viceversa.
alter table public.clients add column read_at timestamptz;

-- Lo ya existente que no esta en estado "nuevo" se da por leido; los nuevos siguen sin leer.
update public.clients set read_at = now() where status <> 'nuevo' or source <> 'web';

create index clients_unread_idx on public.clients (owner_id) where read_at is null and deleted_at is null;
