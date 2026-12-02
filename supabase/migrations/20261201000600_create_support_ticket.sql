-- Crea un ticket y su primer mensaje de forma atomica (SECURITY INVOKER: aplica RLS).
create or replace function public.create_support_ticket(p_subject text, p_body text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ticket uuid;
begin
  insert into public.support_tickets (author_id, subject)
  values (v_uid, p_subject)
  returning id into v_ticket;

  insert into public.support_messages (ticket_id, author_id, body)
  values (v_ticket, v_uid, p_body);

  return v_ticket;
end;
$$;

revoke execute on function public.create_support_ticket(text, text) from public, anon;
grant execute on function public.create_support_ticket(text, text) to authenticated;
