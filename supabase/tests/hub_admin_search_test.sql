-- hub.admin_search (Ctrl+K in the back office) · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'ploy_100%@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'seller@test.local'),
  -- would also match if _ or % were wildcards
  ('44444444-4444-4444-4444-444444444444', 'ployx100@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');
insert into hub.profiles (user_id, display_name) values ('33333333-3333-3333-3333-333333333333', 'ร้านจระเข้');
insert into commerce.orders (id, buyer_id, seller_id, title, amount_satang, fee_satang, delivery_days, requirements)
  values ('abcdef00-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
    '33333333-3333-3333-3333-333333333333', 'ออกแบบโลโก้', 150000, 0, 3, 'ขอโลโก้สีฟ้า 3 แบบ');

-- ── not an admin ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_search('ploy')$$, '42501', 'admins only', 'a member cannot search');

-- ── the admin without TOTP ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_search('ploy')$$, '42501', null, 'an admin needs TOTP (aal2) to search');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(hub.admin_search('p'), '{"users":[],"orders":[]}'::jsonb, 'one letter returns nothing');
select is((select u ->> 'email' from jsonb_array_elements(hub.admin_search('PLOY_1') -> 'users') u),
  'pl•••@test.local', 'email match ignores case, shown masked');
select is((select u ->> 'name' from jsonb_array_elements(hub.admin_search('จระเข้') -> 'users') u where u ->> 'email' like '%@test.local'),
  'ร้านจระเข้', 'profile names are searched');
select is(jsonb_array_length(hub.admin_search('loy_1') -> 'users'), 1, 'an underscore is a letter');
select is(jsonb_array_length(hub.admin_search('0%@t') -> 'users'), 1, 'a percent sign is a letter');
select is((select o ->> 'title' from jsonb_array_elements(hub.admin_search('ABCDEF00') -> 'orders') o),
  'ออกแบบโลโก้', 'an order is found by the start of its id');
select is((select o ->> 'buyer' from jsonb_array_elements(hub.admin_search('seller@test') -> 'orders') o),
  'pl•••@test.local', 'an order is found by its seller and shows the buyer, masked');

select * from finish();
rollback;
