# Lotu Waitlist — Data and API Contract

## Design rules

Public forms send requests only to same-origin serverless endpoints. Supabase credentials with database-reading/writing power are never sent to browsers. Registration records contain contact details and must be treated as private personal data. Use one PostgreSQL table with role-specific nullable columns; a single individual may register separately under different roles.

## Registration fields

| Field | Type / validation | Consumer | Business provider | Repairman |
| --- | --- | --- | --- | --- |
| `role` | enum: `consumer`, `business_provider`, `repairman` | Required | Required | Required |
| `full_name` | 2–120 chars, trimmed; contact name for business | Required | Required | Required |
| `phone_e164` | validated/normalized Nigerian number, preferably WhatsApp | Required | Required | Required |
| `city_area` | 2–120 chars, trimmed; Abuja targeting | Required | Required | Required |
| `email_lower` | valid email, trimmed lowercase | Optional | Optional | Optional |
| `service_interests` | short optional text / allowlisted options if defined | Optional | Not used | Not used |
| `business_name` | 2–160 chars, trimmed | Not used | Required | Not used |
| `service_type` | 2–120 chars, trimmed | Not used | Required | Not used |
| `primary_trade` | `electrical`, `plumbing` or `carpentry` | Not used | Not used | Required |
| `years_experience` | integer 0–70 | Not used | Not used | Required |
| `privacy_acknowledged` | boolean must be true for submission; database stores notice version and timestamp | Required | Required | Required |
| `marketing_opt_in` | boolean default false, independent of privacy | Optional | Optional | Optional |
| `source` | short allowlisted referral/campaign code | Optional | Optional | Optional |
| `turnstile_token` | verified on server, never stored with registration | Required in live mode | Required | Required |

For email, missing means SQL NULL, never an empty string. Never store the Turnstile token, IP address, user agent, government ID, password or unnecessary booking details in the waitlist table. Keep long text bounded and escape it on output. Phone normalization must handle common local Nigerian input formats (e.g. `080...` and `+23480...`) without silently changing invalid numbers.

## Proposed PostgreSQL schema

The following is an implementation baseline. The backend phase must create a timestamped SQL migration, verify the permissions, and test uniqueness under concurrent submissions.

```sql
create extension if not exists pgcrypto;

create table if not exists public.waitlist_registrations (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('consumer', 'business_provider', 'repairman')),
  full_name text not null,
  phone_e164 text not null,
  email_lower text,
  city_area text not null,
  service_interests text,
  business_name text,
  service_type text,
  primary_trade text check (
    primary_trade is null or primary_trade in ('electrical', 'plumbing', 'carpentry')
  ),
  years_experience smallint check (
    years_experience is null or years_experience between 0 and 70
  ),
  marketing_opt_in boolean not null default false,
  privacy_notice_version text not null,
  consented_at timestamptz not null,
  source text,
  created_at timestamptz not null default now(),
  constraint waitlist_role_fields check (
    (role = 'consumer' and business_name is null and primary_trade is null)
    or
    (role = 'business_provider' and business_name is not null and service_type is not null and primary_trade is null)
    or
    (role = 'repairman' and primary_trade is not null and years_experience is not null and business_name is null)
  )
);

create unique index if not exists waitlist_role_phone_unique
  on public.waitlist_registrations (role, phone_e164);

create unique index if not exists waitlist_role_email_unique
  on public.waitlist_registrations (role, email_lower)
  where email_lower is not null;

create index if not exists waitlist_created_at_idx
  on public.waitlist_registrations (created_at desc);

create index if not exists waitlist_role_created_at_idx
  on public.waitlist_registrations (role, created_at desc);

alter table public.waitlist_registrations enable row level security;
revoke all on public.waitlist_registrations from anon, authenticated;
```

Do not grant blanket `anon` or `authenticated` access. Server-side trusted queries use a secret key. Cross-field requirements must also be enforced in server validation; avoid relying on UI only. Consider a database check on `email_lower` and `phone_e164` after validating client input, not as a substitute for robust server normalization.

## Public registration API

`POST /api/waitlist`

- `Content-Type: application/json`; bounded payload (e.g. 8 KB), same-origin CORS policy, HTTPS in production.
- Body contains only role-appropriate fields, privacy acknowledgement and an anti-bot token.
- Normalize, validate, verify Turnstile server-side, then perform one insert. Depend on database unique indexes for race-safe duplicate prevention.
- Disable all production success claims when Supabase credentials, Turnstile verification or privacy notice approval are missing.

Response contract:

| HTTP | Public code | Meaning |
| --- | --- | --- |
| 201 | `registered` | Database insert confirmed; browser can go to Success |
| 400 | `invalid_input` | Missing/invalid fields, consent or token |
| 409 | `already_registered` | No new record created; message does not identify matching phone/email |
| 413 | `payload_too_large` | Request limit exceeded |
| 429 | `too_many_requests` | Abuse threshold hit when a rate limiter is active |
| 503 | `temporarily_unavailable` | DB, verification or configuration unavailable; do not claim success |

Use a consistent JSON shape such as `{ "ok": false, "code": "invalid_input", "message": "...", "fieldErrors": {} }`. Avoid returning raw SQL errors, records, unmasked PII or user-existence details. Strictly cap error response size; send `Cache-Control: no-store` for sensitive routes.

## Personalized success page

Only redirect to `/success/` after receiving HTTP 201. Persist the first name temporarily using **sessionStorage** under a single-purpose key, remove it after use or on session close, and never place it in a query parameter. If direct navigation occurs without a confirmed submission context, render a generic welcome, not a fabricated registration confirmation. Sharing should contain only the public waitlist link and an authored invite message.

## Admin authentication and authorization

Use Supabase Auth for **manually provisioned** administrator accounts (no public registration). Choose a secure supported session pattern during implementation, with server-side validation of the Supabase Auth access token for **every** admin endpoint. After token validation, check the verified user's normalized email against exact server-side `ADMIN_ALLOWED_EMAILS`. A valid login without allowlist membership is **403 Forbidden**.

A publishable Supabase key can be used for supported authentication flows, but secret/service-role keys must never appear in `public/` or public build output. Raw waitlist rows are never queried directly from a public browser using an unprivileged key. Expired/invalid tokens cause a new login. Document the chosen token/cookie storage and sign-out behavior; no static or client-only authorization.

## Read-only admin API

| Endpoint | Verb | Behavior |
| --- | --- | --- |
| `/api/admin/session` | GET | Authenticated user status, role/permissions (no PII) |
| `/api/admin/summary` | GET | Counts by role, new today/yesterday/7 days, WAT day trend |
| `/api/admin/registrations` | GET | Paginated, server-filtered registrations; bounded page size |
| `/api/admin/export` | GET | Authorized CSV download with bounded filters |
| `/api/admin/login` | POST | If using server-managed session, verify credentials, issue secure session |
| `/api/admin/logout` | POST | If using server-managed session, end it |

The last two routes are implementation-dependent; if using another secure Supabase Auth method, document equivalent behavior instead of adding redundant credential-handling endpoints. Return **401** for unauthenticated and **403** for disallowed accounts. Always set `Cache-Control: private, no-store`, avoid PII in telemetry/logs, and sanitize HTML insertion and CSV cells. Prefix CSV cells beginning with `=`, `+`, `-`, `@`, tabs or carriage returns to prevent spreadsheet formula execution.

## Reporting time zone

The daily summary uses **Africa/Lagos (WAT; UTC+01:00)** day boundaries, not UTC midnight. Date range filtering uses inclusive start/exclusive end. Show previous day and seven-day breakdown, with filtered total counts that reconcile to database counts.

## Deferred integrations

No registration auto-reply emails, WhatsApp Business messages, paid analytics service, custom CRM, automatic referral rewards or manual waitlist record editing. Automated digest email is optional later after verifying a sending domain, a free-tier quota and a secure scheduled trigger.
