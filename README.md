# Lotu landing page

To run the full site including the waitlist API and admin routes, configure `.dev.vars`
(see [Backend setup](docs/backend-setup.md)) and run `./scripts/dev-api.sh` from the
repository root. Open http://127.0.0.1:8788/ and stop the server with Ctrl+C. Keep the
port in `SITE_ORIGIN` aligned with the Wrangler port.

`./scripts/dev.sh` also starts Wrangler by default. For static-only viewing, run `./scripts/dev.sh --static` with Python 3.7+.
Open http://127.0.0.1:8080/ and stop the server with Ctrl+C.

The preview serves only `public/`. It requires no build, package installation or credentials.
It does not execute the Cloudflare Worker and cannot accept waitlist registrations.
Review the noindex tags before launch.

For Supabase, the Cloudflare Worker and backend tests, see [Backend setup](docs/backend-setup.md).

## Frontend preview

- `/` uses four original high-fidelity PNG exports from the
  [Lotu Figma file](https://www.figma.com/design/tga7KACUKo7yQ9VuReVjDt/Lotu-Priority-Wireframes).
  The header and footer use `public/assets/brand/lotu-logo.svg`, which embeds the supplied JPEG and filters out its background.
  The browser icon uses the symbol cropped from the same artwork. Confirm `info@kentara.com` before launch.
- `/waitlist/` opens when the server is configured and registration is enabled.
- `/success/` shows a personalized greeting after the API confirms an insert.
  Direct visits show a neutral greeting. Shared links use the current origin.
- `/privacy/` is a draft. Confirm retention and the public contact address before opening registration.
- `/admin/` requires a Supabase Auth login from an approved administrator in the Worker preview.

## Assets and integration

Shared styles and design tokens live in `public/assets/css/base.css`. Sora and Nunito Sans
are self-hosted Latin variable fonts from Fontsource. The icon sprite uses Lucide.
Their licenses are alongside the assets.

The screens under `public/assets/images/app/` are 360 × 800 exports.

| PNG | Source node |
| --- | --- |
| consumer-home.png | C01 · 31:1353 |
| repairs-hub.png | C07 · 42:235 |
| business-storefront.png | C04 · 42:2 |
| select-date-time.png | C26 · 42:718 |

Scenario photography under the [Unsplash License](https://unsplash.com/license)

- [Electrical work by Emmanuel Ikwuegbu](https://unsplash.com/photos/electrician-installing-wiring-with-yellow-hardhat-_2AlIm-F6pw)
- [Haircut by Ato Aikins](https://unsplash.com/photos/a-man-getting-his-hair-cut-by-a-barber-9ORXOd7g01s)

The photos illustrate situations. The subjects are not presented as Lotu users or providers.
Confirm any necessary model releases before publication, as the [Unsplash terms](https://unsplash.com/terms)
exclude rights to recognizable people's likenesses.

Reserve `functions/api/` for Worker API handlers and `supabase/migrations/` for timestamped SQL.
For integration, copy `.dev.vars.example` to `.dev.vars` in the repository root.
Keep secrets out of `public/` and configure hosted secrets separately.
