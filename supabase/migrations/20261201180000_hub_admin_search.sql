-- Ctrl+K in the back office: find an account or an order by a few letters.
-- Admins only (admin + aal2 via hub.require_admin); read-only, no tables.
create or replace function hub.admin_search(q text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  term text := btrim(coalesce(q, ''));
  pat text;
begin
  perform hub.require_admin();
  if char_length(term) < 2 or char_length(term) > 80 then
    return jsonb_build_object('users', '[]'::jsonb, 'orders', '[]'::jsonb);
  end if;
  -- % and _ typed by the admin are letters, not wildcards
  pat := '%' || replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return jsonb_build_object(
    'users', coalesce((
      select jsonb_agg(u)
      from (
        select a.id, a.email, coalesce(p.display_name, a.raw_user_meta_data ->> 'name') as name
        from auth.users a
          left join hub.profiles p on p.user_id = a.id
        where a.email ilike pat
          or coalesce(p.display_name, a.raw_user_meta_data ->> 'name') ilike pat
        order by a.email
        limit 6
      ) u
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(o)
      from (
        select o.id, o.title, o.status, o.amount_satang, b.email as buyer
        from commerce.orders o
          left join auth.users b on b.id = o.buyer_id
          left join auth.users s on s.id = o.seller_id
        where starts_with(o.id::text, lower(term))
          or o.title ilike pat
          or b.email ilike pat
          or s.email ilike pat
        order by o.created_at desc
        limit 6
      ) o
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function hub.admin_search(text) from public, anon;
grant execute on function hub.admin_search(text) to authenticated;
