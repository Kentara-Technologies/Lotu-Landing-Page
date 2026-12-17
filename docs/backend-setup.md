# Phase 3 backend setup

## Set up Supabase

1. Create or select a Supabase Free project. Use a separate project or local Supabase instance for test registrations.
2. In the Supabase SQL Editor, run the three files in `supabase/migrations/` in filename order. Each migration is transactional. For Supabase CLI management, apply them to the intended project using the normal migration workflow and keep its migration history in sync. Use one method per environment.
3. In Authentication settings, enable Email with passwords and turn off **Allow new users to sign up**. Disable anonymous sign-ins and any unused providers. From **Authentication → Users → Add user**, create the first administrator with their exact email and a strong password. Confirm the email after verifying ownership. Add the same email to the server-side allowlist.
4. Copy the project URL and the publishable and secret API keys from the project’s API settings. The legacy anon and service-role keys also work in the corresponding variables. Store the secret key in server configuration. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)

The waitlist table enforces normalized phones, nullable normalized email, role-specific fields and per-role uniqueness. Reporting functions use read-only queries with Africa/Lagos calendar boundaries. RLS protects registration and rate-limit tables, and SQL grants restrict privileged access to the server role.

## Configure environment variables

Copy values to the existing ignored `.dev.vars` for local development, or use the Cloudflare Worker runtime settings for the target environment.
Copy values to the existing ignored `.dev.vars` for local development, or use the Cloudflare Worker runtime settings for the target environment.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase project origin with no path |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key or legacy anon key for Supabase Auth |
| `SUPABASE_SECRET_KEY` | Secret key or legacy service-role key |
| `ADMIN_ALLOWED_EMAILS` | Exact approved admin email addresses separated by commas |
| `RATE_LIMIT_SECRET` | A random secret of at least 32 characters. Generate one with `openssl rand -hex 32` |
| `SITE_ORIGIN` | Exact site origin without a trailing slash. Local default is `http://127.0.0.1:8788` |
| `TURNSTILE_SITE_KEY` | Public site key for the widget |
| `TURNSTILE_SECRET_KEY` | Paired secret key for server verification |
| `PRIVACY_NOTICE_VERSION` | Identifier of the approved notice served at `/privacy/` |
| `WAITLIST_OPEN` | `false` by default. Set to `true` after the privacy notice and target environment are ready |
| `WAITLIST_SOURCES` | Optional comma-separated referral codes. Leave empty when unused |

Use separate configuration for preview and production, including separate Turnstile hostname restrictions. Set exactly one origin per environment. The local `.dev.vars` file has no effect on Cloudflare deployments. Live registration verifies the widget hostname and `waitlist` action on the server.

## Run locally

With Node.js 22+ installed, fill the ignored `.dev.vars` and run:

```sh
./scripts/dev-api.sh
```

Open `http://127.0.0.1:8788/waitlist/` and `http://127.0.0.1:8788/admin/`. Wrangler serves `public/` and the Worker. The Python preview remains available for static viewing. For disposable local registration testing, Cloudflare provides public Turnstile test keys. Use them with a local or disposable database. The code rejects test keys for a non-loopback site. [Wrangler local development](https://developers.cloudflare.com/workers/development-testing/) · [Turnstile test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
Open `http://127.0.0.1:8788/waitlist/` and `http://127.0.0.1:8788/admin/`. Wrangler serves `public/` and the Worker. The Python preview remains available for static viewing. For disposable local registration testing, Cloudflare provides public Turnstile test keys. Use them with a local or disposable database. The code rejects test keys for a non-loopback site. [Wrangler local development](https://developers.cloudflare.com/workers/development-testing/) · [Turnstile test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)

To choose another local port, run `LOTU_DEV_PORT=8731 ./scripts/dev-api.sh` and set the local `SITE_ORIGIN` to `http://127.0.0.1:8731`. Restart Wrangler after editing bindings. The Python preview serves static files only and cannot accept registrations.

If your real Turnstile widget rejects localhost (error 110200), use Cloudflare’s public test pair for a loopback test. The flags override the local keys for that process only. Use synthetic entries and a disposable database where available.

```sh
LOTU_DEV_PORT=8731 ./scripts/dev-api.sh \
  --var TURNSTILE_SITE_KEY:1x00000000000000000000AA \
  --var TURNSTILE_SECRET_KEY:1x0000000000000000000000000000000AA
  --var TURNSTILE_SITE_KEY:1x00000000000000000000AA \
  --var TURNSTILE_SECRET_KEY:1x0000000000000000000000000000000AA
```

For this command, use `SITE_ORIGIN=http://127.0.0.1:8731` and `WAITLIST_OPEN=true` in the ignored `.dev.vars`. Open `http://127.0.0.1:8731/waitlist/` and check each role. In `/admin/`, log in with an approved account, filter to your tests, export the CSV, and sign out. Have an authorized database operator remove only your synthetic records when finished.


Open `/api/waitlist/config` on the same origin as the form. `open: true` means the server has enabled the waitlist and supplied the site key. A `closed` state is explicit. An `unavailable` state means a required setting failed the configuration check. Missing or non-JSON responses usually indicate the wrong URL, a static preview, or a deployment without the API routes. An open response still requires a successful Turnstile challenge and Supabase insert.

## Configure Cloudflare Workers when authorized

| Workers Builds setting | Value |
| --- | --- |
| Repository | `Kentara-Technologies/Lotu-Landing-Page` |
| Worker name | `lotu-landing-page` (match `wrangler.toml`) |
| Production branch | `main` after the migration is approved and merged |
| Root directory | Repository root |
| Build command | Leave blank |
| Deploy command | `npx wrangler deploy` |

Wrangler bundles `worker.js` and uploads assets from `public/`. Public pages use the static asset binding. API and admin requests run the Worker first. The admin template is bundled with the Worker so Static Assets cannot serve it directly. [Workers Static Assets configuration](https://developers.cloudflare.com/workers/static-assets/binding/)

Set the bindings listed above in **Workers & Pages → lotu-landing-page → Settings → Variables and Secrets** for the intended environment. Store the Supabase secret, Turnstile secret, rate-limit secret and admin allowlist as secrets. Keep `.dev.vars` local. Set `SITE_ORIGIN` to the exact Worker URL or custom-domain origin and authorize its hostname in Turnstile.

Use `npx wrangler deploy --dry-run --outdir /tmp/lotu-worker-build` for a local bundle check. After deployment approval, verify the Worker preview before switching the public domain. Keep the existing Pages deployment available for rollback during that check. Confirm that `GET /api/waitlist/config` returns JSON and that `GET /api/admin/session` returns HTTP 401 to guests. Keep `WAITLIST_OPEN=false` until the privacy notice and target environment are ready.

## Diagnose production waitlist availability

Open `/api/waitlist/config` on the same hostname as the form. This endpoint is public and sends private, no-store JSON. An open response includes the public Turnstile site key. It never includes credentials, server-side configuration values or private registration data.

| Response | What to check |
| --- | --- |
| HTTP 200 with `open: true` | The Worker’s configuration gate passed. Turnstile and the database still need to succeed for each submission. |
| HTTP 200 with `state: "closed"` | The active Worker version has `WAITLIST_OPEN=false`. |
| HTTP 200 with `state: "unavailable"` | Routing works. Check the runtime bindings below on the active Worker version. |
| HTTP 404, HTML, or an access challenge | Check the active deployment and hostname. Confirm it uses `worker.js` and `assets.run_worker_first` includes `/api/*`. For an access challenge, review rules on the public waitlist paths while retaining admin authorization. |

In **Workers & Pages → lotu-landing-page → Settings → Variables and Secrets**, check the **runtime** bindings on the production Worker. Values under **Settings → Build → Build variables and secrets** are available to the build process and do not populate `env` at runtime. Local `.dev.vars` does not populate production either.

- Set `WAITLIST_OPEN` to `true` as text after the privacy notice is approved.
- Set `SITE_ORIGIN` to one exact HTTPS origin. If the form is served at `https://lotu-landing-page.odosaenaruero.workers.dev/waitlist/`, use `https://lotu-landing-page.odosaenaruero.workers.dev`. Omit the trailing slash and path. Use the custom domain’s exact origin if that is where users open the form.
- Set `SUPABASE_URL` to the intended project’s HTTPS origin and `SUPABASE_SECRET_KEY` to that project’s encrypted server key. Retain `SUPABASE_PUBLISHABLE_KEY` and `ADMIN_ALLOWED_EMAILS` for admin sign-in.
- Set `TURNSTILE_SITE_KEY` and the encrypted `TURNSTILE_SECRET_KEY` to the live widget pair for the hostname. Keep the widget’s `waitlist` action verification in place.
- Set `RATE_LIMIT_SECRET` as an encrypted secret of at least 32 characters. Preserve the existing value when repairing other bindings.
- Set `PRIVACY_NOTICE_VERSION` to the identifier of the approved notice served at `/privacy/`. It must contain 1–40 letters, digits, periods, underscores or hyphens.

Confirm the corrected bindings are on the version serving production traffic. When using Wrangler to publish an approved version, preserve dashboard text bindings with `--keep-vars`. [Runtime and build variables](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Workers Wrangler commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/)

## API behavior

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/waitlist/config` | Returns registration availability and the public site key when open |
| POST | `/api/waitlist` | Validates, applies the rate limit, verifies the widget and inserts one row |
| POST | `/api/admin/login` | Verifies credentials with Supabase Auth and sets an administrator cookie |
| POST | `/api/admin/logout` | Revokes the current Supabase session and clears the cookie |
| GET | `/api/admin/session` | Returns authorized session status and permissions |
| GET | `/api/admin/summary` | Returns counts, yesterday’s role summary, trends and the location breakdown |
| GET | `/api/admin/registrations` | Returns matching registrations in pages of 25 |
| GET | `/api/admin/export` | Downloads matching registrations up to 2,000 rows. Narrow the filters for larger results |

Admin cookies are host-only, HttpOnly and SameSite Strict, with Secure on HTTPS. Plain HTTP works on loopback for local development. The cookie expires at the earlier of the Supabase JWT expiry and one hour after login. The app does not persist a refresh token. Each protected request checks the verified email and confirms the Supabase session still exists. A service outage may prevent server logout confirmation, but the response still clears the browser cookie. [Supabase sign-out and token lifetime](https://supabase.com/docs/guides/auth/signout)

Reports apply the same server-side filters. Date filters include the start and end calendar days in WAT. Search matches names, business names, phone and email. Private text filters go in the same-origin `X-Lotu-Filters` header, with JSON encoded by `encodeURIComponent`. Role, dates, page and trend length use query parameters. Location counts group case variants and display the 30 largest locations plus the remaining count. CSV output quotes all values and protects spreadsheet formula cells.

Valid submission attempts are limited to 10 per IP per fixed ten-minute window. Admin sign-in attempts are limited to eight per IP per window. The database stores keyed hashes and counters. Expired counters are cleared on subsequent rate-limit calls. Turnstile also checks public submissions.

## Run the isolated database and API tests

```sh
npm install --prefix /tmp/lotu-test @electric-sql/pglite
LOTU_TEST_PGLITE=/tmp/lotu-test/node_modules/@electric-sql/pglite/dist/index.js node tests/backend.test.mjs
```

The suite applies the migrations to an in-memory PostgreSQL database and exercises the API handlers with fixture HTTP responses for Supabase and Turnstile. It uses synthetic records inside the test database.
The suite applies the migrations to an in-memory PostgreSQL database and exercises the API handlers with fixture HTTP responses for Supabase and Turnstile. It uses synthetic records inside the test database.
