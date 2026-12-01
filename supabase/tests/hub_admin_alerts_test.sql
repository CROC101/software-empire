-- hub.admin_alerts (disputes waiting for the owner, oldest first) · run: pnpm db:test
-- The seed may already hold disputes, so counts are checked as a change and the test orders are
-- made older than anything the seed can hold.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'buyer@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'seller@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');

select ok(not has_function_privilege('anon', 'hub.admin_alerts()', 'execute'), 'anon cannot call it');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_alerts()$$, '42501', null, 'a member cannot read the alerts');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_alerts()$$, '42501', null, 'an admin without TOTP cannot either');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
reset role;

create temp table a0 as select hub.admin_alerts() as a;

-- two disputes (one waiting 9 years, one 8), and an order that was disputed and then settled
insert into commerce.orders (id, buyer_id, seller_id, title, amount_satang, fee_satang, delivery_days, requirements, status) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'newer', 30000, 0, 3, 'need it soon', 'DISPUTED'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'oldest', 20000, 0, 3, 'need it soon', 'DISPUTED'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'settled', 10000, 0, 3, 'need it soon', 'REFUNDED');
insert into commerce.order_events (order_id, to_status, created_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'DISPUTED', now() - interval '8 years'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'DISPUTED', now() - interval '9 years'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'DISPUTED', now() - interval '10 years'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'REFUNDED', now());

create temp table a1 as select hub.admin_alerts() as a;

select is((a1.a ->> 'disputes')::int - (a0.a ->> 'disputes')::int, 2, 'two disputes are waiting; the settled one is not') from a0, a1;
select is(a1.a #>> '{oldest,0,id}', 'aaaaaaaa-0000-0000-0000-000000000002', 'the oldest dispute comes first') from a1;
select is(a1.a #>> '{oldest,1,title}', 'newer', 'then the next oldest') from a1;
select ok(jsonb_array_length(a1.a -> 'oldest') <= 5, 'at most five are listed') from a1;

select * from finish();
rollback;
