-- Every app in the back office. versus, goodnotes and hardware had no row in hub.apps, and hub.gate() keeps an
-- unknown app closed, so all three would have been shut for everyone with no switch on /admin/system.
-- The overview now also counts tarot, stream and versus (goodnotes, hardware, design and crocbyte
-- store nothing in this database).

-- login: every subsystem asks for an account (the owner's rule, 20261118090000); the switch on
-- /admin/system changes it
insert into hub.apps (slug, login) values ('versus', true), ('goodnotes', true), ('hardware', true)
on conflict (slug) do nothing;

create or replace function cms.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not cms.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users', jsonb_build_object(
      'total', (select count(*) from auth.users),
      'week', (select count(*) from auth.users where created_at > now() - interval '7 days')
    ),
    'community', jsonb_build_object(
      'members', (select count(*) from community.profiles),
      'posts', (select count(*) from community.posts),
      'reels', (select count(*) from community.reels),
      'messages', (select count(*) from community.messages),
      'open_reports', (select count(*) from community.reports where status = 'OPEN')
    ),
    'commerce', jsonb_build_object(
      'sellers', (select count(*) from commerce.profiles),
      'services', (select count(*) from commerce.services where published),
      'orders', (select count(*) from commerce.orders),
      'open_orders', (select count(*) from commerce.orders where status in ('CREATED', 'FUNDED', 'DELIVERED', 'DISPUTED'))
    ),
    'canva', jsonb_build_object(
      'designs', (select count(*) from canva.designs where trashed_at is null)
    ),
    'toolboxes', jsonb_build_object(
      'favorites', (select count(*) from toolboxes.favorites),
      'people', (select count(distinct user_id) from toolboxes.favorites)
    ),
    'tarot', jsonb_build_object(
      'people', (select count(*) from tarot.profiles),
      'readings', (select count(*) from tarot.readings)
    ),
    'stream', jsonb_build_object(
      'people', (select count(distinct user_id) from stream.profiles),
      'comments', (select count(*) from stream.comments),
      'reports', (select count(distinct comment_id) from stream.comment_reports)
    ),
    'versus', jsonb_build_object(
      'pcs', (select count(*) from versus.pcs)
    ),
    'cms', jsonb_build_object(
      'pages', coalesce((
        select jsonb_agg(jsonb_build_object('app', app, 'page', page, 'count', n) order by app, page)
        from (select app, page, count(*) as n from cms.entries group by app, page) p
      ), '[]'::jsonb),
      'recent', coalesce((
        select jsonb_agg(r order by r.at desc)
        from (
          select a.at, a.action, a.app, a.page, a.key, a.old_value, a.new_value, u.email as actor
          from cms.audit_log a left join auth.users u on u.id = a.actor
          order by a.at desc
          limit 12
        ) r
      ), '[]'::jsonb)
    )
  );
end;
$$;
-- "create or replace" keeps the grants: authenticated only, and the body asks for an aal2 admin
