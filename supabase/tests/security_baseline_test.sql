-- Rules every table and function of every app must keep, read from the catalog, so a new migration
-- that forgets one fails here · run: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

create temp table ours as
  select oid, nspname from pg_namespace
  where nspname in (
    'canva', 'cms', 'commerce', 'community', 'hub', 'stream', 'tarot', 'toolboxes', 'versus'
  );

select is((select count(*) from ours), 9::bigint, 'every app schema is checked');

select is_empty(
  $$select o.nspname || '.' || c.relname from pg_class c join ours o on o.oid = c.relnamespace
    where c.relkind in ('r', 'p') and not c.relrowsecurity$$,
  'every table has row level security'
);

select is_empty(
  $$select o.nspname || '.' || c.relname from pg_class c join ours o on o.oid = c.relnamespace
    where c.relkind = 'v'
      and not coalesce(c.reloptions, '{}') && array['security_invoker=true', 'security_invoker=on']$$,
  'every view obeys the row level security of the person who asks'
);

select is_empty(
  $$select p.oid::regprocedure::text from pg_proc p join ours o on o.oid = p.pronamespace
    where p.prosecdef
      and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')$$,
  'every security definer function pins its search_path'
);

-- one row per function a visitor without an account can run with raised rights: add one on purpose only
select set_eq(
  $$select o.nspname || '.' || p.proname from pg_proc p join ours o on o.oid = p.pronamespace
    where p.prosecdef and p.prorettype <> 'trigger'::regtype
      and has_schema_privilege('anon', o.oid, 'usage')
      and has_function_privilege('anon', p.oid, 'execute')$$,
  array['cms.admin_role', 'cms.is_admin', 'hub.gate', 'hub.my_flags', 'hub.send_contact'],
  'visitors can run only the public security definer functions'
);

select is_empty(
  $$select p.oid::regprocedure::text from pg_proc p join ours o on o.oid = p.pronamespace
    where p.prosecdef and p.proname like 'admin\_%' and p.proname <> 'admin_role'
      and p.prosrc !~ '(require_|is_admin|is_staff|admin_role)'$$,
  'every admin function checks who is asking'
);

select * from finish();
rollback;
