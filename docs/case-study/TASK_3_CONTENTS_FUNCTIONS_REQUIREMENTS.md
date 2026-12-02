# Task 3a / 3b — Contents, functions, web services and requirements

Written up from what the prototype does today (December 2026). Section numbers follow the brief.

## 3a — Most important contents and functions

The product follows one **Partnership Case** — one company, one product, one direction (Germany → Indonesia or Indonesia → Germany), one objective — through eight steps.

| # | Function | What the user gets | Main content |
|---|---|---|---|
| 1 | **Company Setup** | A case in three short steps; live preview of the case | Role, home country, business type, products (brake pads / discs, oil / air filters, shock absorbers), objective |
| 2 | **Market Intelligence** | Bilateral trade series for the product's HS group, demand context, competitors, channels, entry strategy | Research-reported import values 2023–2025 per direction, with source and scope note; trade flow is never shown as market size or growth |
| 3 | **Trade Preparation** | HS candidates, import requirements, documents by stage, CEPA status | Indonesian rules (NIB, API-U, SNI, PIB) or EU rules (EORI, CE / UNECE, ATLAS); IEU–CEPA signed but not in force; Indonesia out of EU GSP (Delegated Reg. (EU) 2025/1951) |
| 4 | **Partner Discovery** | Candidates in the target country that match role and product | Companies compiled from public sources, each with evidence flags (identified / product activity / registration / certificates / authorisation) |
| 5 | **Partnership Readiness** | Six screening questions, a second due-diligence tier on demand, gap list and action plan | Readiness catalogue per partner role |
| 6 | **Communication** | Document requests from gaps, meeting proposals with Berlin and Jakarta time, meeting pack | Templates in EN / DE / ID |
| 7 | **Business Trip** | Map, agenda, travel documents — unlocked only by a confirmed in-person meeting | Leaflet map, visa / entry guidance |
| 8 | **Follow-up** | Outcomes per meeting, tasks, negotiation terms, partnership status | — |
| + | **Cultural Intelligence** | Germany vs Indonesia on six dimensions, with the product consequence of each | Hofstede 6-D scores, Hall's context model |

### Web services used

| Service | Used for | Type |
|---|---|---|
| OpenStreetMap tiles via **Leaflet 1.9.4** (unpkg CDN) | Trip map | External, no key |
| **Google Maps** directions links | Route from hotel to partner | Outbound link only |
| **Google Fonts** (Outfit, JetBrains Mono) | Typography | External CSS |
| **Google Meet** / any meeting URL | Video call link in meeting proposals | Outbound link only |
| EU **Access2Markets**, **EUR-Lex**, DG TAXUD, DG Trade | Source links for EU rules and CEPA / GSP status | Outbound links |
| **INSW**, **OSS** (oss.go.id), **Bea Cukai**, **BPS** | Source links for Indonesian rules and statistics | Outbound links |
| **GTAI**, UNECE WP.29 | Market and vehicle-regulation sources | Outbound links |
| Browser **localStorage** | All case data (no server, no account) | Local |
| **Vercel** | Static hosting | Hosting |

In a production version the outbound links become integrations: INSW / Access2Markets tariff lookups by HS code, a company-registry check (Handelsregister / AHU Online) for directory verification, and a calendar API for meetings.

## 3b — Requirements

### Technical

- Runs in any current browser without installation or account; no backend in the prototype.
- Works from 320 px phone width to 1440 px desktop and on short laptop screens (tested at 1280 × 600).
- All state for one case survives a page reload (localStorage); switching cases never mixes data (shortlists are scoped to the case's direction).
- No figure without a source and status (`research_reported`, `verified`, `pending_research`, `unavailable`); trade flows are never relabelled as market size or growth.
- Accessibility: WCAG 2.1 AA as the target — labelled inputs, keyboard focus states, `prefers-reduced-motion` respected, errors announced next to the field.
- Production additions: authentication, server-side storage, GDPR-compliant processing (EU users) and compliance with Indonesia's PDP Law No. 27/2022 (Indonesian users).

### Cultural and linguistic

- Interface in **English, German and Bahasa Indonesia**; every new string is added in all three before release. Country and product names are localised (Deutschland / Jerman, Bremsbeläge / kampas rem).
- Content is English first (Task 8 permits this); legal names and abbreviations stay in the original language (NIB, API-U, EORI).
- **Two presentation views** (see Task 8 and the Cultural Intelligence module), chosen from the home country in Company Setup and switchable at any time:
  - *Indonesian view* — journey fully expanded with next actions; company profiles open with **who to approach** (role and seniority); interpretation before data.
  - *German view* — condensed journey; company profiles open with **sources, verification status and legal basis**; data first.
- Dates, times and currency follow the locale; meeting times always show Berlin and Jakarta side by side, including German summer time.
- Local payment methods and prices per country in the commercial version (see Task 2a).
