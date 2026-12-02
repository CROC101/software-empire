-- CMS drafts (C2): edit in a draft, publish in one step, roll back to any release · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');
-- what is live before the first publish
insert into cms.entries (app, page, key, kind, value) values
  ('t', 'home', 'hero.title', 'text', '{"text": "old title"}'),
  ('t', 'home', 'hero.note', 'text', '{"text": "a note"}');

-- ── a visitor ──
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from cms.drafts$$, '42501', null, 'a visitor cannot read drafts');
select throws_ok($$select * from cms.releases$$, '42501', null, 'a visitor cannot read releases');
select throws_ok($$select cms.publish_page('t', 'home')$$, '42501', null, 'a visitor cannot publish');

-- ── a member ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$insert into cms.drafts (app, page, key, kind, value) values ('t', 'home', 'hero.title', 'text', '{"text": "x"}')$$,
  '42501', null, 'a member cannot write a draft');
select throws_ok($$select cms.publish_page('t', 'home')$$, '42501', 'admins only', 'a member cannot publish');
select throws_ok($$select cms.restore_release(1)$$, '42501', 'admins only', 'a member cannot roll back');

-- ── the admin without TOTP ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into cms.drafts (app, page, key, kind, value) values ('t', 'home', 'hero.title', 'text', '{"text": "x"}')$$,
  '42501', null, 'drafts need the TOTP step (aal2)');
select throws_ok($$select cms.publish_page('t', 'home')$$, '42501', 'admins only', 'publishing needs the TOTP step');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select cms.publish_page('t', 'home')$$, '22023', 'nothing to publish', 'an empty draft publishes nothing');
select lives_ok($$insert into cms.drafts (app, page, key, kind, value) values
    ('t', 'home', 'hero.title', 'text', '{"text": "new title"}'),
    ('t', 'home', 'hero.note', 'text', null),
    ('t', 'home', 'hero.cta', 'link', '{"label": "Go", "href": "/apps"}')$$,
  'an admin drafts a change, a reset and a new field');
select throws_ok($$insert into cms.drafts (app, page, key, kind, value) values ('t', 'home', 'hero.bad', 'link', '{"label": "x", "href": "javascript:alert(1)"}')$$,
  '23514', null, 'a draft holds only values the live table would take');
select is((select value ->> 'text' from cms.entries where app = 't' and key = 'hero.title'), 'old title',
  'the live page does not change while the change is a draft');

select ok(cms.publish_page('t', 'home') > 0, 'publishing returns the new release');
select results_eq($$select key, value from cms.entries where app = 't' order by key$$,
  $$values ('hero.cta', '{"href": "/apps", "label": "Go"}'::jsonb), ('hero.title', '{"text": "new title"}'::jsonb)$$,
  'publishing applies the whole draft: a change, a new field, and a reset back to the default');
select is((select count(*) from cms.drafts where app = 't')::int, 0, 'publishing empties the draft');
select results_eq($$select kind, jsonb_array_length(snapshot) from cms.releases where app = 't' order by id$$,
  $$values ('baseline', 2), ('publish', 2)$$,
  'the first publish also keeps what was live before it');

select lives_ok($$insert into cms.drafts (app, page, key, kind, value) values ('t', 'home', 'hero.title', 'text', '{"text": "draft kept"}')$$,
  'a new draft is started');
select ok(cms.restore_release((select min(id) from cms.releases where app = 't')) > 0, 'rolling back to the baseline');
select results_eq($$select key, value ->> 'text' from cms.entries where app = 't' order by key$$,
  $$values ('hero.note', 'a note'), ('hero.title', 'old title')$$,
  'rolling back makes the live page equal that release again');
select is((select value ->> 'text' from cms.drafts where app = 't' and key = 'hero.title'), 'draft kept',
  'rolling back leaves the open draft alone');
select throws_ok($$select cms.restore_release(-1)$$, '22023', 'unknown release', 'an unknown release is refused');

reset role;
select ok(
  (select count(*) from cms.audit_log
    where app = 't' and actor = '11111111-1111-1111-1111-111111111111') = 6,
  'every live change from publish and roll back is in the audit log with the admin as actor');

select * from finish();
rollback;
