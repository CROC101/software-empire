-- Orders keep their price and parties, finished orders stay finished, order_events only grows.
-- Runs as the superuser on purpose: the guards must hold for service_role and the SQL editor too.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('a1111111-1111-1111-1111-111111111111', 'seller@ledger.local'),
  ('a2222222-2222-2222-2222-222222222222', 'buyer@ledger.local'),
  ('a3333333-3333-3333-3333-333333333333', 'staff@ledger.local'),
  ('a4444444-4444-4444-4444-444444444444', 'buyer2@ledger.local');

insert into commerce.services (id, seller_id, title, description, category, price_satang, delivery_days, published)
values ('b0000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111',
        'ทำเว็บให้ร้าน', 'ออกแบบและทำเว็บให้ร้านค้าเล็ก ๆ ครบจบ', 'DEVELOPMENT', 150000, 5, true);

insert into commerce.orders (id, service_id, buyer_id, seller_id, title, amount_satang, fee_satang, delivery_days, requirements)
values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
   'a2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111',
   'ทำเว็บให้ร้าน', 150000, 0, 5, 'หน้าแรก เมนู และแผนที่ร้าน'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001',
   'a4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111',
   'ทำเว็บให้ร้าน', 150000, 0, 5, 'หน้าแรกกับฟอร์มติดต่อร้าน');

insert into commerce.order_events (order_id, actor_id, from_status, to_status, note) values
  ('c0000000-0000-0000-0000-000000000001', 'a2222222-2222-2222-2222-222222222222', null, 'CREATED', null),
  ('c0000000-0000-0000-0000-000000000001', 'a3333333-3333-3333-3333-333333333333', 'CREATED', 'CREATED', 'staff note'),
  ('c0000000-0000-0000-0000-000000000002', 'a4444444-4444-4444-4444-444444444444', null, 'CREATED', null);

-- ── order_events only grows ──
select throws_ok($$update commerce.order_events set note = 'แก้ย้อนหลัง'$$,
  '42501', null, 'an event cannot be edited');
select throws_ok($$delete from commerce.order_events where order_id = 'c0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'an event cannot be deleted');
select throws_ok($$truncate commerce.order_events$$, '42501', null, 'the event log cannot be emptied');
select is((select count(*)::int from commerce.order_events), 3, 'all events still there');

-- ── the order keeps what was agreed ──
select throws_ok($$update commerce.orders set amount_satang = 1 where id = 'c0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'the price cannot change after ordering');
select throws_ok($$update commerce.orders set seller_id = 'a3333333-3333-3333-3333-333333333333'
                   where id = 'c0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'the parties cannot change');
select lives_ok($$update commerce.orders set status = 'RELEASED' where id = 'c0000000-0000-0000-0000-000000000001'$$,
  'status still moves forward');
select throws_ok($$update commerce.orders set status = 'DISPUTED' where id = 'c0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'a finished order stays finished');
select throws_ok($$delete from commerce.orders where id = 'c0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'an order cannot be deleted directly');
select throws_ok($$truncate commerce.orders cascade$$, '42501', null, 'orders cannot be emptied');

-- deleting the service only unlinks it, even from a finished order
delete from commerce.services where id = 'b0000000-0000-0000-0000-000000000001';
select is((select service_id from commerce.orders where id = 'c0000000-0000-0000-0000-000000000001'), null,
  'a deleted service is unlinked from a finished order');

-- ── account deletion (PDPA) still works ──
delete from auth.users where id = 'a3333333-3333-3333-3333-333333333333';
select is((select count(*)::int from commerce.order_events where note = 'staff note' and actor_id is null), 1,
  'a deleted actor is forgotten, the event stays');
delete from auth.users where id = 'a4444444-4444-4444-4444-444444444444';
select is((select count(*)::int from commerce.orders where id = 'c0000000-0000-0000-0000-000000000002'), 0,
  'a deleted buyer takes their order');
select is((select count(*)::int from commerce.order_events where order_id = 'c0000000-0000-0000-0000-000000000002'), 0,
  'and its events');

select * from finish();
rollback;
