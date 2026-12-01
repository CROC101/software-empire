-- Audit log page (/admin/log): one searchable list of every admin change (hub switches, users,
-- CMS content), and "restore the old value" from a row. Deleted CMS content is the trash: the
-- audit trigger already keeps the old value, so a reset field can be brought back for 30 days.
-- Restores go through the same checked paths as a normal edit, so they are logged too.

/**
 * The newest 200 changes from both logs. q matches who, whom, the action or the CMS key;
 * source = 'hub' | 'cms' | '' (both); trash = only CMS content removed in the last 30 days.
 * `restorable` says whether hub.admin_restore would accept the row.
 */
create function hub.admin_history(q text default '', source text default '', trash boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  pattern text := '%' || replace(replace(replace(coalesce(btrim(q), ''), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform hub.require_admin();
  return coalesce((
    select jsonb_agg(r order by r.at desc)
    from (
      select * from (
        select 'hub' as source, l.id, l.at, l.action, a.email as actor,
          coalesce(t.email, l.detail -> 'new' ->> 'slug') as target,
          l.detail -> 'old' as old, l.detail -> 'new' as new,
          l.action in ('settings', 'app') and coalesce(l.detail ? 'old', false) as restorable
        from hub.admin_actions l
          left join auth.users a on a.id = l.actor
          left join auth.users t on t.id = l.target
        where not trash
        union all
        select 'cms', c.id, c.at, lower(c.action), a.email,
          c.app || '/' || c.page || '/' || c.key,
          c.old_value, c.new_value,
          c.at > now() - interval '30 days'
        from cms.audit_log c
          left join auth.users a on a.id = c.actor
        where not trash or (c.action = 'DELETE' and c.at > now() - interval '30 days')
      ) x
      where (coalesce(admin_history.source, '') = '' or x.source = admin_history.source)
        and (x.actor ilike pattern or x.target ilike pattern or x.action ilike pattern)
      order by x.at desc
      limit 200
    ) r
  ), '[]'::jsonb);
end;
$$;

/**
 * Puts back the value a log row replaced. Hub settings (owner only) and app switches go through
 * their admin_set_* function; a CMS field gets its old value back (or is removed if the change
 * created it) within 30 days. User actions are undone with their own buttons instead.
 */
create function hub.admin_restore(source text, id bigint) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  h hub.admin_actions;
  c cms.audit_log;
  o jsonb;
begin
  perform hub.require_admin();
  if source = 'hub' then
    select * into h from hub.admin_actions l where l.id = admin_restore.id;
    if not found then
      raise exception 'no such log row' using errcode = 'P0002';
    end if;
    o := h.detail -> 'old';
    if h.action = 'settings' and o is not null then
      perform hub.admin_set_settings((o ->> 'launch_at')::timestamptz, o ->> 'soon_message', o ->> 'announcement');
    elsif h.action = 'app' and o is not null then
      perform hub.admin_set_app(o ->> 'slug', o ->> 'status', o ->> 'message', (o ->> 'login')::boolean);
    else
      raise exception 'this change cannot be restored from the log' using errcode = '22023';
    end if;
  elsif source = 'cms' then
    select * into c from cms.audit_log l where l.id = admin_restore.id;
    if not found then
      raise exception 'no such log row' using errcode = 'P0002';
    end if;
    if c.at <= now() - interval '30 days' then
      raise exception 'older than 30 days' using errcode = '22023';
    end if;
    if c.old_value is null then
      delete from cms.entries e where (e.app, e.page, e.key) = (c.app, c.page, c.key);
    else
      -- the log has no kind column: the value's shape names it (the table's check proves the pair)
      insert into cms.entries (app, page, key, kind, value)
      values (c.app, c.page, c.key,
        case
          when c.old_value ? 'text' then 'text'
          when c.old_value ? 'n' then 'number'
          when c.old_value ? 'url' then 'image'
          when c.old_value ? 'href' then 'link'
          else 'section'
        end,
        c.old_value)
      on conflict (app, page, key) do update set kind = excluded.kind, value = excluded.value;
    end if;
  else
    raise exception 'source is hub or cms' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function hub.admin_history(text, text, boolean), hub.admin_restore(text, bigint) from public;
grant execute on function hub.admin_history(text, text, boolean), hub.admin_restore(text, bigint) to authenticated;
