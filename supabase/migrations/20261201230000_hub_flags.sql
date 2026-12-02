-- Feature flags (C1): ship code dark, switch it on for admins, then named test accounts, then
-- everyone, without a deploy. Apps ask hub.my_flags() once per page; only the admin_* functions
-- write, and every change lands in hub.admin_actions with the old and new row.

create table hub.flags (
  key text primary key check (key ~ '^[a-z0-9][a-z0-9_.-]{0,47}$'),
  note text not null default '' check (char_length(note) <= 200),
  -- off → admins (TOTP) → testers (admins + the accounts below) → on (everyone, signed in or not)
  rollout text not null default 'off' check (rollout in ('off', 'admins', 'testers', 'on')),
  testers uuid[] not null default '{}' check (cardinality(testers) <= 50),
  updated_at timestamptz not null default now()
);
-- no policies: the tester list names accounts, so nobody reads the table straight from the API
alter table hub.flags enable row level security;

alter table hub.admin_actions drop constraint admin_actions_action_check;
alter table hub.admin_actions add constraint admin_actions_action_check check (
  action in ('ban', 'unban', 'make_admin', 'remove_admin', 'suspend', 'sign_out', 'settings', 'app',
    'reveal', 'flag')
);

/** The keys switched on for this session, sorted. Unknown or off keys are simply absent. */
create function hub.my_flags() returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(f.key order by f.key), '{}')
  from hub.flags f
  where f.rollout = 'on'
    or (f.rollout in ('admins', 'testers') and cms.is_admin())
    or (f.rollout = 'testers' and (select auth.uid()) = any (f.testers));
$$;

/** Every flag for the back office; testers come with their masked email (B7). */
create function hub.admin_flags() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'key', f.key, 'note', f.note, 'rollout', f.rollout, 'updated_at', f.updated_at,
      'testers', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'email', hub.mask_email(u.email)) order by t.n)
        from unnest(f.testers) with ordinality t(id, n)
        left join auth.users u on u.id = t.id
      ), '[]')
    ) order by f.key)
    from hub.flags f
  ), '[]');
end;
$$;

/**
 * Create or change a flag. `testers` holds account ids or emails (one per entry, any case);
 * an entry that matches no account raises, so a typo never silently drops a tester.
 */
create function hub.admin_set_flag(key text, note text, rollout text, testers text[]) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  wanted text[] := array(
    select distinct lower(btrim(t)) from unnest(coalesce(admin_set_flag.testers, '{}')) t where btrim(t) <> ''
  );
  ids uuid[];
  before_row hub.flags;
  after_row hub.flags;
begin
  perform hub.require_admin();
  select array_agg(u.id order by u.id) into ids
  from auth.users u
  where u.id::text = any (wanted) or lower(u.email) = any (wanted);
  if (
    select count(*) from unnest(wanted) w
    where not exists (select 1 from auth.users u where u.id::text = w or lower(u.email) = w)
  ) > 0 then
    raise exception 'unknown tester' using errcode = '22023';
  end if;
  select * into before_row from hub.flags f where f.key = admin_set_flag.key;
  insert into hub.flags as f (key, note, rollout, testers)
  values (admin_set_flag.key, btrim(admin_set_flag.note), admin_set_flag.rollout, coalesce(ids, '{}'))
  on conflict on constraint flags_pkey do update set
    note = excluded.note, rollout = excluded.rollout, testers = excluded.testers, updated_at = now()
  returning * into after_row;
  insert into hub.admin_actions (actor, action, detail) values ((select auth.uid()), 'flag',
    jsonb_build_object('old', to_jsonb(before_row) - 'updated_at', 'new', to_jsonb(after_row) - 'updated_at'));
end;
$$;

create function hub.admin_delete_flag(key text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  before_row hub.flags;
begin
  perform hub.require_admin();
  delete from hub.flags f where f.key = admin_delete_flag.key returning * into before_row;
  if before_row.key is not null then
    insert into hub.admin_actions (actor, action, detail) values ((select auth.uid()), 'flag',
      jsonb_build_object('old', to_jsonb(before_row) - 'updated_at', 'new', null));
  end if;
end;
$$;

revoke execute on function hub.my_flags(), hub.admin_flags(), hub.admin_set_flag(text, text, text, text[]),
  hub.admin_delete_flag(text) from public;
grant execute on function hub.my_flags() to anon, authenticated;
grant execute on function hub.admin_flags(), hub.admin_set_flag(text, text, text, text[]),
  hub.admin_delete_flag(text) to authenticated;
