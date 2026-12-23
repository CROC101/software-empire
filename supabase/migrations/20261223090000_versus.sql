-- versus: compare two Claude Code setups. A row exists only while its owner shares it, so
-- "stop sharing" is a delete. Other people read shared rows only through versus.shared_pcs(),
-- which never returns who the owner is.
create schema versus;
grant usage on schema versus to authenticated;

create table versus.pcs (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- public handle of the row, so the listing never needs user_id
  id uuid not null unique default gen_random_uuid(),
  label text not null check (label = btrim(label) and char_length(label) between 1 and 24),
  scan jsonb not null check (jsonb_typeof(scan) = 'object' and octet_length(scan::text) <= 200000),
  updated_at timestamptz not null default now()
);
comment on table versus.pcs is 'One shared Claude Code setup per account: names, versions and status only.';

alter table versus.pcs enable row level security;

create policy "own pc: read" on versus.pcs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own pc: share" on versus.pcs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "own pc: update" on versus.pcs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own pc: stop sharing" on versus.pcs for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on versus.pcs from anon, authenticated;
grant select, delete on versus.pcs to authenticated;
grant insert (user_id, label, scan), update (user_id, label, scan) on versus.pcs to authenticated;

create function versus.touch_pc() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function versus.touch_pc() from public;
create trigger touch_pc before insert or update on versus.pcs
  for each row execute function versus.touch_pc();

-- Online means the owner has a crocwork page open: hub.online was touched in the last 90 seconds.
create function versus.shared_pcs()
returns table (id uuid, label text, scan jsonb, updated_at timestamptz, online boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.label, p.scan, p.updated_at,
    coalesce(o.seen_at > now() - interval '90 seconds', false) as online,
    p.user_id = (select auth.uid()) as mine
  from versus.pcs p
  left join hub.online o on o.user_id = p.user_id
  where (select auth.uid()) is not null
  -- shortcut: the 50 most relevant setups, add search and paging when more than 50 people share
  order by mine desc, online desc, p.updated_at desc
  limit 50;
$$;
revoke execute on function versus.shared_pcs() from public, anon;
grant execute on function versus.shared_pcs() to authenticated;
