-- hub contact form: signed-in members write only through hub.send_contact (rate-limited, reply
-- address = their account email), admins read with the sender's account · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'owner@test.local', '{}'),
  ('22222222-2222-2222-2222-222222222222', 'Ploy@Test.local', '{"name":"Ploy K."}'),
  ('33333333-3333-3333-3333-333333333333', 'other@test.local', '{}');
insert into cms.admins (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'owner');

-- ── a visitor (not signed in) ──
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select hub.send_contact('Ploy', 'website', 'อยากได้เว็บร้านกาแฟ 1 หน้า', 'LINE ploy')$$,
  '42501', null, 'a visitor must sign up or sign in before writing');
select throws_ok($$select * from hub.contact_messages$$, '42501', null, 'a visitor cannot read messages');

-- ── a member ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}', true);
select lives_ok($$select hub.send_contact(' Ploy ', 'website', 'อยากได้เว็บร้านกาแฟ 1 หน้า', ' LINE: ploy.k ')$$,
  'a member can leave a message');
select throws_ok($$insert into hub.contact_messages (name, email, topic, message) values ('x', 'x@x.co', 'other', 'hello there!')$$,
  '42501', null, 'a member cannot insert past the function');
select throws_ok($$select * from hub.contact_messages$$, '42501', null, 'a member cannot read messages');
select throws_ok($$select hub.send_contact('x', 'crypto', 'hello there friend', 'LINE x')$$, '23514', null,
  'an unknown topic is refused');
select throws_ok($$select hub.send_contact('x', 'other', 'hi', 'LINE x')$$, '23514', null,
  'a message under 10 characters is refused');
select throws_ok($$select hub.send_contact('x', 'other', 'hello there friend', repeat('x', 121))$$, '23514', null,
  'a contact channel over 120 characters is refused');
select lives_ok($$select hub.send_contact('Ploy', 'website', 'ขอเพิ่มรายละเอียดอีกนิดครับ', 'LINE: ploy.k');
  select hub.send_contact('Ploy', 'website', 'ข้อความที่สามของวันนี้', 'LINE: ploy.k')$$,
  'up to three messages an hour go through');
select throws_ok($$select hub.send_contact('Ploy', 'website', 'ข้อความที่สี่ในชั่วโมงเดียว', 'LINE: ploy.k')$$,
  'P0001', 'slow down', 'the fourth message from one account in an hour is refused');
select throws_ok($$select hub.admin_contact_messages()$$, '42501', 'admins only', 'a member cannot read the inbox');
select throws_ok($$select hub.admin_delete_contact(1)$$, '42501', 'admins only', 'a member cannot delete');

-- another account has its own limit
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal1"}', true);
select lives_ok($$select hub.send_contact('O', 'other', 'สวัสดีครับ อยากถามราคา', 'FB other')$$,
  'the limit is per account');

-- ── the admin ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is(
  (select jsonb_build_object('n', jsonb_array_length(m), 'name', m -> -1 ->> 'name',
      'email', m -> -1 ->> 'email', 'channel', m -> -1 ->> 'channel',
      'account', m -> -1 -> 'account' ->> 'id', 'account_name', m -> -1 -> 'account' ->> 'name',
      'sent', m -> -1 -> 'account' -> 'sent')
    from hub.admin_contact_messages() m),
  '{"n": 4, "name": "Ploy", "email": "ploy@test.local", "channel": "LINE: ploy.k",
    "account": "22222222-2222-2222-2222-222222222222", "account_name": "Ploy K.", "sent": 3}'::jsonb,
  'the admin sees each message with the account that sent it; the reply address is the account email');
select lives_ok($$select hub.admin_mark_contact((hub.admin_contact_messages() -> -1 ->> 'id')::bigint, true);
  select hub.admin_delete_contact((hub.admin_contact_messages() -> 0 ->> 'id')::bigint)$$,
  'the admin can mark a message read and delete one');

reset role;
select results_eq(
  $$select (select count(*) from hub.contact_messages where read_at is not null),
    (select count(*) from hub.contact_messages),
    (select count(*) from hub.admin_actions
      where action = 'contact' and actor = '11111111-1111-1111-1111-111111111111')$$,
  $$values (1::bigint, 3::bigint, 1::bigint)$$,
  'one message read, one deleted, and the delete is in the log');

-- a deleted account leaves its messages, without the account
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
select is((select count(*) from hub.contact_messages where user_id is null), 3::bigint,
  'deleting an account keeps its messages, without the link');

select * from finish();
rollback;
