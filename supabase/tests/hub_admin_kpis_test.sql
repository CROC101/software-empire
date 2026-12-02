-- hub.admin_kpis (owner's daily view: sales, sign-ups, disputes, 30 days) · run: pnpm db:test
-- The seed may already hold users and orders, so every number is checked as a change.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'buyer@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'seller@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');

select ok(not has_function_privilege('anon', 'hub.admin_kpis()', 'execute'), 'anon cannot call it');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_kpis()$$, '42501', null, 'a member cannot read the numbers');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_kpis()$$, '42501', null, 'an admin without TOTP cannot either');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
reset role;

create temp table k0 as select hub.admin_kpis() as k;

-- one sale today, one 40 days ago (the 30 days before), one 70 days ago (outside), one dispute
insert into commerce.orders (id, buyer_id, seller_id, title, amount_satang, fee_satang, delivery_days, requirements, status) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'today', 50000, 0, 3, 'need it soon', 'RELEASED'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'earlier', 20000, 0, 3, 'need it soon', 'RELEASED'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'old', 90000, 0, 3, 'need it soon', 'RELEASED'),
  ('aaaaaaaa-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'argued', 30000, 0, 3, 'need it soon', 'DISPUTED');
insert into commerce.order_events (order_id, to_status, created_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'RELEASED', now()),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'RELEASED', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'RELEASED', now() - interval '70 days'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'DISPUTED', now());
-- a sign-up at 00:01 Thai time today (still yesterday in UTC) and one 45 days ago
insert into auth.users (id, email, created_at) values
  ('44444444-4444-4444-4444-444444444444', 'early@test.local',
    ((now() at time zone 'Asia/Bangkok')::date + time '00:01') at time zone 'Asia/Bangkok'),
  ('55555555-5555-5555-5555-555555555555', 'old@test.local', now() - interval '45 days');

create temp table k1 as select hub.admin_kpis() as k;
create temp table d as select
  (k1.k #>> '{sales,satang}')::bigint - (k0.k #>> '{sales,satang}')::bigint as sales,
  (k1.k #>> '{sales,orders}')::int - (k0.k #>> '{sales,orders}')::int as orders,
  (k1.k #>> '{sales,before}')::bigint - (k0.k #>> '{sales,before}')::bigint as sales_before,
  (k1.k #>> '{signups,count}')::int - (k0.k #>> '{signups,count}')::int as signups,
  (k1.k #>> '{signups,before}')::int - (k0.k #>> '{signups,before}')::int as signups_before,
  (k1.k ->> 'disputes')::int - (k0.k ->> 'disputes')::int as disputes,
  (k1.k #>> '{days,29,satang}')::bigint - (k0.k #>> '{days,29,satang}')::bigint as today_sales,
  (k1.k #>> '{days,29,signups}')::int - (k0.k #>> '{days,29,signups}')::int as today_signups,
  k1.k -> 'days' as days
from k0, k1;

select is(sales, 50000::bigint, 'sales count only the last 30 days') from d;
select is(orders, 1, 'one order sold in 30 days') from d;
select is(sales_before, 20000::bigint, 'the 30 days before are kept apart; 70 days ago is out') from d;
select is(disputes, 1, 'open disputes counted') from d;
select is(signups, 1, 'one new sign-up in 30 days') from d;
select is(signups_before, 1, 'the older sign-up is in the 30 days before') from d;
select is(jsonb_array_length(days), 30, 'thirty days, quiet ones included') from d;
select is(days -> 29 ->> 'day', (now() at time zone 'Asia/Bangkok')::date::text, 'the last day is today in Thai time') from d;
select is((today_sales, today_signups), (50000::bigint, 1), 'today holds the sale and the 00:01 sign-up') from d;

select * from finish();
rollback;
