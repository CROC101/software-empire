-- RLS tests for crocnotes.items · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');
insert into crocnotes.items (user_id, id, kind, data, updated_at) values
  ('11111111-1111-1111-1111-111111111111', 'mine', 'doc', '{}', 1),
  ('22222222-2222-2222-2222-222222222222', 'theirs', 'doc', '{}', 1);

select ok(
  (select relrowsecurity from pg_class where oid = 'crocnotes.items'::regclass),
  'row level security is enabled'
);

-- act as user A
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select results_eq(
  'select id from crocnotes.items',
  $$values ('mine')$$,
  'A sees only their own items'
);
select lives_ok(
  $$insert into crocnotes.items (id, kind, data, updated_at) values ('set', 'hand', '{}', 2)$$,
  'A adds an item; user_id defaults to auth.uid()'
);
select throws_ok(
  $$insert into crocnotes.items (user_id, id, kind, data, updated_at)
    values ('22222222-2222-2222-2222-222222222222', 'planted', 'doc', '{}', 1)$$,
  '42501', null,
  'A cannot add an item for B'
);
select throws_ok(
  $$insert into crocnotes.items (id, kind, data, updated_at) values ('x', 'other', '{}', 1)$$,
  '23514', null,
  'only known kinds'
);
select throws_ok(
  $$insert into crocnotes.items (id, kind, data, updated_at)
    select 'n' || n, 'doc', '{}', 1 from generate_series(1, 201) n$$,
  'P0001', null,
  'the item limit is enforced'
);

update crocnotes.items set updated_at = 99 where id = 'theirs';
delete from crocnotes.items where id = 'theirs';

reset role;
set local role anon;
select throws_ok('select * from crocnotes.items', '42501', null, 'signed-out visitors have no access');

reset role;
select is(
  (select updated_at from crocnotes.items where id = 'theirs'),
  1::bigint,
  'A could not change B''s item'
);
select is(
  (select count(*)::int from crocnotes.items where id = 'theirs'),
  1,
  'A could not remove B''s item'
);

select * from finish();
rollback;
