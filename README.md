# Lotu landing page

Run `./scripts/dev.sh` from the repository root with Python 3.7+.
Open http://127.0.0.1:8788/ and stop the server with Ctrl+C.

The static preview serves only `public/`. Visit `/`, `/waitlist/`, `/success/`,
`/privacy/` and `/admin/` directly. All five pages are unindexed development
placeholders. Review the noindex tags before launch.

No build, package installation or credentials are needed. The preview does
not execute Cloudflare Pages Functions. Reserve `functions/api/` for server
routes and `supabase/migrations/` for timestamped SQL migrations.

For future integration, copy `.dev.vars.example` to `.dev.vars` in the
repository root. Keep secrets out of `public/` and configure hosted secrets
separately.
