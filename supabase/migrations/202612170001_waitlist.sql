begin;

create table public.waitlist_registrations (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('consumer', 'business_provider', 'repairman')),
  full_name text not null check (full_name = btrim(full_name) and char_length(full_name) between 2 and 120),
  phone_e164 text not null check (phone_e164 ~ '^\+234[789][01][0-9]{8}$'),
  email_lower text check (
    char_length(email_lower) <= 254 and email_lower = lower(btrim(email_lower))
    and email_lower ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  city_area text not null check (city_area = btrim(city_area) and char_length(city_area) between 2 and 120),
  service_interests text check (char_length(service_interests) between 1 and 240),
  business_name text check (char_length(business_name) between 2 and 160),
  service_type text check (char_length(service_type) between 2 and 120),
  primary_trade text check (primary_trade in ('electrical', 'plumbing', 'carpentry')),
  years_experience smallint check (years_experience between 0 and 70),
  marketing_opt_in boolean not null default false,
  privacy_notice_version text not null check (char_length(privacy_notice_version) between 1 and 40),
  consented_at timestamptz not null default now(),
  source text check (source ~ '^[a-z0-9_-]{1,32}$'),
  created_at timestamptz not null default now(),
  constraint waitlist_role_fields check (
    (role = 'consumer' and business_name is null and service_type is null and primary_trade is null and years_experience is null)
    or (role = 'business_provider' and business_name is not null and service_type is not null
      and service_interests is null and primary_trade is null and years_experience is null)
    or (role = 'repairman' and primary_trade is not null and years_experience is not null
      and business_name is null and service_type is null and service_interests is null)
  )
);

create unique index waitlist_role_phone_unique on public.waitlist_registrations (role, phone_e164);
create unique index waitlist_role_email_unique on public.waitlist_registrations (role, email_lower)
  where email_lower is not null;
create index waitlist_created_idx on public.waitlist_registrations (created_at desc, id desc);
create index waitlist_role_created_idx on public.waitlist_registrations (role, created_at desc, id desc);

alter table public.waitlist_registrations enable row level security;
revoke all on public.waitlist_registrations from public, anon, authenticated, service_role;
grant insert, select on public.waitlist_registrations to service_role;

create table public.lotu_rate_limits (
  bucket text primary key check (bucket ~ '^[a-f0-9]{64}$'),
  resets_at timestamptz not null,
  hits integer not null check (hits > 0)
);
create index lotu_rate_limits_expiration on public.lotu_rate_limits (resets_at);
alter table public.lotu_rate_limits enable row level security;
revoke all on public.lotu_rate_limits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.lotu_rate_limits to service_role;

create function public.lotu_take_rate_slot(p_bucket text, p_limit integer)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
  current_time_at_request timestamptz := now();
  window_end timestamptz := date_bin(interval '10 minutes', current_time_at_request, '2000-01-01 UTC'::timestamptz)
    + interval '10 minutes';
  accepted boolean;
begin
  -- Expired counters are removed during subsequent traffic. Never record the raw IP.
  delete from public.lotu_rate_limits where resets_at < current_time_at_request - interval '10 minutes';
  insert into public.lotu_rate_limits as bucket (bucket, resets_at, hits)
  values (p_bucket, window_end, 1)
  on conflict (bucket) do update set
    resets_at = greatest(bucket.resets_at, excluded.resets_at),
    hits = case when bucket.resets_at < excluded.resets_at then 1 else bucket.hits + 1 end
  where bucket.resets_at < excluded.resets_at or bucket.hits < p_limit
  returning true into accepted;
  return coalesce(accepted, false);
end;
$$;

revoke all on function public.lotu_take_rate_slot(text, integer) from public, anon, authenticated;
grant execute on function public.lotu_take_rate_slot(text, integer) to service_role;

commit;
