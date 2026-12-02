# Task 8 — Development and design guidelines

How the prototype is built, the rules every screen follows, and how the design is customised per country.

## 1. Stack and structure

| Layer | Choice | Why |
|---|---|---|
| UI | One HTML shell (`index.html`) with page sections; plain JavaScript modules loaded in order | Runs anywhere with no build step; examiners can open it as a file |
| Domain logic | `case-engine.js` (Partnership Case, readiness catalogue, partner fit) | One place for rules, tested headlessly by `smoke-test.mjs` |
| Pages | `workspace.js` (setup, market, trade, partners), `comms.js` (readiness, communication), `trip-maps.js`, `followup.js`, `culture.js` | One module per journey area |
| Data | `market-data.js`, `trade-data.js`, `companies-data.js` — every value carries a status and source | Separates research from code |
| Language | `i18n.js` — keys in `en`, `de`, `id` blocks; `t(key, vars)` | One string table per language |
| Country views | `presentation.js` — `de_compact` / `id_guided` profile, sets `data-culture` on `<html>` | Same facts, different order and guidance |
| Storage | Browser `localStorage` | No account needed for a prototype |
| Maps | Leaflet 1.9.4 + OpenStreetMap | Free, no API key |
| Hosting | Vercel (static) | `vercel.json` sets security headers |

**Checks before every commit:** `node smoke-test.mjs` (495 acceptance checks across all modules) must pass.

## 2. Design rules

1. **One accent colour** (teal `#0d7a72`) on slate neutrals; no gradients on text, no emoji in the interface — monogram badges (DE / ID) and line icons instead.
2. **Type:** Outfit for text, JetBrains Mono for numbers, codes and HS headings.
3. **A field with no value is removed, not shown empty.** Six filled items read as competent; six filled and twelve empty read as unfinished.
4. **Every figure shows where it comes from.** Status tag (research-reported / verified / not inferred) next to the value; trade flows are never presented as market size or growth.
5. **One sentence about data provenance, used everywhere:** *"Compiled from public sources, not contacted, nothing independently verified."*
6. **Progressive disclosure:** first tier visible, the rest behind a single link (readiness due diligence, dormant document stages, step descriptions in the German view).
7. **Full interaction states:** empty states say how to fill them; errors appear next to the field and are announced; buttons give tactile feedback; motion uses only `transform` / `opacity` and is switched off under `prefers-reduced-motion`.
8. **Responsive:** single column below 768 px; Company Setup collapses its side panel below 960 px and drops secondary copy on short screens.
9. **No filter without something to filter.** Partner Discovery has one filter (product); country and partner role come from the case.

## 3. Language rules

- Every user-visible string is an i18n key with EN, DE and ID values **before** it is merged.
- Never build a sentence from an English status name inside a translated sentence — quote the localised label or rephrase.
- Country and product names go through `countryLabel()` / `productLabelL()`; never interpolate the raw English value.
- Templates must survive all three grammars: write "a partner in {country}", not "a {country} partner".

## 4. Customisation per country

The view follows the **home country** chosen in Company Setup and can be switched in the top bar or on the Cultural Intelligence page. Both views show the same facts and offer the same actions.

| Area | Indonesian view (`id_guided`) | German view (`de_compact`) | Cultural basis (Task 0) |
|---|---|---|---|
| Journey | All eight steps expanded, recommended next action visible | Condensed; descriptions on demand ("Show all step descriptions") | Uncertainty avoidance and power distance — guidance vs self-direction |
| Company profile | Opens with **who to approach first**: role and seniority level (never a guessed name) | Opens with **sources and legal basis**: what is checked, what is not, the legal instrument | Power distance 78 vs 35; uncertainty avoidance 65 vs 48 |
| Market / trade / readiness | Short interpretation and next step before the data | Tables and sources first; explanations collapsed | High- vs low-context communication (Hall) |
| Pricing (commercial) | IDR price, bank transfer / e-wallet | EUR price, SEPA / card | Purchasing power, payment habits |

The cultural model gives **hypotheses about national tendencies**, not rules about individuals — which is why the view is switchable.

## 5. Open legal question (group decision)

The directory uses real company names and, since 1 December, real logos (trademarks) in a publicly reachable prototype. Options: (a) keep names, drop logos and use monograms; (b) keep both with a takedown contact and a notice; (c) anonymise for the public deployment and show real names only in the presentation. Decide before the final screenshots are taken.

## 6. Correction for the research document

The research document cites Regulation (EU) 2026/1395 for Indonesia's removal from the GSP list. That is the new GSP scheme applying from 1 January 2027. The instrument that removes Indonesia is **Commission Delegated Regulation (EU) 2025/1951**, which is what the app cites. Update the research document to match.
