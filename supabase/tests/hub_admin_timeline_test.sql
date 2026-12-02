-- hub.admin_timeline (one account's story in /admin/users/<id>) · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local', now() - interval '30 days'),
  ('22222222-2222-2222-2222-222222222222', 'ploy@test.local', now() - interval '10 days'),
  ('33333333-3333-3333-3333-333333333333', 'seller@test.local', now() - interval '20 days');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');
insert into commerce.orders (id, buyer_id, seller_id, title, amount_satang, fee_satang, delivery_days, requirements, created_at)
  values ('abcdef00-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
    '33333333-3333-3333-3333-333333333333', 'ออกแบบโลโก้', 150000, 0, 3, 'ขอโลโก้สีฟ้า 3 แบบ', now() - interval '9 days');
insert into community.posts (id, author_id, title) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'โพสต์ร้าน');
insert into community.reports (reporter_id, target_kind, target_id, reason, created_at) values
  ('22222222-2222-2222-2222-222222222222', 'POST', 'aaaaaaaa-0000-0000-0000-000000000001', 'โพสต์นี้หลอกลวงผู้ซื้อ', now() - interval '8 days'),
  ('22222222-2222-2222-2222-222222222222', 'USER', '33333333-3333-3333-3333-333333333333', 'ไม่ส่งงานตามที่ตกลง', now() - interval '7 days');
insert into hub.admin_actions (actor, target, action, at) values
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'ban', now() - interval '6 days');

-- ── not an admin ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_timeline('33333333-3333-3333-3333-333333333333')$$, '42501', 'admins only', 'a member cannot read a timeline');

-- ── the admin without TOTP ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_timeline('33333333-3333-3333-3333-333333333333')$$, '42501', null, 'an admin needs TOTP (aal2)');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(hub.admin_timeline('99999999-9999-9999-9999-999999999999'), null, 'an unknown account is null');
select is(hub.admin_timeline('33333333-3333-3333-3333-333333333333') -> 'user' ->> 'email', 'se•••@test.local', 'the account header is there, email masked');
select is(
  (select array_agg(e ->> 'kind') from jsonb_array_elements(hub.admin_timeline('33333333-3333-3333-3333-333333333333') -> 'events') e),
  array['admin_ban', 'report_received', 'report_received', 'order_sell', 'signup'],
  'the seller sees ban, both reports, the sale and sign-up, newest first');
select is(
  (select array_agg(e ->> 'kind') from jsonb_array_elements(hub.admin_timeline('22222222-2222-2222-2222-222222222222') -> 'events') e),
  array['report_made', 'report_made', 'order_buy', 'signup'],
  'the buyer sees the reports they made, the purchase and sign-up');
select is(
  (select e ->> 'label' from jsonb_array_elements(hub.admin_timeline('22222222-2222-2222-2222-222222222222') -> 'events') e where e ->> 'kind' = 'order_buy'),
  'ออกแบบโลโก้', 'an order shows its title');
select is(
  (select (e ->> 'amount_satang')::bigint from jsonb_array_elements(hub.admin_timeline('22222222-2222-2222-2222-222222222222') -> 'events') e where e ->> 'kind' = 'order_buy'),
  150000::bigint, 'an order shows its amount');
select is(
  (select e ->> 'label' from jsonb_array_elements(hub.admin_timeline('33333333-3333-3333-3333-333333333333') -> 'events') e where e ->> 'kind' = 'admin_ban'),
  'owner@test.local', 'an admin action shows who did it');
select is(
  jsonb_array_length(hub.admin_timeline('11111111-1111-1111-1111-111111111111') -> 'events'), 1,
  'reports and actions of others do not leak into the admin''s own timeline');

select * from finish();
rollback;
