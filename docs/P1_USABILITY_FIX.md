# P1 Usability Fixes

**Date:** 2026-12-01  
**Depends on:** P0 corridor fix (`resolveCaseTradeContext`)

## 1. Root causes (reproduced before modification)

| Issue | Reproduced? | Root cause |
|-------|-------------|------------|
| Communication after shortlist | **Yes** | Shortlist wrote `shortlistedPartners` only; Communication required `selectedPartners[0]`. Empty state offered only “Find Partners”. |
| Journey “Go to Market Intelligence” while viewing Market | **Yes** | `nextCta` treated `viewingId === currentStepId` as navigate-to-self. Guided banners used hard-coded “Continue with Trade Preparation”. |
| Manufacturer chip disables Continue | **Yes** | Default Manufacturer selected; toggle-off emptied `businessTypes`; Continue disabled with no clear field-level validation (label text only). |

## 2. Files changed

- `comms.js` — shortlist → Communication selection / auto-select single
- `journey-guide.js` — `in-module` CTA; `getJourneyRecommendation` / `TBJourney`
- `workspace.js` — Guided banners consume shared recommendation; onboarding biz validation
- `i18n.js` — EN copy for new strings
- `index.html` — minimal CSS for shortlist picker + field error
- `smoke-test.mjs` — unchanged suite still green; P0/P1 runners added
- `docs/p1-regression.mjs` / `docs/p1-regression.json`
- `docs/ai-usability-run2.mjs` — corrected home-country selectors; writes `ai-usability-raw-v2.json`

## 3. Communication before / after

**Before:** Shortlist toast → Communication → “No partner selected”.  
**After:**  
- 1 shortlisted partner → auto-selected as communication context  
- Multiple → picker with **Prepare communication**  
- None → “Shortlist a potential partner…” + Partner Discovery CTA  
- Existing `selectedPartners` / conversations preserved  

## 4. Journey Guide before / after

**Before:** Viewing Market + incomplete strategy → footer “Go to Market Intelligence”; Guided banner could say Trade Preparation.  
**After:** Same situation → mode `in-module`, CTA “Choose a market-entry or sourcing strategy”, focuses strategy controls. Guided banners use `getJourneyRecommendation()`. Visiting later modules with earlier incomplete steps still uses non-blocking `blocked` reminder.

## 5. Onboarding before / after

**Before:** Deselecting Manufacturer left Continue disabled without an obvious reason.  
**After:** `aria-pressed` on biz chips; inline `ob_biz_required`; toast on clearing last type; Continue `title` / `aria-description` explain the block.

## 6. Regression results

| Suite | Result |
|-------|--------|
| `node smoke-test.mjs` | All passed |
| `node docs/p0-corridor-regression.mjs` | **8/8** |
| `node docs/p1-regression.mjs` | **9/9** (onboarding + 4×2) |
| Usability harness V2 (corrected selectors) | **6/6** scenarios, all tasks Completed independently |

## 7. Remaining issues (not fixed in this pass)

| Priority | Issue |
|----------|--------|
| P2 | Left-rail Communication control often below the fold at 1440×900 |
| P2 | Header persona may still show “DE German automotive SME” for Indonesian cases |
| P3 | Long presentation-selector labels truncate on narrow widths |
| P3 | Compact Trade detail sections start collapsed |
