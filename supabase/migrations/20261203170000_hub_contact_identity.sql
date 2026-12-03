-- Contact form needs a signed-in account: the owner sees who wrote (and can spot throwaway
-- accounts), the reply address is the account's own email (nobody can send as someone else),
-- and the sender leaves one non-sensitive way to reach them (LINE, Facebook, IG ...).
-- Older rows keep user_id null: they were sent before sign-in was required.

alter table hub.contact_messages
  add column user_id uuid references auth.users (id) on delete set null,
  add column channel text check (channel is null or char_length(channel) between 2 and 120);
create index contact_messages_user on hub.contact_messages (user_id, created_at desc);

drop function hub.send_contact(text, text, text, text);

/**
 * Leave a message for the owner as the signed-in user.
 * Errors: 'sign in' (42501) without a session; 'slow down' (P0001) past 3 per account or 50 in
 * total per hour; 23514 bad input.
 */
create function hub.send_contact(p_name text, p_topic text, p_message text, p_channel text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
begin
  if v_uid is null then
    raise exception 'sign in' using errcode = '42501';
  end if;
  select lower(a.email) into v_email from auth.users a where a.id = v_uid;
  if v_email is null then
    raise exception 'sign in' using errcode = '42501';
  end if;
  if (select count(*) from hub.contact_messages
      where user_id = v_uid and created_at > now() - interval '1 hour') >= 3
    or (select count(*) from hub.contact_messages
      where created_at > now() - interval '1 hour') >= 50 then
    raise exception 'slow down' using errcode = 'P0001';
  end if;
  insert into hub.contact_messages (user_id, name, email, topic, message, channel)
  values (v_uid, btrim(p_name), v_email, p_topic, btrim(p_message), nullif(btrim(p_channel), ''));
end;
$$;

/** The inbox, newest first, with the sender's account so the owner can judge who wrote. */
create or replace function hub.admin_contact_messages() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'name', m.name, 'email', m.email, 'topic', m.topic, 'message', m.message,
      'channel', m.channel, 'created_at', m.created_at, 'read_at', m.read_at,
      'account', case when a.id is null then null else jsonb_build_object(
        'id', a.id,
        'email', a.email,
        'name', coalesce(p.display_name, a.raw_user_meta_data ->> 'name'),
        'provider', a.raw_app_meta_data ->> 'provider',
        'created_at', a.created_at,
        'last_sign_in_at', a.last_sign_in_at,
        'confirmed', a.email_confirmed_at is not null,
        'banned', coalesce(a.banned_until > now(), false),
        'sent', (select count(*) from hub.contact_messages c where c.user_id = a.id)
      ) end
    ) order by m.created_at desc, m.id desc)
    from (select * from hub.contact_messages order by created_at desc, id desc limit 500) m
      left join auth.users a on a.id = m.user_id
      left join hub.profiles p on p.user_id = m.user_id
  ), '[]'::jsonb);
end;
$$;

revoke execute on function hub.send_contact(text, text, text, text) from public, anon;
grant execute on function hub.send_contact(text, text, text, text) to authenticated;
