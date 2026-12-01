-- One account's story on one page: sign-up, orders, reports (made and received) and admin actions.
-- Admins only (admin + aal2 via hub.require_admin); read-only. Unknown account = null.
create or replace function hub.admin_timeline(target uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  who jsonb;
begin
  perform hub.require_admin();
  select jsonb_build_object(
      'id', a.id,
      'email', a.email,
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

revoke execute on function hub.admin_timeline(uuid) from public, anon;
grant execute on function hub.admin_timeline(uuid) to authenticated;
