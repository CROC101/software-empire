-- Alerts on /admin (pipeline B3): the disputes waiting for the owner's decision, oldest first, so
-- each alert links straight to the order to settle. "Waiting since" = the order's last DISPUTED event.

create function hub.admin_alerts() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return (
    with waiting as (
      select o.id, o.title, o.amount_satang,
        (select max(e.created_at) from commerce.order_events e
         where e.order_id = o.id and e.to_status = 'DISPUTED') as since
      from commerce.orders o
      where o.status = 'DISPUTED'
    )
    select jsonb_build_object(
      'disputes', (select count(*) from waiting),
      'oldest', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', w.id, 'title', w.title, 'satang', w.amount_satang, 'since', w.since
        ) order by w.since nulls first)
        from (select * from waiting order by since nulls first limit 5) w
      ), '[]'::jsonb)
    )
  );
end;
$$;
revoke execute on function hub.admin_alerts() from public, anon;
grant execute on function hub.admin_alerts() to authenticated;
