# TripBridge

Interactive workspace for **Germany ↔ Indonesia** B2B partnership preparation, focused on the **automotive components** sector.

## Primary journey

Onboarding → Market intelligence → Trade preparation → Partner discovery → **Partnership Readiness Scan** → **Gap analysis & action plan** → Communication (chat / video / Meeting Pack) → Business trip (map + travel docs + factory prep) → Follow-up.

Everything is keyed to an active **Partnership Case** and persisted in `localStorage`.

**Example scenarios:** A) Berlin BrakeTech GmbH → PT Jakarta Auto Distribution (brake parts). B) PT Bandung Precision Components → Rhine Automotive Buyer GmbH (stamped brackets).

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
| `comms.js` | chat, video proposals, Meeting Pack, readiness UI, follow-up |
| `trip-maps.js` | Leaflet map, directions, trip agenda |
| `culture.js` | Cultural Intelligence: Germany vs Indonesia (Hofstede, Hall) and the per-country design rules |
| `home.js` | Home (Overview): next step, what needs attention, shortlist with readiness status, journey — loads last |

Case-study write-ups (Tasks 2a, 3, 4a, 8, 9) are in [`docs/case-study/`](docs/case-study/).

## Capabilities

Core flows: partnership case setup, market and trade prep, partner discovery, readiness assessment, communications, meeting packs, and trip planning. Data persists in the browser.


## Smoke test

```bash
node smoke-test.mjs
```

## Deploy

Static site (e.g. Vercel).
