-- CrocNotes keeps handwriting, documents and the card in the browser. A signed-in user can copy
-- them to their account and open them on another device. Signed out, nothing leaves the browser.

create schema crocnotes;
grant usage on schema crocnotes to authenticated, service_role;

create table crocnotes.items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  kind text not null check (kind in ('hand', 'doc', 'card')),
  data jsonb not null check (octet_length(data::text) <= 2097152),
  -- milliseconds, set by the device that changed it: the newer copy wins
  updated_at bigint not null check (updated_at >= 0),
  primary key (user_id, id)
);

comment on table crocnotes.items is
  'A user''s CrocNotes handwriting sets, documents and card. Owner only.';

alter table crocnotes.items enable row level security;

create policy "owner reads own items" on crocnotes.items
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "owner adds own items" on crocnotes.items
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "owner changes own items" on crocnotes.items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "owner removes own items" on crocnotes.items
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on crocnotes.items to authenticated;
grant all on crocnotes.items to service_role;

-- 200 items of at most 2 MB each: the app keeps 8 sets, 50 documents and 1 card, plus its trash.
create function crocnotes.item_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from crocnotes.items where user_id = new.user_id) > 200 then
    raise exception 'sync: item limit reached';
  end if;
  return null;
end;
$$;

revoke execute on function crocnotes.item_quota() from public, anon, authenticated;

create constraint trigger item_quota after insert on crocnotes.items
  for each row execute function crocnotes.item_quota();
