-- Commerce: the order record is the audit trail, so it only grows.
--
-- No money passes through the platform, but each order still records what was agreed (price,
-- parties) and every step taken (order_events). From now on:
--   * an order's price, fee, title and parties never change after it is placed;
--   * a finished order (RELEASED, CANCELLED, REFUNDED) stays finished;
--   * order_events is append-only: a correction is a new event with a note, never an edit;
--   * neither table can be emptied with TRUNCATE.
-- The one exception is deleting an account (PDPA): its orders and their events go with it through
-- the foreign keys, and events it acted on keep their row with actor_id cleared.
-- This binds service_role and the SQL editor too, not only signed-in users.

create function commerce.guard_order() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    -- only the cascade from a deleted buyer or seller account (its auth.users row is gone by now)
    if not exists (select 1 from auth.users where id = old.buyer_id)
       or not exists (select 1 from auth.users where id = old.seller_id) then
      return old;
    end if;
    raise exception 'ลบคำสั่งซื้อไม่ได้ ประวัติต้องอยู่ครบ' using errcode = '42501';
  end if;
  if (new.amount_satang, new.fee_satang, new.title, new.buyer_id, new.seller_id, new.created_at)
     is distinct from
     (old.amount_satang, old.fee_satang, old.title, old.buyer_id, old.seller_id, old.created_at) then
    raise exception 'ราคาและคู่สัญญาของคำสั่งซื้อแก้ไม่ได้หลังสั่งแล้ว' using errcode = '42501';
  end if;
  if old.status in ('RELEASED', 'CANCELLED', 'REFUNDED') and new.status is distinct from old.status then
    raise exception 'คำสั่งซื้อนี้จบแล้ว (%) เปลี่ยนสถานะไม่ได้', old.status using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger orders_guard before update or delete on commerce.orders
  for each row execute function commerce.guard_order();

create function commerce.guard_order_event() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- the cascade from a deleted order (which itself only goes with a deleted account)
  if tg_op = 'DELETE' and not exists (select 1 from commerce.orders where id = old.order_id) then
    return old;
  end if;
  -- the actor's account was deleted: the event stays, only who did it is forgotten
  if tg_op = 'UPDATE' and new.actor_id is null and old.actor_id is not null
     and not exists (select 1 from auth.users where id = old.actor_id)
     and (new.id, new.order_id, new.from_status, new.to_status, new.note, new.created_at)
         is not distinct from
         (old.id, old.order_id, old.from_status, old.to_status, old.note, old.created_at) then
    return new;
  end if;
  raise exception 'ประวัติคำสั่งซื้อเพิ่มได้อย่างเดียว แก้หรือลบไม่ได้' using errcode = '42501';
end;
$$;

create trigger order_events_append_only before update or delete on commerce.order_events
  for each row execute function commerce.guard_order_event();

-- TRUNCATE skips row triggers, so it gets its own
create function commerce.forbid_truncate() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'ล้างตาราง % ไม่ได้ ประวัติต้องอยู่ครบ', tg_table_name using errcode = '42501';
end;
$$;

create trigger orders_no_truncate before truncate on commerce.orders
  for each statement execute function commerce.forbid_truncate();
create trigger order_events_no_truncate before truncate on commerce.order_events
  for each statement execute function commerce.forbid_truncate();

revoke all on function commerce.guard_order(), commerce.guard_order_event(), commerce.forbid_truncate()
  from public, anon, authenticated;
