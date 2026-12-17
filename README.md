# Lotu landing page

Run `./scripts/dev.sh` from the repository root with Python 3.7+.
Open http://127.0.0.1:8788/ and stop the server with Ctrl+C.

The preview serves only `public/`. It requires no build, package installation or credentials.
It does not execute Cloudflare Pages Functions. Review the noindex tags before launch.

## Frontend preview

- `/` includes two enlargeable HTML/CSS concept screens. The Lotu text and favicon are temporary.
  Replace it with the approved logo and wordmark when supplied. The plumber and barber
  images are AI illustrations awaiting approved service photography.
- `/waitlist/` validates sample entries locally. Registration is closed by default.
  Keep it closed until the privacy notice is approved, Turnstile is connected, and
  the server validates requests and persists registrations. The client checks
  for an explicit open state on the form and a widget token before sending JSON.
  The server must enforce those requirements independently.
- `/success/` expects HTTP 201 with `ok: true` and `code: "registered"` from the
  waitlist endpoint before the form sets a one-use first name in session storage.
  Direct visits show a neutral greeting. Shared links use the current origin.
- `/privacy/` is a draft. Confirm retention and the public contact address before launch.
- `/admin/` is an empty interface. Its controls change local display state only.
  Protect this route and all reporting endpoints before connecting data.

## Assets and integration

Shared styles and design tokens live in `public/assets/css/base.css`. Sora and Nunito Sans
are self-hosted Latin variable fonts from Fontsource. The icon sprite uses Lucide.
Their licenses are alongside the assets.

Reserve `functions/api/` for Pages Functions and `supabase/migrations/` for timestamped SQL.
For later integration, copy `.dev.vars.example` to `.dev.vars` in the repository root.
Keep secrets out of `public/` and configure hosted secrets separately.
