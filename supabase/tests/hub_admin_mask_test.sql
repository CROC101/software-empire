-- hub masking: the back office sees masked contact details; hub.admin_reveal shows them and logs it · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, phone) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local', null),
  ('22222222-2222-2222-2222-222222222222', 'ploy@test.local', '66812345678'),
  ('33333333-3333-3333-3333-333333333333', 'x@test.local', null);
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');

select is(hub.mask_email('ploy@test.local'), 'pl•••@test.local', 'two letters, then dots, then the domain');
select is(hub.mask_email('x@test.local'), '•••@test.local', 'a one-letter name shows no letter');
select is(hub.mask_phone('66812345678'), '•••678', 'a phone shows its last three digits');

-- ── not an admin ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_reveal('33333333-3333-3333-3333-333333333333')$$, '42501', 'admins only', 'a member cannot reveal');
select throws_ok($$select hub.mask_email('a@b')$$, '42501', null, 'the mask helpers are not callable from the API');

-- ── the admin without TOTP ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_reveal('22222222-2222-2222-2222-222222222222')$$, '42501', null, 'reveal needs TOTP (aal2)');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(
  (select u ->> 'email' from jsonb_array_elements(hub.admin_users()) u where u ->> 'id' = '22222222-2222-2222-2222-222222222222'),
  'pl•••@test.local', 'the users list is masked');
select is(hub.admin_timeline('22222222-2222-2222-2222-222222222222') -> 'user' ->> 'email', 'pl•••@test.local', 'the timeline header is masked');
select is(hub.admin_search('ploy@test') -> 'users' -> 0 ->> 'email', 'pl•••@test.local', 'search finds by the full email and shows it masked');
select is(hub.admin_reveal('99999999-9999-9999-9999-999999999999'), null, 'an unknown account reveals nothing');
select is(hub.admin_reveal('22222222-2222-2222-2222-222222222222'),
  '{"email": "ploy@test.local", "phone": "66812345678"}'::jsonb, 'reveal returns the full email and phone');

reset role;
select results_eq(
  $$select actor, target, action from hub.admin_actions where action = 'reveal'$$,
  $$values ('11111111-1111-1111-1111-111111111111'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'reveal'::text)$$,
  'each reveal leaves one row in the log (none for the unknown account)');

select * from finish();
rollback;
