# Lotu Landing Page — Visual & UX Brief

**Version:** 1.1  
**Date:** 17 December 2026  
**Status:** Approved working specification

> Warm, calm and straightforward. A human-centered product experience with professional clarity.


## 01. Design personality

Blend a polished product website with human-centered photography and thoughtful spacing. The visitor should immediately understand both booking journeys, feel welcomed and be able to join the waitlist without friction. Avoid decorative excess, loud outlines and overly playful visual language.


## 02. Approved brand palette

| SWATCH | TOKEN | HEX | ROLE |
| --- | --- | --- | --- |
| 🟩 | Muted jade | #68BDA2 | Primary brand accent, actions, selected headings. |
| 🟧 | Soft apricot | #F2C5A4 | Warm highlights, accent panels and illustration details. |
| ⬜ | Off-white | #F7F8F7 | Primary page background and spacious sections. |
| ⬛ | Charcoal | #303B36 | Main text, headings and dark contrast sections. |
| ⬜ | White | #FFFFFF | Cards, input surfaces, contrast and breathing room. |
| 🟩 | Functional dark jade | #246958 | High-contrast filled buttons and keyboard focus. |

Swatches above are approximate emoji previews; the HEX codes are authoritative. Use jade and apricot with comparable visual presence but different functions: jade for actions, structural emphasis and selected headings; apricot for warm highlights, illustration accents and occasional tinted sections. Off-white and white remain the predominant surfaces. Prefer deeper jade for white-text buttons when contrast requires it.


## 03. Type system

| ELEMENT | TYPEFACE | SIZE GUIDANCE |
| --- | --- | --- |
| Display / hero | Sora Semibold | Desktop 48–60 px; mobile 32–38 px. |
| Section headings | Sora Semibold | Desktop 28–36 px; mobile 24–28 px. |
| Body / navigation | Nunito Sans | Body 16–18 px; UI 14–16 px. |
| Caption / labels | Nunito Sans | 12–14 px; increase where clarity requires. |


## 04. Graphic language

Use the approved Lotu Span Link logo and official wordmark unchanged. Faint curved connectors, soft arcs and low-contrast patterns can echo the logo in section backgrounds. Use predominantly solid off-white surfaces with occasional pale jade/apricot blocks and restrained gradients.


## 05. Header and hero

Header: centered floating, rounded, softly translucent navigation with logo left; Home, How It Works and Our Mission links; Join Waitlist CTA right. Use a compact mobile menu and keep the waitlist action obvious.

Hero: desktop two-column layout with statement and CTA left, two realistic phone mockups right—one showing a repair request, one a business-service appointment. Label the product Coming Soon. On mobile, place the message first and resize the two previews without making either unreadable.


## 06. Section-by-section art direction

| SECTION | VISUAL APPROACH |
| --- | --- |
| Problem | Two relatable local scenarios using limited, believable Nigerian service photography and short copy. |
| Meet Lotu | Large, accessible statement, calm whitespace and subtle connecting-arc background motif. |
| How it works | Two side-by-side, equal-weight panels on desktop; two visible stacked panels on mobile. Never hide one behind tabs. |
| Features | Simple icons and concise service benefit cards; low-border treatment. |
| Commission | Small neutral provider-information area only after public terms are approved; otherwise omit. |
| Our mission | Editorial narrative with a warm photograph or pale mixed jade/apricot surface. |
| Made for you | Three straightforward cards for consumer, business provider and repairman. |
| Final CTA | Spacious invitation, warm accent, clear Join Waitlist link. |
| Footer | Brand links, contact, privacy and discrete “A product by Kentara Technologies.” |


## 07. Photographs and app previews

Use selected, rights-cleared images showing genuine Nigerian service settings: a repair professional at work and a customer using an appointment service. Pair photographs with authentic Figma screens. Both hero mockups should come from approved designs; label an unfinished screen as a concept rather than representing it as finalized app UI.


## 08. Motion

Gentle fade-in/up reveals, subtle hover feedback and restrained background shape movement only. Target 150–350 ms for transitions. Do not use scroll hijacking, large parallax scenes or animations that delay form completion. Honor prefers-reduced-motion.


## 09. First waitlist screen

Start with three selectable cards, each showing its role and a short explanation. No form appears initially and no card is preselected. On selection, reveal the corresponding form below with an obvious Change role control.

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

No live-booking implications, unapproved service categories or commission rates. The visuals must distinguish “Request a Repair” from “Book a Service” and align with the Product Brief V1.2.

## Design references

- Lotu Priority Wireframes: https://www.figma.com/design/tga7KACUKo7yQ9VuReVjDt/Lotu-Priority-Wireframes?node-id=0-1
- Use only approved logo and authentic app UI screenshots. If approved assets cannot be accessed, label concept previews clearly and report the missing approved assets before release.
