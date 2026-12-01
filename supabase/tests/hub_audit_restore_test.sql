-- hub.admin_history / hub.admin_restore (audit page + 30-day trash) · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'a@test.local');
insert into cms.admins (user_id, role) values
  ('11111111-1111-1111-1111-111111111111', 'owner'),
  ('33333333-3333-3333-3333-333333333333', 'admin');

-- ── someone who is not an admin ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select hub.admin_history()$$, '42501', null, 'a member cannot read the log');
select throws_ok($$select hub.admin_restore('cms', 1)$$, '42501', null, 'a member cannot restore');

-- ── the owner makes some changes ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
insert into cms.entries (app, page, key, kind, value) values ('hub', 'home', 'title', 'text', '{"text":"one"}');
update cms.entries set value = '{"text":"two"}' where key = 'title';
insert into cms.entries (app, page, key, kind, value) values ('hub', 'home', 'cta', 'link', '{"label":"go","href":"/apps"}');
delete from cms.entries where key = 'cta';
select hub.admin_set_settings('2026-11-18 08:44:00+07', 'soon', 'a');
select hub.admin_set_settings('2030-01-01 00:00:00+07', 'later', 'b');

select is(jsonb_array_length(hub.admin_history()), 6, 'both logs in one list');
select is(jsonb_array_length(hub.admin_history('cta')), 2, 'search matches the CMS key');
select is(jsonb_array_length(hub.admin_history('', 'hub')), 2, 'filter by source');
select is(jsonb_array_length(hub.admin_history('', '', true)), 1, 'the trash holds the removed field');
select is((hub.admin_history('', '', true) -> 0 ->> 'restorable')::boolean, true, 'a fresh removal can come back');
select is(jsonb_array_length(hub.admin_history('100%')), 0, 'a % in the search is literal');

-- log ids are read as postgres: hub.admin_actions has no grants
reset role;
insert into hub.admin_actions (actor, target, action)
  values ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'sign_out');
create temp table ids as select
  (select id from hub.admin_actions where action = 'sign_out') as sign_out,
  (select id from cms.audit_log where key = 'cta' and action = 'DELETE') as cta_delete,
  (select id from cms.audit_log where key = 'cta' and action = 'INSERT') as cta_insert,
  (select id from cms.audit_log where key = 'title' and action = 'UPDATE') as title_update,
  (select max(id) from hub.admin_actions where action = 'settings') as settings_last;
update cms.audit_log set at = now() - interval '31 days' where id = (select cta_insert from ids);
grant select on ids to authenticated;
set local role authenticated;

-- restore: the trash, an edit, the settings
select lives_ok(format('select hub.admin_restore(%L, %s)', 'cms', (select cta_delete from ids)), 'restore a removed field');
select is((select value ->> 'href' from cms.entries where key = 'cta'), '/apps', 'the link is back with its kind');
select lives_ok(format('select hub.admin_restore(%L, %s)', 'cms', (select title_update from ids)), 'restore an edit');
select is((select value ->> 'text' from cms.entries where key = 'title'), 'one', 'the old text is back');
select throws_ok(format('select hub.admin_restore(%L, %s)', 'cms', (select cta_insert from ids)),
  '22023', null, 'older than 30 days is gone');

-- an admin may not restore the owner's settings
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal2"}', true);
select throws_ok(format('select hub.admin_restore(%L, %s)', 'hub', (select settings_last from ids)),
  '42501', null, 'settings stay owner only');
select throws_ok(format('select hub.admin_restore(%L, %s)', 'hub', (select sign_out from ids)),
  '22023', null, 'user actions are undone with their own buttons');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok(format('select hub.admin_restore(%L, %s)', 'hub', (select settings_last from ids)), 'the owner restores the settings');
select is((select launch_at from hub.settings), '2026-11-18 08:44:00+07'::timestamptz, 'the old launch date is back');
select * from finish();
rollback;
