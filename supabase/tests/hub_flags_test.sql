-- hub feature flags: off → admins → testers → on, read through hub.my_flags() only · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'Ploy@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'x@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');
insert into hub.flags (key, rollout, testers) values
  ('dark', 'off', '{}'),
  ('staff', 'admins', '{}'),
  ('beta', 'testers', '{22222222-2222-2222-2222-222222222222}'),
  ('live', 'on', '{}');

-- ── a visitor ──
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(hub.my_flags(), '{live}'::text[], 'a visitor sees only the flags that are on');
select throws_ok($$select * from hub.flags$$, '42501', null, 'the table is not readable from the API');

-- ── a tester ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select is(hub.my_flags(), '{beta,live}'::text[], 'a listed tester also gets the testers flags');
select throws_ok($$select * from hub.flags$$, '42501', null, 'a member cannot read the table either');
select throws_ok($$select hub.admin_flags()$$, '42501', 'admins only', 'a member cannot list flags');
select throws_ok($$select hub.admin_set_flag('beta', '', 'on', '{}')$$, '42501', 'admins only', 'a member cannot switch a flag');

-- ── someone else ──
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal2"}', true);
select is(hub.my_flags(), '{live}'::text[], 'an account not on the list does not get the testers flags');

-- ── the admin without TOTP ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select is(hub.my_flags(), '{live}'::text[], 'admin flags need the TOTP step (aal2)');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(hub.my_flags(), '{beta,live,staff}'::text[], 'an admin gets admins and testers flags, never off ones');
select is(
  (select f -> 'testers' from jsonb_array_elements(hub.admin_flags()) f where f ->> 'key' = 'beta'),
  '[{"id": "22222222-2222-2222-2222-222222222222", "email": "Pl•••@test.local"}]'::jsonb,
  'the back office sees testers masked');
select lives_ok($$select hub.admin_set_flag('new-feed', ' the new feed ', 'testers', '{ploy@TEST.local, 33333333-3333-3333-3333-333333333333}')$$,
  'a flag is created with testers by email (any case) or id');
select throws_ok($$select hub.admin_set_flag('x', '', 'testers', '{nobody@test.local}')$$, '22023', 'unknown tester',
  'a tester that matches no account is refused');
select throws_ok($$select hub.admin_set_flag('Bad Key', '', 'on', '{}')$$, '23514', null, 'keys are lower-case slugs');
select lives_ok($$select hub.admin_delete_flag('dark')$$, 'a flag can be deleted');

reset role;
select results_eq(
  $$select detail -> 'new' ->> 'key', detail -> 'new' ->> 'note', detail -> 'new' -> 'testers', detail -> 'old' ->> 'key'
    from hub.admin_actions where action = 'flag' order by id$$,
  $$values ('new-feed', 'the new feed',
      '["22222222-2222-2222-2222-222222222222", "33333333-3333-3333-3333-333333333333"]'::jsonb, null::text),
    (null, null, null, 'dark')$$,
  'each change and delete leaves one row in the log with the old and new flag');

select * from finish();
rollback;
