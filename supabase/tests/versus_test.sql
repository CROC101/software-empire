-- versus: people see each other's setup only after its owner shares it, and never see who owns it
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'versus-a@example.test'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'versus-b@example.test');

set local role anon;
select throws_ok('select * from versus.pcs', '42501', null, 'anon cannot read the table');
select throws_ok('select * from versus.shared_pcs()', '42501', null, 'anon cannot call the listing');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok($$insert into versus.pcs (label, scan) values ('PC A', '{"v":1}')$$, 'a shares a setup');
select throws_ok($$insert into versus.pcs (user_id, label, scan) values ('aaaaaaaa-0000-4000-8000-000000000002', 'fake', '{}')$$,
  '42501', null, 'a cannot share in the name of b');
select throws_ok($$update versus.pcs set label = ''$$, '23514', null, 'an empty label is refused');
select throws_ok($$update versus.pcs set scan = '[]'$$, '23514', null, 'a scan must be an object');
select throws_ok($$update versus.pcs set scan = jsonb_build_object('x', repeat('x', 200001))$$,
  '23514', null, 'a scan over 200 kB is refused');
insert into hub.online (app, path) values ('versus', '/');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*)::int from versus.pcs), 0, 'b cannot read the table row of a');
select results_eq('select label, online, mine from versus.shared_pcs()',
  $$values ('PC A', true, false)$$, 'b sees the shared setup of a, online');
select is(
  (select count(*)::int from versus.shared_pcs() s where to_jsonb(s)::text like '%aaaaaaaa-0000-4000-8000-000000000001%'),
  0, 'the listing never contains the owner id');
update versus.pcs set label = 'hacked';
delete from versus.pcs;
select is((select label from versus.shared_pcs()), 'PC A', 'b cannot change or delete the setup of a');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select mine from versus.shared_pcs()), true, 'a sees the own setup marked as own');
select lives_ok('delete from versus.pcs', 'a stops sharing');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is_empty('select * from versus.shared_pcs()', 'after that b sees nothing');

select * from finish();
rollback;
