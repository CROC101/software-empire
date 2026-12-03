-- Wording for everyone, not a campus: the scheduling error no longer says "อาจารย์" (teacher).
-- is_staff() means the app's ADMIN / STAFF, so the message names ผู้ดูแลระบบ. Logic unchanged.
create or replace function community.create_meeting(
  channel uuid, title text, starts_at timestamptz, ends_at timestamptz, agenda text default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := community.require_user();
  t text := btrim(coalesce(title, ''));
  a text := nullif(btrim(coalesce(agenda, '')), '');
  span interval := ends_at - starts_at;
  new_id uuid;
  member uuid;
begin
  if community.require_member(channel) <> 'MODERATOR' and not community.is_staff() then
    raise exception 'เฉพาะผู้ดูแลห้องหรือผู้ดูแลระบบเท่านั้นที่นัดประชุมได้' using errcode = '42501';
  end if;
  if char_length(t) not between 1 and 200 then raise exception 'หัวข้อต้องยาว 1-200 ตัวอักษร' using errcode = 'P0001'; end if;
  if char_length(a) > 4000 then raise exception 'วาระยาวได้ไม่เกิน 4000 ตัวอักษร' using errcode = 'P0001'; end if;
  if starts_at is null or ends_at is null or span <= interval '0' then
    raise exception 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม' using errcode = 'P0001';
  end if;
  if span < interval '5 minutes' then raise exception 'นัดประชุมสั้นสุด 5 นาที' using errcode = 'P0001'; end if;
  if span > interval '8 hours' then
    raise exception 'นัดประชุมยาวสุด 8 ชั่วโมง ถ้าใส่วันที่ผิด ให้ตรวจปีอีกครั้ง' using errcode = 'P0001';
  end if;
  insert into community.meetings (channel_id, title, agenda, starts_at, ends_at, created_by)
  values (channel, t, a, create_meeting.starts_at, create_meeting.ends_at, me) returning id into new_id;
  for member in select user_id from community.channel_members where channel_id = channel loop
    perform community.notify(member, 'MEETING_INVITE', new_id::text,
      jsonb_build_object('channelId', channel, 'title', t, 'startsAt', create_meeting.starts_at));
  end loop;
  return new_id;
end;
$$;
