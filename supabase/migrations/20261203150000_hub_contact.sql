-- Contact form on the hub home page. Visitors write only through hub.send_contact(), which caps
-- how many messages one address (and everyone together) can send per hour, so the limits hold even
-- for someone calling the API directly past the form's Turnstile check. Only admins (TOTP) read.

create table hub.contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  topic text not null check (topic in ('website', 'webapp', 'design', 'other')),
  message text not null check (char_length(message) between 10 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
-- no policies: visitors' names and emails are never readable from the API
alter table hub.contact_messages enable row level security;
create index contact_messages_recent on hub.contact_messages (created_at desc);
create index contact_messages_sender on hub.contact_messages (email, created_at desc);

alter table hub.admin_actions drop constraint admin_actions_action_check;
alter table hub.admin_actions add constraint admin_actions_action_check check (
  action in ('ban', 'unban', 'make_admin', 'remove_admin', 'suspend', 'sign_out', 'settings', 'app',
    'reveal', 'flag', 'contact')
);

/** Leave a message for the owner. Errors: 'slow down' (P0001) when a limit is hit; 23514 bad input. */
create function hub.send_contact(p_name text, p_email text, p_topic text, p_message text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
begin
  if (select count(*) from hub.contact_messages
      where email = v_email and created_at > now() - interval '1 hour') >= 3
    or (select count(*) from hub.contact_messages
      where created_at > now() - interval '1 hour') >= 50 then
    raise exception 'slow down' using errcode = 'P0001';
  end if;
  insert into hub.contact_messages (name, email, topic, message)
  values (btrim(p_name), v_email, p_topic, btrim(p_message));
end;
$$;

/** The inbox for the back office, newest first. */
create function hub.admin_contact_messages() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'name', m.name, 'email', m.email, 'topic', m.topic, 'message', m.message,
      'created_at', m.created_at, 'read_at', m.read_at) order by m.created_at desc, m.id desc)
    from (select * from hub.contact_messages order by created_at desc, id desc limit 200) m
  ), '[]'::jsonb);
end;
$$;

/** Mark a message read (or unread again). */
create function hub.admin_mark_contact(p_id bigint, p_read boolean) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  update hub.contact_messages set read_at = case when p_read then now() end where id = p_id;
end;
$$;

/** Delete a message (spam); the log keeps who deleted which id, not the visitor's details. */
create function hub.admin_delete_contact(p_id bigint) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  delete from hub.contact_messages where id = p_id;
  if found then
    insert into hub.admin_actions (actor, action, detail)
    values ((select auth.uid()), 'contact', jsonb_build_object('deleted', p_id));
  end if;
end;
$$;

revoke execute on function hub.send_contact(text, text, text, text), hub.admin_contact_messages(),
  hub.admin_mark_contact(bigint, boolean), hub.admin_delete_contact(bigint) from public;
grant execute on function hub.send_contact(text, text, text, text) to anon, authenticated;
grant execute on function hub.admin_contact_messages(), hub.admin_mark_contact(bigint, boolean),
  hub.admin_delete_contact(bigint) to authenticated;
