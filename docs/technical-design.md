# Lotu Landing Page — Technical Design Document

**Version:** 1.2  
**Date:** 17 December 2026  
**Status:** Development reference — frontend refinement and confirmed Figma frame sources

> A static website, one secure registration endpoint, a structured database and a protected read-only dashboard.


## 01. Architecture and responsibilities

| LAYER | IMPLEMENTATION | RESPONSIBILITY |
| --- | --- | --- |
| Frontend | HTML, CSS variables, vanilla JavaScript | Public pages, accessible forms, role switching, motion and sharing. |
| Hosting / API | Cloudflare Workers with Static Assets (Free) | Static site, HTTPS routes and server-side form/admin endpoints. |
| Database | Supabase PostgreSQL (Free) | Waitlist storage, role segmentation, uniqueness and grouped reporting. |
| Admin authentication | Supabase Auth + approved-admin allowlist | Protect read-only dashboard and prevent exposure of contact details. |
| Web analytics | Cloudflare Web Analytics (Free) | Visitor trends and marketing traffic; no personal data in analytics events. |
| Digest email | Resend (optional free-tier integration) | One daily internal summary, only after a sender domain is verified. |


## 02. Hosting decision and budget

Lotu is a Kentara commercial product. Vercel Hobby is not the selected free host because Hobby is limited to non-commercial personal use and cannot directly connect an organization-owned Git repository. Cloudflare Workers Builds supports the Kentara GitHub repository and serves static assets alongside the Worker API. Keep hosting and database on free tiers; purchase/renewal of lotu.ng is a separate, unavoidable domain cost.


## 03. Repository, routes and deployment

Repository: Kentara-Technologies / Lotu-Landing-Page. Domain: lotu.ng (not yet purchased); develop first on the generated Worker preview address, then configure the root domain as canonical and redirect www when purchased. Git-connected deployment from the main branch, with pull-request previews before merging.

| ROUTE | PURPOSE |
| --- | --- |
| / | Home and Coming Soon messaging. |
| /waitlist/ | Role selection and dynamic registration forms. |
| /success/ | Post-submit thank-you and sharing; no personal data in URL. |
| /privacy/ | Data collection, rights, retention and contact notice. |
| /admin/ | Restricted read-only waitlist reporting and CSV export. |
| POST /api/waitlist | Validates, normalizes, deduplicates and saves a registration. |


## 04. Public request path

Visitor chooses role → frontend shows relevant fields → browser POSTs JSON over HTTPS to /api/waitlist → the Worker validates and checks anti-abuse token → the Worker uses a server-only Supabase secret to insert into PostgreSQL → success screen appears after confirmed insertion. Never write directly to the database from unauthenticated public JavaScript.


## 05. Field requirements

| ROLE | REQUIRED | OPTIONAL |
| --- | --- | --- |
| Consumer | Full name, WhatsApp-preferred phone, city/area, role, privacy acknowledgement. | Email, service interests, separate marketing opt-in. |
| Business provider | Contact name, phone, business name, city/area, service type, role, privacy acknowledgement. | Email, separate marketing opt-in. |
| Repairman | Full name, phone, city/area, primary trade, years of experience, role, privacy acknowledgement. | Email, separate marketing opt-in. |


## 06. Single registration table

waitlist_registrations: id (UUID), role (consumer | business_provider | repairman), full_name/contact_name, phone_e164, email_lower, city_area, business_name, service_type, primary_trade, years_experience, service_interests, marketing_opt_in, privacy_notice_version, consented_at, source/referrer, created_at. Store only role-relevant optional values; no passwords, government IDs or booking details.


## 07. Duplicate and input rules

- Normalize Nigeria phone numbers to E.164 (+234…) and email addresses to trimmed lowercase before matching.
- Within the same role, block an existing phone match or an existing non-empty email match. A person may register under a different role.
- Enforce uniqueness server-side and at the database level to prevent simultaneous duplicate requests; handle conflicts gracefully.
- Validate role, required values, input lengths, accepted trade/service options, valid phone formats and the privacy acknowledgement.
- Return clear responses for success, already registered, invalid input and temporary error; never leak database errors or another person’s record.

## 08. Success and sharing

After accepted submission, hold the first name in temporary in-browser session state for “Thank you, [first name]!”; never append it to the URL. WhatsApp sharing uses an encoded wa.me/?text= link; Copy Link uses Clipboard API with fallback; native Share uses navigator.share when available. No paid WhatsApp API integration is required.


## 09. Read-only admin dashboard

/admin/ is protected by Supabase Auth and an exact approved-email allowlist checked on the server. A valid login alone must not grant access. Provide total registrations, today/yesterday/7-day counts, registrations by role, date trend, location/service filters, recent entries and CSV download. Show personal contact information only to authorized Kentara staff.

Admin endpoints perform authorized SELECT-only queries; no create, update or delete buttons. Keep Supabase service-role/secret credentials only in server-side environment variables. Enable Row Level Security and deny all direct public reads of waitlist records.


## 10. Daily summary

V1: a “Daily summary” panel in the dashboard with counts by role, new registrations and trends for the previous day in West Africa Time (UTC+1). Optional email: one scheduled GitHub Actions workflow (07:00 UTC, daily) reads the aggregates and sends a compact report to business@kentaratech.com through Resend Free after verifying a sending domain. Scheduled delivery is best-effort; the dashboard remains the source of truth. No sign-up confirmation email in V1.


## 11. Minimum security controls

- HTTPS only; server-side validation and a hidden honeypot field to reject obvious bots.
- Cloudflare Turnstile Free, with server-side token verification, as a lightweight safeguard against automated form submissions.
- No browser-accessible database secret, no anonymous SELECT permissions and no direct public database writes.
- Limit payload size and submissions; keep errors generic and do not disclose whether a phone/email belongs to someone else.
- Protect the admin page and each admin API response with authentication plus the approved-email authorization check.

## 12. Privacy and retention

Publish a dedicated privacy page and a concise notice on the form explaining purpose, fields, access, sharing with processors, deletion/contact channel and the applicable retention policy. Include separate unchecked marketing consent. Store the notice version/timestamp. Review the final notice and retention period before launch under applicable Nigerian data-protection requirements; do not state a retention period that has not been approved.


## 13. Analytics and communication boundaries

Use Cloudflare Web Analytics for privacy-conscious traffic analysis and database aggregate counts for waitlist conversion. Do not send phone numbers, names, email addresses or role-specific private records to analytics tools. Do not add mass mailing, referral rankings, WhatsApp auto-messages or user account features to V1.


## 14. Environment configuration

| SETTING | LOCATION / PURPOSE |
| --- | --- |
| SUPABASE_URL | Server-side API and authenticated dashboard data access. |
| SUPABASE_SECRET_KEY | Cloudflare server secret only; never publish to browser. |
| TURNSTILE_SITE_KEY / SECRET | Public widget ID on frontend; verifier secret on server. |
| ADMIN_ALLOWED_EMAILS | Server-side list of authorized Kentara administrators. |
| RESEND_API_KEY (optional) | GitHub Actions secret for the daily internal digest, if enabled. |
| SITE_ORIGIN | Preview origin before purchase; https://lotu.ng after domain verification. |


## 15. Launch sequence

- Use the existing Kentara GitHub repository; verify its remote and branch before configuring Cloudflare Worker previews and deployments.
- Provision Supabase Free, apply SQL schema and uniqueness constraints, enable RLS, and add private environment credentials.
- Implement public pages, dynamic role forms, POST API, admin authentication/reporting and personalized success/sharing.
- Enable free bot protection, validate privacy copy, test all roles and failure cases, and verify no personal data appears in logs or URLs.
- Launch at a Worker preview hostname; purchase lotu.ng later, configure DNS/canonical redirects, then open public registration.

## 16. Acceptance checks

| CHECK | PASS CONDITION |
| --- | --- |
| Form | Three roles and required fields work; invalid and duplicate requests are handled without saving extra rows. |
| Privacy | Notice and acknowledgement visible; access to contact data is restricted. |
| Dashboard | Only approved accounts can view statistics or export records; no modification path. |
| Sharing | WhatsApp, copy and native sharing all work when supported, with fallback. |
| Performance | Mobile layout, keyboard access, reduced motion, HTTPS, no console errors and metadata are verified. |
| Data | New registrations persist; daily role counts reconcile with the database. |


## 17. Free-tier operating constraints

Free services are subject to quotas and availability changes. Supabase Free currently includes a limited database allowance and can pause projects after low activity; this is not guaranteed always-on production hosting. Cloudflare Free limits Worker requests. Monitor usage and export periodic backups. Domain registration/renewal is paid and excluded from the zero-recurring-service-budget target.

## Implementation contract

See `docs/waitlist-contract.md` for the exact form payload, SQL schema, API response codes, and protected read-only dashboard requirements. All other implementation guidance is contained in `AGENTS.md` and these briefs.


## 18. Frontend refinement scope (December 2026)

The approved architectural stack, database design, API contract, hosting choice and security boundaries are **unchanged**. This revision is for the UI and copy only. Do not add backend services or alter form/API field semantics while refining the appearance.

- Retain existing page URLs and frontend scripts, forms, validation hooks, responsive behavior and admin dashboard shell.
- Remove gradient backgrounds in CSS and avoid substituting blurred gradient-like glows. Use solid backgrounds, accent cards and soft shadows. **Preserve and refine the existing visible Coming Soon badge** in the hero; it is a deliberate product-status indicator, not a decorative pill.
- Replace the text-only logo with the genuine lowercase Lotu icon-plus-wordmark once the file is available at `public/assets/brand/lotu-logo.svg` (or a documented transparent image alternative). Do not draw a generic Bluetooth trademark symbol.
- Export the **verified high-fidelity** Figma nodes (file `tga7KACUKo7yQ9VuReVjDt`): `31:1353` Consumer Home, `42:235` Repairs Hub, `42:2` Business Storefront, `42:718` Select Date & Time. Save as `public/assets/images/app/consumer-home.png`, `repairs-hub.png`, `business-storefront.png`, `select-date-time.png`. This must use the actual exported frames, not recreations or earlier wireframes. If Codex cannot access Figma, retain usable previews temporarily and flag the issue rather than making up files.
- Use licensed real stock photographs. Before copying any asset into `public/assets/images/`, verify its source and license and add a small source/attribution comment to the project’s existing README or another already-existing repository record, if required by its terms.
- Keep all new navigation CTAs actionable; marketing visuals do not link to nonexistent app booking pages.
- Footer email is requested as `info@kentara.com`, **subject to verifying that the mailbox exists before production publication**. Link to `https://kentaratech.com` for parent-company information. Omit a phone number.
- Confirm the national positioning (“coming to Nigeria; starting in Abuja”) does not incorrectly promise nationwide availability at initial launch.
