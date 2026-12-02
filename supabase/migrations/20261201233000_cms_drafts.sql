-- CMS drafts (C2): an edit lands in a draft first, publishing puts the whole draft live in one
-- step, and every publish keeps a snapshot so the page can go back to any earlier version.
--   draft     cms.drafts: the page's pending changes; value null = back to the default in code
--   publish   cms.publish_page(app, page): applies the draft to cms.entries, records a release
--   roll back cms.restore_release(id): makes the page's live rows equal that release again
-- cms.entries keeps its CHECK and its audit trigger, so publishing is validated and logged as before.

-- the value shapes of cms.entries (20261101090000_cms_content.sql), callable from a CHECK
create function cms.valid_value(kind text, value jsonb) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(case kind
    when 'text' then jsonb_typeof(value -> 'text') = 'string'
      and char_length(value ->> 'text') <= 2000
    when 'number' then jsonb_typeof(value -> 'n') = 'number'
      and (value ->> 'n')::numeric between -1e12 and 1e12
    when 'image' then jsonb_typeof(value -> 'url') = 'string'
      and value ->> 'url' ~ '^(https://|http://(localhost|127\.0\.0\.1)(:[0-9]+)?/|/[^/\\])'
      and char_length(value ->> 'url') <= 2000
      and jsonb_typeof(value -> 'alt') = 'string'
      and char_length(value ->> 'alt') <= 300
    when 'link' then jsonb_typeof(value -> 'label') = 'string'
      and char_length(value ->> 'label') <= 200
      and jsonb_typeof(value -> 'href') = 'string'
      and value ->> 'href' ~ '^(https://|mailto:|/($|[^/\\])|#)'
      and char_length(value ->> 'href') <= 2000
    when 'section' then jsonb_typeof(value -> 'visible') = 'boolean'
      and jsonb_typeof(value -> 'order') = 'number'
      and (value ->> 'order')::numeric between 0 and 999
  end, false);
$$;

-- ── drafts: admins only, never public ──
create table cms.drafts (
  app text not null check (app ~ '^[a-z0-9-]{1,32}$'),
  page text not null check (page ~ '^[a-z0-9-]{1,64}$'),
  key text not null check (key ~ '^[a-z0-9_.-]{1,64}$'),
  kind text not null check (kind in ('text', 'number', 'image', 'link', 'section')),
  value jsonb check (value is null or cms.valid_value(kind, value)),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  primary key (app, page, key)
);
comment on table cms.drafts is 'Unpublished CMS changes. Admins only; value null resets the field to its default.';
create trigger drafts_touch before insert or update on cms.drafts
  for each row execute function cms.touch_updated_at();

alter table cms.drafts enable row level security;
create policy "admins work on drafts" on cms.drafts
  for all to authenticated using ((select cms.is_admin())) with check ((select cms.is_admin()));
grant select, insert (app, page, key, kind, value), update (app, page, key, kind, value), delete
  on cms.drafts to authenticated;
grant all on cms.drafts to service_role;

-- ── releases: the page's live rows after each publish / roll back, written by the functions only ──
create table cms.releases (
  id bigint generated always as identity primary key,
  app text not null,
  page text not null,
  kind text not null check (kind in ('baseline', 'publish', 'rollback')),
  snapshot jsonb not null,
  rollback_of bigint references cms.releases (id) on delete set null,
  actor uuid default auth.uid() references auth.users (id) on delete set null,
  at timestamptz not null default now()
);
comment on table cms.releases is 'Snapshots of a CMS page, one per publish or roll back. Admins read; functions write.';
create index releases_page on cms.releases (app, page, id desc);
alter table cms.releases enable row level security;
create policy "admins read releases" on cms.releases
  for select to authenticated using ((select cms.is_admin()));
grant select on cms.releases to authenticated;
grant all on cms.releases to service_role;

create function cms.page_rows(text, text) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('key', e.key, 'kind', e.kind, 'value', e.value) order by e.key),
    '[]')
  from cms.entries e where e.app = $1 and e.page = $2;
$$;

/** Puts the page's draft live and returns the new release id. */
create function cms.publish_page(app text, page text) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  release_id bigint;
begin
  if not cms.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('cms:' || publish_page.app || '/' || publish_page.page));
  if not exists (select 1 from cms.drafts d where d.app = publish_page.app and d.page = publish_page.page) then
    raise exception 'nothing to publish' using errcode = '22023';
  end if;
  -- the first publish keeps what was live before it, so that one can be rolled back too
  if not exists (select 1 from cms.releases r where r.app = publish_page.app and r.page = publish_page.page) then
    insert into cms.releases (app, page, kind, snapshot)
    values (publish_page.app, publish_page.page, 'baseline', cms.page_rows(publish_page.app, publish_page.page));
  end if;

  delete from cms.entries e using cms.drafts d
  where d.app = publish_page.app and d.page = publish_page.page and d.value is null
    and e.app = d.app and e.page = d.page and e.key = d.key;
  insert into cms.entries as e (app, page, key, kind, value)
  select d.app, d.page, d.key, d.kind, d.value from cms.drafts d
  where d.app = publish_page.app and d.page = publish_page.page and d.value is not null
  on conflict on constraint entries_pkey do update set kind = excluded.kind, value = excluded.value
  where e.kind is distinct from excluded.kind or e.value is distinct from excluded.value;
  delete from cms.drafts d where d.app = publish_page.app and d.page = publish_page.page;

  insert into cms.releases (app, page, kind, snapshot)
  values (publish_page.app, publish_page.page, 'publish', cms.page_rows(publish_page.app, publish_page.page))
  returning id into release_id;
  return release_id;
end;
$$;

/** Makes the page live exactly as release `id` left it (its draft stays) and returns the new release id. */
create function cms.restore_release(id bigint) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  target cms.releases;
  release_id bigint;
begin
  if not cms.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  select * into target from cms.releases r where r.id = restore_release.id;
  if target.id is null then
    raise exception 'unknown release' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('cms:' || target.app || '/' || target.page));

  delete from cms.entries e
  where e.app = target.app and e.page = target.page
    and not exists (select 1 from jsonb_array_elements(target.snapshot) s where s ->> 'key' = e.key);
  insert into cms.entries as e (app, page, key, kind, value)
  select target.app, target.page, s.key, s.kind, s.value
  from jsonb_to_recordset(target.snapshot) as s (key text, kind text, value jsonb)
  on conflict on constraint entries_pkey do update set kind = excluded.kind, value = excluded.value
  where e.kind is distinct from excluded.kind or e.value is distinct from excluded.value;

  insert into cms.releases (app, page, kind, snapshot, rollback_of)
  values (target.app, target.page, 'rollback', cms.page_rows(target.app, target.page), target.id)
  returning releases.id into release_id;
  return release_id;
end;
$$;

revoke execute on function cms.page_rows(text, text), cms.publish_page(text, text),
  cms.restore_release(bigint) from public;
grant execute on function cms.publish_page(text, text), cms.restore_release(bigint) to authenticated;
