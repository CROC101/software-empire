-- hub contact form: visitors write only through hub.send_contact (rate-limited), admins read · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'member@test.local');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');

-- ── a visitor ──
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select lives_ok($$select hub.send_contact(' Ploy ', ' Ploy@Test.local ', 'website', 'อยากได้เว็บร้านกาแฟ 1 หน้า')$$,
  'a visitor can leave a message');
select throws_ok($$select * from hub.contact_messages$$, '42501', null, 'a visitor cannot read messages');
select throws_ok($$insert into hub.contact_messages (name, email, topic, message) values ('x', 'x@x.co', 'other', 'hello there!')$$,
  '42501', null, 'a visitor cannot insert past the function');
select throws_ok($$select hub.send_contact('x', 'not-an-email', 'website', 'hello there friend')$$, '23514', null,
  'a bad email is refused');
select throws_ok($$select hub.send_contact('x', 'a@b.co', 'crypto', 'hello there friend')$$, '23514', null,
  'an unknown topic is refused');
select throws_ok($$select hub.send_contact('x', 'a@b.co', 'other', 'hi')$$, '23514', null,
  'a message under 10 characters is refused');
select lives_ok($$select hub.send_contact('Ploy', 'ploy@test.local', 'website', 'ขอเพิ่มรายละเอียดอีกนิดครับ')$$,
  'the same address can write again');
select lives_ok($$select hub.send_contact('Ploy', 'PLOY@test.local', 'website', 'ข้อความที่สามของวันนี้')$$,
  'a third message within the hour still goes through');
select throws_ok($$select hub.send_contact('Ploy', 'ploy@test.local', 'website', 'ข้อความที่สี่ในชั่วโมงเดียว')$$,
  'P0001', 'slow down', 'the fourth message from one address in an hour is refused, whatever the case');

-- ── a member ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select hub.admin_contact_messages()$$, '42501', 'admins only', 'a member cannot read the inbox');
select throws_ok($$select hub.admin_delete_contact(1)$$, '42501', 'admins only', 'a member cannot delete');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(
  (select jsonb_build_object('n', jsonb_array_length(m), 'name', m -> -1 ->> 'name', 'email', m -> -1 ->> 'email')
    from hub.admin_contact_messages() m),
  '{"n": 3, "name": "Ploy", "email": "ploy@test.local"}'::jsonb,
  'the admin sees every message, trimmed and with the email lower-cased');
select lives_ok($$select hub.admin_mark_contact((hub.admin_contact_messages() -> -1 ->> 'id')::bigint, true);
  select hub.admin_delete_contact((hub.admin_contact_messages() -> 0 ->> 'id')::bigint)$$,
  'the admin can mark a message read and delete one');

reset role;
select results_eq(
  $$select (select count(*) from hub.contact_messages where read_at is not null),
    (select count(*) from hub.contact_messages),
    (select count(*) from hub.admin_actions where action = 'contact')$$,
  $$values (1::bigint, 2::bigint, 1::bigint)$$,
  'one message read, one deleted, and the delete is in the log');

select * from finish();
rollback;
