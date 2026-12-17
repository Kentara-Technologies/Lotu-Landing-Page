# AGENTS.md — Lotu Landing Page

## Mission
Build the official prelaunch website and waitlist for **Lotu**, a Kentara Technologies product, at the planned domain **lotu.ng**. This is a coming-soon marketing website, **not** a live booking application. The existing Git repository has already been created; inspect it before changing files. Do not run `git init`, replace the Git remote, or create another repo.

## Mandatory project specifications
Read these four files before implementation or changes:
1. `docs/product-brief.md` — audience, two distinct booking experiences, pages, copy, and waitlist requirements.
2. `docs/visual-ux-brief.md` — color, type, imagery, layouts, interactions, and mobile experience.
3. `docs/technical-design.md` — approved stack, hosting, security, and testing expectations.
4. `docs/waitlist-contract.md` — exact data schema, API, duplicate rules, and admin authorization.

Explicit owner decisions from the task take precedence over a conflicting brief; explain any resulting change. Do not invent release dates, service coverage, commission rates, verified features, or Figma screenshots. Report missing assets clearly instead of presenting placeholders as final designs.

## Product truths
- **Request a Repair:** a customer describes a repair; an eligible available repairman claims the request. Initial repair trades: electrical work, plumbing, carpentry.
- **Book a Service:** a customer finds a local business service provider and chooses an appointment from its available schedule. Different journey from repair requests.
- Waitlist roles: **Consumer**, **Business Service Provider**, **Repairman**. No role preselected. A consumer could later use either booking journey. Businesses requesting a repair use individual consumer accounts in MVP; no separate business-customer account.
- Target interest: **Abuja**; Gwarinpa-first pilot details belong in operations, not blanket availability claims.
- Main messaging: **Coming Soon**. Include a dedicated mission section, and attribute Kentara in the footer.

## Non-negotiable design
- Calm, welcoming, credible, polished, *mobile-first*. Headline text left and two app mockups right on desktop; adapt gracefully on mobile.
- Muted jade `#68BDA2`, apricot `#F2C5A4`, off-white `#F7F8F7`, charcoal `#303B36`, white `#FFFFFF`; dark jade `#246958` where contrast is needed. Sora for headings, Nunito Sans for body/UI.
- Preserve the existing centered, floating translucent white header from the founder-provided screenshot, but replace the text-only brand with the authentic lowercase Lotu icon-plus-wordmark when supplied. Both booking paths stay side by side on desktop and stacked on mobile. Keep one understated, attractive **Coming Soon** pill in the existing hero (it is approved); avoid extra decorative hero pills or badges. No hiding core experiences behind tabs.
- Use **no CSS gradients** anywhere in the marketing UI; retain predominantly off-white, raised white cards, selective solid jade/apricot cards, low-key accent illustrations and modest box shadows. Soft reveal transitions only; respect reduced motion, accessible labels, contrast, keyboard interaction, and visible form errors.
- Do not synthesize a Bluetooth logo; use the official Lotu symbol plus lowercase wordmark. Keep the existing hero two-phone arrangement until approved Figma exports are available. Prefer real, licensed photographs featuring a Black electrician performing electrical repairs and a Black barber/stylist with a Black client in a hair-service scene. Use approved Lotu branding and real Figma exports only when available. Approved high-fidelity app screens are now accessible in the Figma file; use the exact nodes listed in `docs/visual-ux-brief.md` rather than older wireframes. If an export fails, preserve working temporary visuals and report the issue; do not put "AI", "Concept previews", or "Preview only" labels in the public interface. Keep the clearly visible **Coming Soon** badge.

## Tech and scope
- Static frontend: **HTML, CSS variables, vanilla JavaScript**. No application framework or unnecessary dependencies.
- **Cloudflare Workers with Static Assets** for hosting and the API; **Supabase PostgreSQL** for waitlist. Initial hosting/database services should use free tiers; domain registration is a separate cost.
- Site pages: `/`, `/waitlist/`, `/success/`, `/privacy/`, `/admin/`. No live repair or business booking features.
- Public registration via server-side `POST /api/waitlist`, never a direct browser database insert. Client and server validation; Nigerian phone normalization; duplicate uniqueness per role; privacy acknowledgement. No confirmation emails in V1.
- Personalized success *only after confirmed persistence*; WhatsApp, copy-link, native sharing. No personal data in URLs.
- Admin is read-only with server-verified Supabase Auth **and admin allowlist**; include role counts, daily trends, filters, and CSV export. Dashboard daily summary is required; automated email digest is optional/deferred.
- Never expose server secrets, registration data, or admin endpoints to anonymous visitors. Use RLS, restricted SQL grants, no PII in logs or analytics, and a simple bot-control mechanism (honeypot + server-validated Turnstile in production).

## Implementation process
The owner will submit **four sequential prompts**: (1) scaffold, (2) frontend, (3) backend, (4) QA. **Stop after each phase** and report exactly what changed, what tests ran, any missing credentials/assets, and the next phase. Do not assume consent to proceed.

Use subagents **only if supported and helpful** for bounded independent reviews (UI/accessibility, security, tests). Keep one integration owner; avoid parallel edits of the same files. If unavailable, do the checks yourself.

Do not rewrite an existing codebase needlessly. Favor simple named modules, meaningful semantic HTML, shared CSS design tokens, small vanilla JS scripts, and limited dependencies. Keep migrations versioned, secrets in ignored local env files and hosted secrets stores. Never create fake production signups. Any unconfigured integration must fail safely and visibly.

## Definition of done
Run available checks, verify phone and form validation, test all three roles and same-role duplicates, verify guest access is rejected by admin APIs, test mobile layouts and keyboard use, and confirm no exposed credentials. Report actual results; never call an untested feature complete.


## Current owner-approved frontend revision
- Keep the existing “Home repairs and local services, made simple.” hero headline and the current Codex hero/navbar layout; retain and refine the existing **Coming Soon** hero pill (small, solid jade-tinted background, clear label, no gradient), and remove only the “Concept previews” caption. The coming-soon status must be clear immediately.
- Put “Better connections. More opportunities.” in Our Mission, **not** in the hero. The hero retains “Home repairs and local services, made simple.” and its Coming Soon pill.
- Build a stronger, more vivid Meet Lotu / How It Works / Features presentation using solid accent cards and benefit-led, brief copy. Do not add live booking pages or invented feature guarantees.
- Use a recognizable waitlist-page introduction, then a full-width Consumer card above side-by-side Business Service Provider and Repairman cards on desktop. No role preselected.
- Change final CTA to “Lotu is coming to Nigeria. We’re starting in Abuja.”
- Footer: `info@kentara.com` (must confirm validity before public launch), parent-company site `https://kentaratech.com`, privacy, Kentara attribution; no phone.
- **Figma access verified on 17 December 2026.** Prefer the high-fidelity source frames `31:1353`, `42:235`, `42:2`, and `42:718` from file `tga7KACUKo7yQ9VuReVjDt`. Export these through a connected Figma tool if available; do not silently substitute older grayscale wireframes or make claims of an export without a saved file.
- **Do not modify backend, waitlist API, database or deployment in a frontend-only revision.**
