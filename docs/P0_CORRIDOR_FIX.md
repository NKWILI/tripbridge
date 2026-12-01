# P0 Fix — Business Corridor and Trade Direction

**Date:** 2026-12-01  
**Scope:** Canonical trade context + Market / Partners / Trade wiring. Journey Guide and Communication unchanged.

## 1. Exact root cause

Two layers:

### A. Evaluation harness false negatives (primary cause of B/C “failures”)

Playwright onboarding used `getByRole('button', { name: /Indonesia/i })`, which matched the **language chip “Bahasa Indonesia”** instead of the **home-country** control. Cases for Users B and C were therefore saved as **German home → Indonesia target**, so Market/Partners/Trade correctly showed the Indonesia-facing corridor for a mis-created case.

Additionally, distributor objective copy was previously a long sentence (`Find foreign manufacturers…`), which made “Find a manufacturer” matching fragile.

### B. Application hardening gaps (addressed)

- Trade direction helpers defaulted to Germany/Indonesia when fields were missing.
- Market / Partners / Trade each reconstructed corridor logic separately.
- Home-country buttons lacked distinct accessible names (easy to confuse with language).

When onboarding sets home country + objective + target correctly, engine logic already produced the right corridor (confirmed before code changes). This fix centralises that logic and removes silent defaults.

## 2. Files changed

| File | Change |
|------|--------|
| `case-engine.js` | `resolveCaseTradeContext()`; wired into MI / Trade / partnerFit; clearer objective labels |
| `workspace.js` | Market/Partners/Trade use canonical context; corridor incomplete banners; home-country `aria-label` |
| `i18n.js` | EN strings for corridor-incomplete messaging |
| `smoke-test.mjs` | Assertions for `resolveCaseTradeContext` + incomplete cases |
| `docs/p0-corridor-regression.mjs` | 4 scenarios × 2 presentations UI regression |
| `docs/p0-corridor-regression.json` | Raw results |

## 3. Before / after (four scenarios)

| Scenario | Before (eval / fragile path) | After |
|----------|------------------------------|--------|
| **A** Berlin BrakeTech · DE manufacturer · find distributor · Jakarta | DE→ID market, ID distributors, Export DE / Import ID | Unchanged correct behaviour |
| **B** Bandung Filters · ID manufacturer · find distributor · Hamburg | Mis-created as DE→ID in eval; with correct role: Germany market, DE distributors, Export ID / Import DE | Germany market; German distributors; Export **Indonesia** → Import **Germany** |
| **C** Nusantara Auto Parts · ID importer · find manufacturer · Stuttgart | Mis-created DE home in eval; with correct role: sourcing Germany, DE manufacturers, Export DE / Import ID | Sourcing from Germany; German manufacturers; Export **Germany** → Import **Indonesia** |
| **D** Berlin Parts Wholesale · DE wholesaler · find supplier · Jakarta | Engine already OK in smoke tests | Sourcing Indonesia; ID suppliers; Export **Indonesia** → Import **Germany** |

## 4. Eight browser executions

`node docs/p0-corridor-regression.mjs` → **8/8 passed** (Compact + Guided for A–D).

Checks per run: case origin/target/objective, export/import, market title country, partner filter country/type, partner card countries, trade lead goods flow, refresh persistence, no page errors.

Screenshots: `docs/ai-usability-screenshots/p0-*-{market,partners,trade}.png`

## 5. Smoke-test results

`node smoke-test.mjs` → **all acceptance checks passed**, including new canonical-context assertions.

## 6. Remaining issues (out of P0 scope)

- Journey Guide “Recommended next” conflicts (P1 from usability eval)
- Communication empty after shortlist (P1)
- Manufacturer chip toggle trap in setup (P1)
- Left-rail Communication visibility (P2)
- Persona header may still show “DE German automotive SME” for ID cases (P2)
