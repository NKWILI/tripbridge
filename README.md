# TripBridge

Interactive concept prototype for **Germany ↔ Indonesia** B2B partnership preparation, focused on the **automotive components** sector.

**Demo only** — not a real marketplace, booking service, messaging network, or legal/trade advisory tool. All company profiles are fictional.

## Primary journey

Onboarding → Market intelligence → Trade preparation → Partner discovery → **Partnership Readiness Scan** → **Gap analysis & action plan** → Communication (chat / video / Meeting Pack) → Business trip (map + travel docs + factory prep) → Follow-up.

Everything is keyed to an active **Partnership Case** and persisted in `localStorage` (`tripbridge-poc-v2`).

**Demo scenarios:** A) Berlin BrakeTech GmbH → PT Jakarta Auto Distribution (brake parts). B) PT Bandung Precision Components → Rhine Automotive Buyer GmbH (stamped brackets).

## Local

```bash
npx serve .
```

Or open `index.html` in a browser (Leaflet map needs network for OSM tiles / CDN).

## Scripts

| File | Role |
|------|------|
| `index.html` | UI shell, CSS, company directory, core navigation |
| `i18n.js` | EN / DE / ID strings |
| `case-engine.js` | Partnership Case model, market pack, readiness catalog |
| `workspace.js` | Multi-case persistence, Market MI, CEPA, partners |
| `comms.js` | Simulated chat, video proposals, Meeting Pack, readiness UI, follow-up |
| `trip-maps.js` | Leaflet map, directions, trip agenda |

## Functional vs simulated

**Functional in-browser:** enriched onboarding, multi-case isolation, market pack, product-aware trade notes, partner filters, **step-by-step Partnership Readiness Scan** (Yes/No/Not sure/N/A), role-adaptive catalogs (ID distributor / ID supplier / DE buyer), **gap analysis table**, **editable action plan** synced from gaps, **Request Document** draft→send chat flow, **Prepare Qualification Meeting Pack** from readiness, dual-zone video times, trip agenda + travel-doc guidance, follow-up, EN/DE/ID shell, `localStorage` persistence.

**Simulated / external:** chat replies (not delivered to real companies), “Simulate partner supply” document references, video calls (external Meet/Zoom link only), map pins (labelled fictional demo coordinates), Get Directions (opens Google Maps), hotel/transport prompts (not bookings).

**Never claimed:** legal verification from checkboxes or “reviewed” status, live CEPA preferential tariffs, real company identities, completed travel bookings.

## Smoke test

```bash
node smoke-test.mjs
```

## Deploy

Static site (e.g. Vercel).
