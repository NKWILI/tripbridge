# TripBridge — AI-Assisted Usability Evaluation V2

**Date:** 2026-12-01  
**App:** `http://127.0.0.1:4173`  
**Nature:** AI-assisted expert walkthrough with Playwright — **not** a human usability study.

Historical V1 report retained: `docs/AI_USABILITY_EVALUATION.md`  
V1 raw metrics retained: `docs/ai-usability-raw.json`  
This run’s raw metrics: `docs/ai-usability-raw-v2.json`

---

## 1. How V2 differs from V1

| Topic | V1 | V2 |
|-------|----|----|
| Home-country selector | Ambiguous `/Indonesia/i` (matched **Bahasa Indonesia**) | `Home country: Germany` / `Home country: Indonesia` |
| Case corridor assert | Not asserted after onboarding | Origin/target/objective asserted before tasks |
| App state | Pre-P0/P1 | After P0 corridor + P1 Communication / Journey / onboarding fixes |
| Artifacts | Original report kept | New report; V1 not overwritten |

---

## 2. Separation of findings

### A. Original V1 observations (historical)

- Users B/C appeared to see Indonesia-framed market/partners and inverted trade direction.
- Communication showed “No partner selected” after shortlist.
- Journey footer said “Go to Market Intelligence” while already viewing Market.
- Manufacturer chip could disable Continue without clear explanation.

### B. Harness mistakes in V1

- Language chip mistaken for home country → B/C cases saved as German→Indonesia.
- Objective text “Find a manufacturer” did not reliably match longer labels (labels since shortened).
- Those corridor “P0 failures” for B/C were largely **false negatives**, later confirmed by P0 diagnosis.

### C. Confirmed application defects (reproduced)

1. Shortlist did not populate Communication partner context (**P1 — fixed**).
2. Journey CTA navigated to the module already being viewed (**P1 — fixed**).
3. Empty business-type selection left Continue disabled with weak feedback (**P1 — fixed**).
4. Silent corridor defaults / duplicated direction logic (**P0 — fixed earlier**).

### D. Fixed defects (this programme)

- P0: `resolveCaseTradeContext` + Market/Partners/Trade wiring.
- P1: Communication shortlist bridge; shared Journey recommendation; onboarding biz validation.

### E. Remaining limitations

- Left-rail Communication visibility (P2).
- Persona header sync for Indonesian cases (P2).
- Presentation selector truncation (P3).
- Compact Trade details collapsed by default (P3).
- AI agent timing ≠ human task time.

---

## 3. Method (V2)

- Playwright Chromium headless, 1440×900 for scenarios.
- Isolated context + cleared storage per scenario.
- Presentation order unchanged: A Compact→Guided, B Guided→Compact, C Compact→Guided.
- UI-only navigation; storage cleared for isolation only.
- Harness: `docs/ai-usability-run2.mjs` (corrected selectors).

---

## 4. Six scenario results (post-fix)

All tasks scored against **expected business corridor**, not merely “a screen opened”.

| Scenario | Tasks | Result |
|----------|-------|--------|
| A1 Compact | 5 | All Completed independently |
| A2 Guided | 5 | All Completed independently |
| B1 Guided | 5 | All Completed independently |
| B2 Compact | 5 | All Completed independently |
| C1 Compact | 6 | All Completed independently |
| C2 Guided | 6 | All Completed independently |

**Totals:** 32 attempted · **32** independent · **0** assisted · **0** failed.

Observed after fixes:

- Market titles match target country (e.g. Bandung Filters → Germany).
- Partner filters use correct country.
- Trade export/import matches objective (B: ID→DE; C: DE→ID).
- Journey mode on Market: `in-module` (no self “Go to Market Intelligence”).
- Communication after shortlist selects partner context (C meeting prep independent).

---

## 5. Compact vs Guided (post-fix)

Same recommendation engine for both. Guided shows richer banners/explanations; Compact remains denser. Corridor correctness no longer differs by presentation.

---

## 6. Remaining ranked issues

| ID | Priority | Notes |
|----|----------|-------|
| Left-rail Communication below fold | P2 | Journey path works |
| Persona label vs case role | P2 | Cosmetic trust issue |
| Presentation select truncation | P3 | Narrow viewports |
| Collapsed Trade details in Compact | P3 | Information denser, not blocked |

---

## 7. Disclaimer

These results are AI-assisted automated walkthroughs. They are **not** validated German or Indonesian user behaviour.
