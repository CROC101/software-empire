-- Instagram-style posts: hashtags, place, alt text, people tags (community Phase B1) · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'alice@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'bob@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'carol@test.local'),
  ('44444444-4444-4444-4444-444444444444', 'dave@test.local');
-- dave blocked alice
insert into community.blocks (blocker_id, blocked_id)
values ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111');

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

create function pg_temp.upload(asset_name text, file text, mime text, bytes bigint) returns void
language plpgsql security definer as $$
begin
  insert into ids select asset_name, i.id from community.create_upload_intent(file, bytes, 'attachments') i;
  insert into storage.objects (bucket_id, name, metadata)
  select 'community-' || a.bucket, a.object_path, jsonb_build_object('size', bytes, 'mimetype', mime)
  from community.assets a where a.id = (select id from ids where name = asset_name);
  perform community.commit_asset((select id from ids where name = asset_name));
end;
$$;

select is(community.hashtags('ไปทะเล #Sea #ทะเลสวย #sea ไม่ใช่#'), array['sea', 'ทะเลสวย'],
  'hashtags are lower-cased, distinct and read Thai');
select is(community.hashtags(''), '{}'::text[], 'no hashtags gives an empty list');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select pg_temp.upload('p1', 'beach.png', 'image/png', 800);

select throws_ok(
  $$select community.create_post(content => 'x', tagged => array['11111111-1111-1111-1111-111111111111'::uuid])$$,
  'P0001', null, 'you cannot tag yourself'
);
select throws_ok(
  $$select community.create_post(content => 'x', tagged => array['44444444-4444-4444-4444-444444444444'::uuid])$$,
  'P0001', null, 'you cannot tag someone across a block'
);
select throws_ok(
  $$select community.create_post(content => 'x', tagged => array['22222222-2222-2222-2222-222222222222'::uuid,
    '22222222-2222-2222-2222-222222222222'::uuid])$$,
  'P0001', null, 'the same person twice is refused'
);
select throws_ok(
  $$select community.create_post(content => 'x', alt_texts => array['one photo too many'])$$,
  'P0001', null, 'alt text needs a photo to describe'
);
select throws_ok(
  $$select community.create_post(content => 'x', location => repeat('ก', 81))$$,
  'P0001', null, 'place names stop at 80 characters'
);

insert into ids values ('post', community.create_post(
  '', 'วันนี้ที่ #MaeJo กับ #เพื่อน', null, array[(select id from ids where name = 'p1')],
  '  มหาวิทยาลัยแม่โจ้  ', array['เพื่อนสองคนยืนหน้าตึก'],
  array['22222222-2222-2222-2222-222222222222'::uuid, '33333333-3333-3333-3333-333333333333'::uuid]
));
select is(
  (select location from community.post_view where id = (select id from ids where name = 'post')),
  'มหาวิทยาลัยแม่โจ้', 'the place is trimmed and stored'
);
select is(
  (select hashtags from community.post_view where id = (select id from ids where name = 'post')),
  array['maejo', 'เพื่อน'], 'the post carries its hashtags'
);
select is(
  (select media -> 0 ->> 'alt' from community.post_view where id = (select id from ids where name = 'post')),
  'เพื่อนสองคนยืนหน้าตึก', 'alt text rides with the photo'
);
select is(
  (select cardinality(tagged) from community.post_view where id = (select id from ids where name = 'post')),
  2, 'both tags show to the author'
);
select ok(
  (select has_media from community.post_view where id = (select id from ids where name = 'post')),
  'a photo post counts as media for explore'
);

-- ── carol, tagged: sees the tag and removes their own ──
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select ok(
  (select '33333333-3333-3333-3333-333333333333'::uuid = any (tagged) from community.post_view
   where id = (select id from ids where name = 'post')),
  'the tagged person finds the post by their tag'
);
delete from community.post_tags where post_id = (select id from ids where name = 'post');
select is(
  (select count(*)::int from community.post_tags where post_id = (select id from ids where name = 'post')),
  1, 'a tagged person removes only their own tag'
);

-- ── dave blocked alice: dave sees neither the post nor its tags ──
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is(
  (select count(*)::int from community.post_tags where post_id = (select id from ids where name = 'post')),
  0, 'tags on a blocked author''s post stay hidden'
);

-- ── bob cannot add tags by hand ──
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok(
  $$insert into community.post_tags (post_id, user_id)
    values ((select id from ids where name = 'post'), '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'tags are written only through create_post'
);

select * from finish();
rollback;
