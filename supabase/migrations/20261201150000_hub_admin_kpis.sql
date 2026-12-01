-- The owner's daily view on /admin (pipeline B1 + B2): sales, new users, open disputes, and the
-- last 30 days of sales and sign-ups day by day. Days are Thai days (Asia/Bangkok). A sale is an
-- order the buyer accepted (or that was released after a dispute): its RELEASED event's day.

create function hub.admin_kpis() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Bangkok')::date;
  since timestamptz := (today - 29)::timestamp at time zone 'Asia/Bangkok';
  earlier timestamptz := (today - 59)::timestamp at time zone 'Asia/Bangkok';
begin
  perform hub.require_admin();
  return (
    with sales as (
      select e.created_at as at, o.amount_satang
      from commerce.order_events e join commerce.orders o on o.id = e.order_id
      where e.to_status = 'RELEASED' and e.created_at >= earlier
    ),
    signups as (
      select created_at as at from auth.users where created_at >= earlier
    )
    select jsonb_build_object(
      'sales', jsonb_build_object(
        'satang', (select coalesce(sum(amount_satang), 0) from sales where at >= since),
        'orders', (select count(*) from sales where at >= since),
        'before', (select coalesce(sum(amount_satang), 0) from sales where at < since)
      ),
      'signups', jsonb_build_object(
        'count', (select count(*) from signups where at >= since),
        'before', (select count(*) from signups where at < since)
      ),
      'disputes', (select count(*) from commerce.orders where status = 'DISPUTED'),
      'days', (
        select jsonb_agg(jsonb_build_object(
          'day', d.day,
          'satang', (select coalesce(sum(amount_satang), 0) from sales
                     where (at at time zone 'Asia/Bangkok')::date = d.day),
          'signups', (select count(*) from signups
                      where (at at time zone 'Asia/Bangkok')::date = d.day)
        ) order by d.day)
        from (select generate_series(today - 29, today, interval '1 day')::date as day) d
      )
    )
  );
end;
$$;
revoke execute on function hub.admin_kpis() from public, anon;
grant execute on function hub.admin_kpis() to authenticated;
