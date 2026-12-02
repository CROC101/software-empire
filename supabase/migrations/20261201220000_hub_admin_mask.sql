-- Back office shows contact details masked (mi•••@empire.local, •••678). The full value comes
-- only from hub.admin_reveal, and every reveal is written to hub.admin_actions as 'reveal'.

create or replace function hub.mask_email(e text) returns text
language sql immutable set search_path = ''
as $$
  select case
    when e is null or position('@' in e) = 0 then e
    else left(split_part(e, '@', 1), least(2, char_length(split_part(e, '@', 1)) - 1))
      || '•••@' || split_part(e, '@', 2)
  end
$$;

create or replace function hub.mask_phone(p text) returns text
language sql immutable set search_path = ''
as $$
  select case when nullif(p, '') is null then null else '•••' || right(p, 3) end
$$;

-- only the security definer functions below call these
revoke execute on function hub.mask_email(text), hub.mask_phone(text) from public, anon, authenticated;

alter table hub.admin_actions drop constraint admin_actions_action_check;
alter table hub.admin_actions add constraint admin_actions_action_check check (
  action in ('ban', 'unban', 'make_admin', 'remove_admin', 'suspend', 'sign_out', 'settings', 'app',
    'reveal')
);

-- the one way to the full email / phone: admin + aal2, and it leaves a row in the log
create or replace function hub.admin_reveal(target uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  found jsonb;
begin
  perform hub.require_admin();
  select jsonb_build_object('email', a.email, 'phone', nullif(a.phone, ''))
    into found
  from auth.users a
  where a.id = admin_reveal.target;
  if found is null then
    return null;
  end if;
  insert into hub.admin_actions (actor, target, action)
  values ((select auth.uid()), admin_reveal.target, 'reveal');
  return found;
end;
$$;

revoke execute on function hub.admin_reveal(uuid) from public, anon;
grant execute on function hub.admin_reveal(uuid) to authenticated;

-- the back office lists below now carry masked contact details of the people they show;
-- actors stay readable (they are admins). Bodies are unchanged apart from hub.mask_email.

create or replace function hub.admin_users() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(row_to_json(u)::jsonb order by u.last_seen desc nulls last, u.created_at desc)
    from (
      select a.id, hub.mask_email(a.email) as email, a.created_at, a.last_sign_in_at,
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

create or replace function hub.admin_search(q text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  term text := btrim(coalesce(q, ''));
  pat text;
begin
  perform hub.require_admin();
  if char_length(term) < 2 or char_length(term) > 80 then
    return jsonb_build_object('users', '[]'::jsonb, 'orders', '[]'::jsonb);
  end if;
  -- % and _ typed by the admin are letters, not wildcards
  pat := '%' || replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return jsonb_build_object(
    'users', coalesce((
      select jsonb_agg(u)
      from (
        select a.id, hub.mask_email(a.email) as email, coalesce(p.display_name, a.raw_user_meta_data ->> 'name') as name
        from auth.users a
          left join hub.profiles p on p.user_id = a.id
        where a.email ilike pat
          or coalesce(p.display_name, a.raw_user_meta_data ->> 'name') ilike pat
        order by a.email
        limit 6
      ) u
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(o)
      from (
        select o.id, o.title, o.status, o.amount_satang, hub.mask_email(b.email) as buyer
        from commerce.orders o
          left join auth.users b on b.id = o.buyer_id
          left join auth.users s on s.id = o.seller_id
        where starts_with(o.id::text, lower(term))
          or o.title ilike pat
          or b.email ilike pat
          or s.email ilike pat
        order by o.created_at desc
        limit 6
      ) o
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function hub.admin_timeline(target uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  who jsonb;
begin
  perform hub.require_admin();
  select jsonb_build_object(
      'id', a.id,
      'email', hub.mask_email(a.email),
      'name', coalesce(p.display_name, a.raw_user_meta_data ->> 'name'),
      'created_at', a.created_at,
      'last_sign_in_at', a.last_sign_in_at,
      'banned', coalesce(a.banned_until > now(), false))
    into who
  from auth.users a
    left join hub.profiles p on p.user_id = a.id
  where a.id = target;
  if who is null then
    return null;
  end if;

  return jsonb_build_object('user', who, 'events', coalesce((
    select jsonb_agg(e order by e.at desc)
    from (
      select a.created_at as at, 'signup' as kind, null::text as ref, null::text as label,
        null::text as status, null::bigint as amount_satang
      from auth.users a
      where a.id = target
      union all
      select o.created_at, case when o.buyer_id = target then 'order_buy' else 'order_sell' end,
        o.id::text, o.title, o.status::text, o.amount_satang
      from commerce.orders o
      where o.buyer_id = target or o.seller_id = target
      union all
      select r.created_at, 'report_made', r.id::text, r.target_kind || ': ' || left(r.reason, 120),
        r.status, null
      from community.reports r
      where r.reporter_id = target
      union all
      -- reports about this person or about a post they wrote
      select r.created_at, 'report_received', r.id::text, r.target_kind || ': ' || left(r.reason, 120),
        r.status, null
      from community.reports r
      where (r.target_kind = 'USER' and r.target_id = target::text)
        or (r.target_kind = 'POST' and exists (
          select 1 from community.posts p where p.id::text = r.target_id and p.author_id = target))
      union all
      select l.at, 'admin_' || l.action, l.id::text, ad.email, null, null
      from hub.admin_actions l
        left join auth.users ad on ad.id = l.actor
      where l.target = admin_timeline.target
      order by 1 desc
      -- shortcut: newest 200 only, add paging when one account has more
      limit 200
    ) e
  ), '[]'::jsonb));
end;
$$;

create or replace function hub.admin_visits(days int default 14) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  since timestamptz := date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok'
    - make_interval(days => least(greatest(days, 1), 90) - 1);
begin
  perform hub.require_admin();
  return jsonb_build_object(
    'days', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'visits', d.visits, 'people', d.people) order by d.day)
      from (
        select (v.at at time zone 'Asia/Bangkok')::date as day, count(*) as visits,
          count(distinct v.user_id) as people
        from hub.visits v where v.at >= since group by 1
      ) d
    ), '[]'::jsonb),
    'apps', coalesce((
      select jsonb_agg(jsonb_build_object('app', a.app, 'visits', a.visits, 'people', a.people) order by a.visits desc)
      from (
        select v.app, count(*) as visits, count(distinct v.user_id) as people
        from hub.visits v where v.at >= since group by v.app
      ) a
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(r order by r.at desc)
      from (
        select v.at, v.app, v.path, v.user_id, hub.mask_email(u.email) as email
        from hub.visits v left join auth.users u on u.id = v.user_id
        order by v.at desc limit 50
      ) r
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function hub.admin_log() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(r order by r.at desc)
    from (
      select l.at, l.action, a.email as actor, hub.mask_email(t.email) as target, l.detail
      from hub.admin_actions l
      left join auth.users a on a.id = l.actor
      left join auth.users t on t.id = l.target
      order by l.at desc limit 50
    ) r
  ), '[]'::jsonb);
end;
$$;

create or replace function hub.admin_history(q text default '', source text default '', trash boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  pattern text := '%' || replace(replace(replace(coalesce(btrim(q), ''), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(r order by r.at desc)
    from (
      select * from (
        select 'hub' as source, l.id, l.at, l.action, a.email as actor,
          coalesce(hub.mask_email(t.email), l.detail -> 'new' ->> 'slug') as target,
          l.detail -> 'old' as old, l.detail -> 'new' as new,
          l.action in ('settings', 'app') and coalesce(l.detail ? 'old', false) as restorable
        from hub.admin_actions l
          left join auth.users a on a.id = l.actor
          left join auth.users t on t.id = l.target
        where not trash
        union all
        select 'cms', c.id, c.at, lower(c.action), a.email,
          c.app || '/' || c.page || '/' || c.key,
          c.old_value, c.new_value,
          c.at > now() - interval '30 days'
        from cms.audit_log c
          left join auth.users a on a.id = c.actor
        where not trash or (c.action = 'DELETE' and c.at > now() - interval '30 days')
      ) x
      where (coalesce(admin_history.source, '') = '' or x.source = admin_history.source)
        and (x.actor ilike pattern or x.target ilike pattern or x.action ilike pattern)
      order by x.at desc
      limit 200
    ) r
  ), '[]'::jsonb);
end;
$$;
