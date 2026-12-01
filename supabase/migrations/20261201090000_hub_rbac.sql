-- Hub RBAC: owner / admin, and admin powers only after the TOTP step (aal2) in SQL itself.
-- Before this, any admin could strip any other admin (the owner too), and a stolen password
-- alone (aal1) passed every admin RPC and RLS policy through the API; only /admin pages checked aal2.
-- Roles: owner = everything, the only one who gives or takes admin and changes the site settings;
-- admin = content, users, app switches. Nobody acts on an owner through the API: owners change in SQL.

alter table cms.admins
  add column role text not null default 'admin' check (role in ('owner', 'admin'));

-- the first admin ever added is the owner
update cms.admins set role = 'owner'
where user_id = (select user_id from cms.admins order by created_at, user_id limit 1);

-- admin powers need a session that passed TOTP; every RLS policy and RPC that calls this follows
create or replace function cms.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from cms.admins where user_id = (select auth.uid()));
$$;

-- the caller's own role, whatever the session level: pages use it to send an admin to the TOTP step
create function cms.admin_role() returns text
language sql stable security definer set search_path = ''
as $$
  select role from cms.admins where user_id = (select auth.uid());
$$;
revoke execute on function cms.admin_role() from public;
grant execute on function cms.admin_role() to anon, authenticated;

create function hub.require_owner() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (cms.is_admin() and cms.admin_role() = 'owner') then
    raise exception 'owner only' using errcode = '42501';
  end if;
end;
$$;

create function hub.require_not_owner(target uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if exists (select 1 from cms.admins where user_id = target and role = 'owner') then
    raise exception 'the owner can only be changed in SQL' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function hub.require_owner(), hub.require_not_owner(uuid) from public, anon, authenticated;

-- the gate still knows an admin on a password-only session, so it can send them to the code step
create or replace function hub.gate(app text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  s hub.settings;
  a hub.apps;
  verdict text;
  admin boolean := cms.admin_role() is not null;
begin
  select * into s from hub.settings;
  select * into a from hub.apps where slug = app;
  verdict := case
    when now() < s.launch_at then 'soon'
    when a.slug is null or a.status <> 'open' then 'closed'
    when a.login and (select auth.uid()) is null then 'login'
    else 'open'
  end;
  if admin then
    verdict := case
      when coalesce(auth.jwt() ->> 'aal', '') = 'aal2' then 'open'
      when verdict = 'open' then 'open'
      else 'mfa'
    end;
  end if;
  return jsonb_build_object(
    'verdict', verdict,
    'message', case when verdict = 'soon' then s.soon_message else coalesce(a.message, '') end,
    'status', coalesce(a.status, 'off'),
    'launch_at', s.launch_at
  );
end;
$$;

-- the list shows each admin's role
create or replace function hub.admin_users() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(row_to_json(u)::jsonb order by u.last_seen desc nulls last, u.created_at desc)
    from (
      select a.id, a.email, a.created_at, a.last_sign_in_at,
        coalesce(a.banned_until > now(), false) as banned,
        m.user_id is not null as admin,
        m.role,
        coalesce(p.display_name, a.raw_user_meta_data ->> 'name') as name,
        (select count(*) from hub.visits v
          where v.user_id = a.id and v.at > now() - interval '30 days') as visits_30d,
        (select max(v.at) from hub.visits v where v.user_id = a.id) as last_seen
      from auth.users a
        left join hub.profiles p on p.user_id = a.id
        left join cms.admins m on m.user_id = a.id
    ) u
  ), '[]'::jsonb);
end;
$$;

-- giving or taking admin: owner only, and never on an owner
create or replace function hub.admin_set_admin(target uuid, make boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform hub.require_owner();
  if target = (select auth.uid()) then
    raise exception 'you cannot change your own admin rights' using errcode = '42501';
  end if;
  perform hub.require_not_owner(target);
  if make then
    insert into cms.admins (user_id) values (target) on conflict do nothing;
  else
    delete from cms.admins where user_id = target;
  end if;
  insert into hub.admin_actions (actor, target, action)
    values ((select auth.uid()), target, case when make then 'make_admin' else 'remove_admin' end);
end;
$$;

create or replace function hub.admin_set_banned(target uuid, banned boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  if target = (select auth.uid()) then
    raise exception 'you cannot ban yourself' using errcode = '42501';
  end if;
  perform hub.require_not_owner(target);
  update auth.users set banned_until = case when banned then 'infinity'::timestamptz end
    where id = target;
  if not found then
    raise exception 'no such user' using errcode = 'P0002';
  end if;
  if banned then
    delete from auth.sessions where user_id = target;
  end if;
  insert into hub.admin_actions (actor, target, action)
    values ((select auth.uid()), target, case when banned then 'ban' else 'unban' end);
end;
$$;

create or replace function hub.admin_suspend(target uuid, until timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  was timestamptz;
begin
  perform hub.require_admin();
  if target = (select auth.uid()) then
    raise exception 'you cannot suspend yourself' using errcode = '42501';
  end if;
  perform hub.require_not_owner(target);
  if until is not null and until <= now() then
    raise exception 'the end of a suspension must be in the future' using errcode = '22023';
  end if;
  select banned_until into was from auth.users where id = target;
  if not found then
    raise exception 'no such user' using errcode = 'P0002';
  end if;
  update auth.users set banned_until = until where id = target;
  if until is not null then
    delete from auth.sessions where user_id = target;
  end if;
  insert into hub.admin_actions (actor, target, action, detail) values ((select auth.uid()), target,
    case when until is null then 'unban' else 'suspend' end,
    jsonb_build_object('old', was, 'new', until));
end;
$$;

create or replace function hub.admin_sign_out(target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  perform hub.require_not_owner(target);
  delete from auth.sessions where user_id = target;
  insert into hub.admin_actions (actor, target, action) values ((select auth.uid()), target, 'sign_out');
end;
$$;

-- the launch date, countdown text and announcement: owner only
create or replace function hub.admin_set_settings(
  launch_at timestamptz, soon_message text, announcement text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  before_row hub.settings;
  after_row hub.settings;
begin
  perform hub.require_owner();
  select * into before_row from hub.settings;
  update hub.settings s set
    launch_at = admin_set_settings.launch_at,
    soon_message = btrim(admin_set_settings.soon_message),
    announcement = btrim(admin_set_settings.announcement),
    updated_at = now()
  where s.id
  returning * into after_row;
  insert into hub.admin_actions (actor, action, detail) values ((select auth.uid()), 'settings',
    jsonb_build_object('old', to_jsonb(before_row) - 'id' - 'updated_at', 'new', to_jsonb(after_row) - 'id' - 'updated_at'));
end;
$$;
