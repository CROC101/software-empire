-- community Phase B1 (Instagram-style posts): hashtags, a place name, alt text per photo and people tags.
-- Who sees a tag follows the post (posts RLS) and the block list, same as everything else in community.

-- ── hashtags: read from the title + body, so an edit path never has to keep them in sync ──
-- #word in Latin letters, digits, _ or Thai (U+0E00-U+0E7F); lower-cased, distinct in first-seen order, at most 30
create function community.hashtags(body text) returns text[]
language sql immutable parallel safe set search_path = ''
as $$
  select coalesce(array(
    select lower(m.tag[1])
    from regexp_matches(coalesce(body, ''), '#([A-Za-z0-9_฀-๿]{1,50})', 'g') with ordinality as m (tag, ord)
    group by lower(m.tag[1])
    order by min(m.ord)
    limit 30
  ), '{}');
$$;

alter table community.posts
  add column location text check (char_length(location) between 1 and 80),
  add column hashtags text[] not null generated always as (community.hashtags(title || ' ' || content)) stored;
create index posts_hashtags_idx on community.posts using gin (hashtags);

alter table community.post_media
  add column alt_text text check (char_length(alt_text) between 1 and 300);

-- ── people tags ──
create table community.post_tags (
  post_id uuid not null references community.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (post_id, user_id)
);
create index on community.post_tags (user_id, post_id);

alter table community.post_tags enable row level security;
-- a tag shows where its post shows, never across a block with the tagged person
create policy "tags on visible posts outside blocks" on community.post_tags
  for select to authenticated using (
    exists (select 1 from community.posts p where p.id = post_id)
    and not community.is_blocked_either(auth.uid(), user_id)
  );
-- the tagged person can take themselves off; the author can take anyone off
create policy "tagged person or author removes a tag" on community.post_tags
  for delete to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from community.posts p where p.id = post_id and p.author_id = auth.uid())
  );
grant select, delete on community.post_tags to authenticated;
grant all on community.post_tags to service_role;

-- ── create_post: same rules as before, plus place, alt text and tags ──
drop function community.create_post(text, text, text, uuid[]);
create function community.create_post(
  title text default null, content text default null, course_tag text default null, asset_ids uuid[] default null,
  location text default null, alt_texts text[] default null, tagged uuid[] default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := community.require_user();
  t text := btrim(coalesce(title, ''));
  c text := btrim(coalesce(content, ''));
  tag text := nullif(btrim(coalesce(course_tag, '')), '');
  place text := nullif(btrim(coalesce(location, '')), '');
  people uuid[] := coalesce(tagged, '{}');
  new_id uuid;
begin
  if t = '' and c = '' and coalesce(cardinality(asset_ids), 0) = 0 then
    raise exception 'โพสต์ว่างเปล่า ต้องมีหัวข้อ เนื้อหา หรือรูป/วิดีโออย่างน้อยหนึ่งอย่าง' using errcode = 'P0001';
  end if;
  if char_length(t) > 200 then raise exception 'หัวข้อยาวได้ไม่เกิน 200 ตัวอักษร' using errcode = 'P0001'; end if;
  if char_length(c) > 8000 then raise exception 'เนื้อหายาวได้ไม่เกิน 8000 ตัวอักษร' using errcode = 'P0001'; end if;
  if tag is not null and tag !~ '^[A-Z]{2,4}[0-9]{3}$' then
    raise exception 'แท็กวิชาต้องอยู่ในรูปแบบเช่น CS201' using errcode = 'P0001';
  end if;
  if char_length(place) > 80 then raise exception 'ชื่อสถานที่ยาวได้ไม่เกิน 80 ตัวอักษร' using errcode = 'P0001'; end if;
  if coalesce(cardinality(alt_texts), 0) > coalesce(cardinality(asset_ids), 0) then
    raise exception 'คำอธิบายรูปมีมากกว่าจำนวนรูป' using errcode = 'P0001';
  end if;
  if exists (select 1 from unnest(alt_texts) a where char_length(btrim(a)) > 300) then
    raise exception 'คำอธิบายรูปยาวได้ไม่เกิน 300 ตัวอักษร' using errcode = 'P0001';
  end if;
  if cardinality(people) > 20 then raise exception 'แท็กคนได้ไม่เกิน 20 คน' using errcode = 'P0001'; end if;
  if (select count(distinct x) from unnest(people) x) <> cardinality(people) then
    raise exception 'แท็กคนซ้ำกัน' using errcode = 'P0001';
  end if;
  if me = any (people) then raise exception 'แท็กตัวเองไม่ได้' using errcode = 'P0001'; end if;
  -- a missing account and a blocked one look the same, so tags can't probe the block list
  if exists (
    select 1 from unnest(people) x
    where not exists (select 1 from community.profiles pr where pr.user_id = x)
       or community.is_blocked_either(me, x)
  ) then
    raise exception 'แท็กบางคนไม่ได้' using errcode = 'P0001';
  end if;
  if (select count(*) from community.posts where author_id = me and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'โพสต์ถี่เกินไป รอสักครู่แล้วลองใหม่' using errcode = 'P0001';
  end if;
  perform community.claim_assets(asset_ids, array['IMAGE', 'VIDEO']);

  insert into community.posts (author_id, title, content, course_tag, location)
  values (me, t, c, tag, place) returning id into new_id;
  insert into community.post_media (post_id, asset_id, position, alt_text)
  select new_id, x.asset, x.ord - 1, nullif(btrim(alt_texts[x.ord]), '')
  from unnest(asset_ids) with ordinality as x (asset, ord);
  insert into community.post_tags (post_id, user_id) select new_id, x from unnest(people) x;
  return new_id;
end;
$$;
revoke all on function community.create_post(text, text, text, uuid[], text, text[], uuid[]) from public;
grant execute on function community.create_post(text, text, text, uuid[], text, text[], uuid[]) to authenticated;

-- ── post_view: new columns go at the end (activity views select from it) ──
create or replace view community.post_view with (security_invoker = true) as
select
  p.id, p.author_id, p.title, p.content, p.course_tag, p.comment_count, p.created_at,
  community.can_comment(p.author_id) as can_comment,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'assetId', a.id, 'kind', a.kind, 'mimeType', a.mime_type, 'path', a.object_path, 'alt', pm.alt_text)
      order by pm.position)
    from community.post_media pm join community.assets a on a.id = pm.asset_id
    where pm.post_id = p.id
  ), '[]'::jsonb) as media,
  p.location,
  p.hashtags,
  -- tags you may see (post_tags RLS drops people across a block)
  coalesce((select array_agg(t.user_id order by t.user_id) from community.post_tags t where t.post_id = p.id),
    '{}'::uuid[]) as tagged,
  exists (select 1 from community.post_media pm where pm.post_id = p.id) as has_media
from community.posts p;
