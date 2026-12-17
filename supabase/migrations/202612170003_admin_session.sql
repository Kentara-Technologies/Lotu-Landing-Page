begin;

-- A signed JWT can outlive Supabase sign-out. Check that its session still exists.
create function public.lotu_admin_session_active(p_session uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions
    where id = p_session and user_id = p_user and (not_after is null or not_after > now())
  );
$$;
revoke all on function public.lotu_admin_session_active(uuid, uuid) from public, anon, authenticated;
grant execute on function public.lotu_admin_session_active(uuid, uuid) to service_role;

commit;
