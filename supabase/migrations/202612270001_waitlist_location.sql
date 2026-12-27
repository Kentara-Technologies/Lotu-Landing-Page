begin;

alter table public.waitlist_registrations
  add column state_or_fct text,
  add column fct_area text;

alter table public.waitlist_registrations
  add constraint waitlist_state_or_fct_check check (
    state_or_fct is null or state_or_fct in (
      'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
      'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
      'Federal Capital Territory (Abuja)', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano',
      'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
      'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
    )
  ),
  add constraint waitlist_fct_area_check check (
    (fct_area is null or (fct_area = btrim(fct_area) and char_length(fct_area) between 2 and 120
      and lower(fct_area) <> 'other' and fct_area !~ '[[:cntrl:]]'))
    and (
      (state_or_fct is null and fct_area is null)
      or (state_or_fct is not null and state_or_fct = 'Federal Capital Territory (Abuja)' and fct_area is not null)
      or (state_or_fct is not null and state_or_fct <> 'Federal Capital Territory (Abuja)' and fct_area is null)
    )
  );

create index waitlist_state_created_idx
  on public.waitlist_registrations (state_or_fct, created_at desc, id desc);

create or replace function public.lotu_filtered(p_filters jsonb)
returns setof public.waitlist_registrations
language sql stable security invoker set search_path = ''
as $$
  select r.* from public.waitlist_registrations r
  where (p_filters->>'role' is null or r.role = p_filters->>'role')
    and (p_filters->>'from' is null or r.created_at >= (p_filters->>'from')::timestamp at time zone 'Africa/Lagos')
    and (p_filters->>'through' is null or r.created_at < ((p_filters->>'through')::date + 1)::timestamp at time zone 'Africa/Lagos')
    and (p_filters->>'location' is null
      or strpos(lower(concat_ws(' ', r.city_area, r.state_or_fct, r.fct_area)), lower(p_filters->>'location')) > 0)
    and (p_filters->>'service' is null or strpos(lower(coalesce(r.service_type, r.primary_trade, r.service_interests, '')), lower(p_filters->>'service')) > 0)
    and (p_filters->>'search' is null or strpos(lower(concat_ws(' ', r.full_name, r.business_name, r.phone_e164, r.email_lower)), lower(p_filters->>'search')) > 0);
$$;

create or replace function public.lotu_summary(p_filters jsonb, p_days integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with bounds as (
    select (now() at time zone 'Africa/Lagos')::date as today
  ), filtered as materialized (
    select role,
      lower(coalesce(nullif(btrim(fct_area), ''), nullif(btrim(state_or_fct), ''), city_area)) as area,
      (created_at at time zone 'Africa/Lagos')::date as day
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

revoke all on function public.lotu_filtered(jsonb), public.lotu_summary(jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.lotu_filtered(jsonb), public.lotu_summary(jsonb, integer)
  to service_role;

commit;
