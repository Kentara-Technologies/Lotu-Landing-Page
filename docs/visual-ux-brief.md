# Lotu Landing Page — Visual & UX Brief

**Version:** 1.3  
**Date:** 17 December 2026  
**Status:** Approved visual refinement — corrected Coming Soon badge and Figma asset mapping

> Warm, calm and straightforward. A human-centered product experience with professional clarity.


## 01. Design personality

Blend a polished product website with human-centered photography and thoughtful spacing. The visitor should immediately understand both booking journeys, feel welcomed and be able to join the waitlist without friction. Keep it balanced: noticeably warm and personable, but still professional. Avoid the blank, monochromatic, template-like appearance of the first pass without introducing decorative excess or loud outlines.


## 02. Approved brand palette

| SWATCH | TOKEN | HEX | ROLE |
| --- | --- | --- | --- |
| 🟩 | Muted jade | #68BDA2 | Primary brand accent, actions, selected headings. |
| 🟧 | Soft apricot | #F2C5A4 | Warm highlights, accent panels and illustration details. |
| ⬜ | Off-white | #F7F8F7 | Primary page background and spacious sections. |
| ⬛ | Charcoal | #303B36 | Main text, headings and dark contrast sections. |
| ⬜ | White | #FFFFFF | Cards, input surfaces, contrast and breathing room. |
| 🟩 | Functional dark jade | #246958 | High-contrast filled buttons and keyboard focus. |

The HEX codes are authoritative. Use jade and apricot with comparable visual presence but different functions: jade for actions, structural emphasis and selected headings; apricot for warm highlights, illustration accents and occasional tinted sections. Off-white and white remain the predominant surfaces. Prefer deeper jade for white-text buttons when contrast requires it.


## 03. Type system

| ELEMENT | TYPEFACE | SIZE GUIDANCE |
| --- | --- | --- |
| Display / hero | Sora Semibold | Desktop 48–60 px; mobile 32–38 px. |
| Section headings | Sora Semibold | Desktop 28–36 px; mobile 24–28 px. |
| Body / navigation | Nunito Sans | Body 16–18 px; UI 14–16 px. |
| Caption / labels | Nunito Sans | 12–14 px; increase where clarity requires. |


## 04. Graphic language

Use the official approved **lowercase “lotu” lockup containing both its icon and wordmark**, not a text-only replacement or a generic Bluetooth symbol. The existing hero screenshot uses a text-only “Lotu”; replace that when the exact asset is available. Preserve subtle curved connector lines or small graphic details as static accents. **Remove all jade/apricot gradients**, including hero and waitlist backgrounds. Use solid off-white as the default page background, white raised surfaces, and a balanced mix of soft jade and apricot feature cards. Add gentle, realistic box shadows rather than thick borders or heavy glow.


## 05. Header and hero

Header: **preserve the existing Codex-designed centered, floating, white/translucent rounded navigation** visible in the supplied screenshot: logo left, centered Home / How It Works / Our Mission, dark jade Join Waitlist CTA right. Keep its spacing, soft shadow and mobile treatment; update the logo to the official lowercase icon + wordmark. Do not replace it with a different nav concept.

Hero: **retain the current screenshot’s layout and primary headline** “Home repairs and local services, made simple.” Headline and CTA remain left, two realistic tilted phone mockups right. Remove the gradient and the “Concept previews” caption. **Keep the existing Coming Soon pill** above the headline and improve its finish: restrained solid pale-jade surface, clearly legible dark-jade text, small status dot, balanced padding and subtle elevation. Do not add any other decorative hero pills. The status must remain instantly visible. Keep the useful “View larger” interaction if it works, but without a concept/AI caption. Preserve the tasteful curves around the phones and add no distracting motion. On mobile keep the reading order and both previews.


## 06. Section-by-section art direction

| SECTION | VISUAL APPROACH |
| --- | --- |
| Problem | Two relatable scenarios using **real, properly licensed photography featuring Black people**: a **Black electrician** performing household electrical work, and a **Black barber/stylist with a Black client** during a hair appointment. Prefer authentic Nigerian-feeling settings without misrepresenting location or the people. Use purposeful scenario copy. |
| Meet Lotu | Retain the existing section and its two-product framing; make it more vivid through a warm intro, meaningful details, a contrasting card/photo composition and carefully placed brand accents. |
| How it works | Two **side-by-side**, clearly different pastel panels on desktop (jade for repairs, apricot for business services) with short steps, recognizable icons and subtle shadows. Stack them on mobile. No tabs, hidden panels or “Explore” links to nonexistent booking routes. |
| Features | Stronger, benefit-led copy with raised white cards mixed with soft tinted cards, restrained iconography, intentional rhythm and enough detail to make each advantage specific. Avoid a monotonous slate-gray/off-white grid. |
| Commission | Small neutral provider-information area only after public terms are approved; otherwise omit. |
| Our mission | Dedicated statement anchored by **“Better connections. More opportunities.”**; genuine human photography or a carefully composed solid-color accent panel (no gradient), with concise meaningful copy. |
| Made for you | Three distinct audience cards for consumers, business service providers and repairmen; mix soft jade, apricot and raised white cards without clashing or oversized decoration. |
| Final CTA | Spacious solid-color or off-white composition, heading “Lotu is coming to Nigeria. We’re starting in Abuja.”, prominent Join Waitlist action. No nationwide launch implication. |
| Footer | Official lowercase lotu icon + wordmark, `info@kentara.com` (confirm mailbox before publication), parent site `https://kentaratech.com`, privacy and “A product by Kentara Technologies.” Omit phone number. |


## 07. Photographs and app previews

Use rights-cleared, real photographs featuring a **Black electrician at work** and **Black people during a hair/barber appointment**; no AI-generated human photos. Check the stock asset's actual license and permitted use before inclusion.

**Figma access was successfully verified on 17 December 2026.** The connected Figma account can read the actual source file. Export the **high-fidelity** frames listed below (not the older grayscale wireframes), preferably as PNG without device frames; position them inside the existing phone mockups.

| APP PREVIEW | FIGMA FRAME | NODE ID | SUGGESTED OUTPUT PATH |
| --- | --- | --- | --- |
| Consumer Home | `C01_Consumer-home_hifi 1` | `31:1353` | `public/assets/images/app/consumer-home.png` |
| Repairs Hub | `C07_Repairs-hub_Repair-tab_hifi 1` | `42:235` | `public/assets/images/app/repairs-hub.png` |
| Business Storefront | `C04_Storefront_hifi 1` | `42:2` | `public/assets/images/app/business-storefront.png` |
| Select Date & Time | `C26_Select-date-and-time_hifi 1` | `42:718` | `public/assets/images/app/select-date-time.png` |

Figma design: `https://www.figma.com/design/tga7KACUKo7yQ9VuReVjDt/Lotu-Priority-Wireframes?node-id=0-1`. The live source is the authoritative reference; resolve file access or export through the connected Figma tools rather than substituting a guessed design. If Codex's environment cannot use Figma tools, report that blocker and preserve the existing functioning phone visuals until the source assets are exported. Avoid public-facing “AI”, “concept”, or “preview only” captions. Do not imply the app is already launched.


## 08. Motion

Gentle fade-in/up reveals, subtle hover feedback and restrained background shape movement only. Target 150–350 ms for transitions. Do not use scroll hijacking, large parallax scenes or animations that delay form completion. Honor prefers-reduced-motion.


## 09. First waitlist screen

Open with a **clearly identifiable waitlist-specific introductory banner/title**, distinct from the homepage (without a gradient). Present **one full-width Consumer card on the first row**, with **Business Service Provider and Repairman in two columns underneath** on desktop. On mobile, stack all cards in that order. Each card needs a warm, specific role description. No form appears initially and no card is preselected. On selection, reveal the corresponding form below with an obvious Change role control.

**Consumer** — I want to request a repairman or schedule services from local businesses.

**Business Provider** — I offer services and want nearby customers to discover and book my business.

**Repairman** — I work in a skilled repair trade and want relevant repair requests.


## 10. Form behavior

- Single-column form on mobile; generous spacing and touch targets of at least 44 px.
- Show field labels, required markers and clear inline validation errors; do not rely on placeholder text alone.
- Label phone “WhatsApp-preferred number” and make privacy acknowledgement visible before submission.
- Use one prominent submit action with loading, validation, duplicate and technical-error states.

## 11. Personalized success experience

After acceptance, show a dedicated success screen with a simple illustration or brand curve, “Thank you, [first name]!”, a concise welcome and sharing options. Place Share on WhatsApp prominently; follow with Copy Link and native Share when supported. Keep the text short and avoid fake queue positions or promises of pilot admission.


## 12. Responsive and accessibility guidelines

- Design for approximately 360 px phones through desktop widths; no horizontal scrolling.
- Keep both booking panels visible on mobile by stacking them; do not replace them with tabs or a hidden carousel.
- Maintain readable contrast on pale accents; use charcoal for text and dark functional jade for filled CTA buttons.
- Support keyboard access, visible focus, logical heading order, meaningful alt text and reduced-motion settings.

## 13. Required design outputs

Deliver Home (desktop/mobile), Waitlist role choice, each of the three selected forms, validation/duplicate/loading states, success screen, mobile navigation, brand component specifications and two approved mobile app mockup assets. Product-screen sourcing: Lotu Priority Wireframes in Figma.


## 14. Content boundaries

No live-booking implications, unapproved service categories or commission rates. The visuals must distinguish “Request a Repair” from “Book a Service” and align with the Product Brief V1.3.

## Design references

- Lotu Priority Wireframes: https://www.figma.com/design/tga7KACUKo7yQ9VuReVjDt/Lotu-Priority-Wireframes?node-id=0-1
- Use the official lowercase logo + icon and authentic app UI screenshots when accessible. If assets cannot be accessed, report the missing files to the founder outside the public UI. No on-page “AI-generated”, “Concept previews” or “Preview only” notices. Keep the clear Coming Soon product status.


## 15. Implementation guardrails for refinement

- This is a **visual and editorial refinement of existing code**, not a redesign from scratch. Reuse the working nav, hero proportions, phone mockup arrangement, page routing and form behavior.
- Remove CSS gradients from every public section and avoid recreating them as blurred glows or giant overlapping radial shapes.
- Bring personality through selected solid tinted cards, layered white surfaces, light shadows, small icon/curve accents, strong photographs and more confident typography. **Keep only the existing Coming Soon hero pill; do not add unrelated pills.**
- Ensure the waitlist route is immediately recognizable by its own page title/intro and its 1-over-2 role-card arrangement.
- On-page wording should be authentic, optimistic and concise; avoid filler and repetitive generic claims.
- Do not replace the official logo with the Bluetooth logo or a guessed symbol. Use the real Lotu asset only.
- Validate mobile visual hierarchy and compare before/after screenshots to prevent regressions.
