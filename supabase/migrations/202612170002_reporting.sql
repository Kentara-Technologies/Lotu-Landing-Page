begin;

-- Shared filters keep the dashboard, table and CSV consistent. Search terms are literal substrings.
create function public.lotu_filtered(p_filters jsonb)
returns setof public.waitlist_registrations
language sql stable security invoker set search_path = ''
as $$
  select r.* from public.waitlist_registrations r
  where (p_filters->>'role' is null or r.role = p_filters->>'role')
    and (p_filters->>'from' is null or r.created_at >= (p_filters->>'from')::timestamp at time zone 'Africa/Lagos')
    and (p_filters->>'through' is null or r.created_at < ((p_filters->>'through')::date + 1)::timestamp at time zone 'Africa/Lagos')
    and (p_filters->>'location' is null or strpos(lower(r.city_area), lower(p_filters->>'location')) > 0)
    and (p_filters->>'service' is null or strpos(lower(coalesce(r.service_type, r.primary_trade, r.service_interests, '')), lower(p_filters->>'service')) > 0)
    and (p_filters->>'search' is null or strpos(lower(concat_ws(' ', r.full_name, r.business_name, r.phone_e164, r.email_lower)), lower(p_filters->>'search')) > 0);
$$;

create function public.lotu_registrations(p_filters jsonb, p_limit integer, p_offset integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with filtered as materialized (select * from public.lotu_filtered(p_filters)),
  page as (
    select * from filtered order by created_at desc, id desc
    limit greatest(1, least(p_limit, 2001)) offset greatest(0, p_offset)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'rows', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb)
  );
$$;

create function public.lotu_summary(p_filters jsonb, p_days integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with bounds as (
    select (now() at time zone 'Africa/Lagos')::date as today
  ), filtered as materialized (
    select role, lower(city_area) as area, (created_at at time zone 'Africa/Lagos')::date as day
    from public.lotu_filtered(p_filters)
  ), days as (
    select today - i as day from bounds cross join generate_series(0, least(30, greatest(1, p_days)) - 1) as i
  ), counts as (
    select day, count(*) as total,
      count(*) filter (where role = 'consumer') as consumer,
      count(*) filter (where role = 'business_provider') as business_provider,
      count(*) filter (where role = 'repairman') as repairman
    from filtered cross join bounds where day between today - 29 and today group by day
  ), locations as (
    select area, count(*) as total from filtered group by area
  ), top_locations as (
    select area, total from locations order by total desc, area limit 30
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'today', coalesce((select total from counts where day = today), 0),
    'yesterday', coalesce((select total from counts where day = today - 1), 0),
    'last7', coalesce((select sum(total) from counts where day >= today - 6), 0),
    'roles', (select jsonb_build_object(
      'consumer', count(*) filter (where role = 'consumer'),
      'business_provider', count(*) filter (where role = 'business_provider'),
      'repairman', count(*) filter (where role = 'repairman')
    ) from filtered),
    'yesterdayRoles', jsonb_build_object(
      'consumer', coalesce((select consumer from counts where day = today - 1), 0),
      'business_provider', coalesce((select business_provider from counts where day = today - 1), 0),
      'repairman', coalesce((select repairman from counts where day = today - 1), 0)
    ),
    'trend', (select jsonb_agg(jsonb_build_object('date', days.day, 'count', coalesce(counts.total, 0)) order by days.day)
      from days left join counts using (day)),
    'locations', coalesce((select jsonb_agg(to_jsonb(l) order by total desc, area) from top_locations l), '[]'::jsonb),
    'otherLocations', coalesce((select sum(total) from locations), 0)
      - coalesce((select sum(total) from top_locations), 0)
  ) from bounds;
$$;

revoke all on function public.lotu_filtered(jsonb), public.lotu_registrations(jsonb, integer, integer),
  public.lotu_summary(jsonb, integer) from public, anon, authenticated;
grant execute on function public.lotu_filtered(jsonb), public.lotu_registrations(jsonb, integer, integer),
  public.lotu_summary(jsonb, integer) to service_role;

commit;
