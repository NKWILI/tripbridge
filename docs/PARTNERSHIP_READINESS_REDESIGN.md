# Partnership Readiness Redesign

TripBridge Step 5 only. No new module, journey step, backend, or production deploy.

## 1. Root causes of misleading counters and gaps

| Problem | Cause |
| --- | --- |
| Unanswered shown as missing evidence | UI / gap APIs treated `unknown` / empty answers like confirmed gaps (“Evidence missing”). |
| Counter mismatch (e.g. 18 vs 17 unanswered) | Overview and Gap Analysis used different filters; later-stage (`post_appointment`) items were counted in progress but omitted from findings. |
| Gap Analysis repeated the full assessment | Separate large tables for gaps, outstanding issues, and questions to clarify all listed the same rows. |
| Action Plan flood | `syncActionPlan` / suggestions created `Assess:` tasks for every unanswered question. |
| Responsibility skew | Suggested actions defaulted ownership to the user’s company for everything. |
| Progress read as “reliability” | Completion % was visually prominent without clarifying it is assessment completion only. |

**Fix:** one shared `assessmentProgress()` / `buildGapAnalysis()` model; unanswered ≠ gap; actions only from gaps, verification needs, or manual tasks; overview / findings / actions share the same normalized responses.

## 2. Files changed

| File | Role |
| --- | --- |
| `case-engine.js` | Semantics layer, shared counters, screening IDs, gap/action rules, responsibility fields, legacy action archive |
| `comms.js` | Four-area readiness UI, stages, findings, ≤5 next actions, document-request bridge |
| `i18n.js` | EN / DE / ID strings for redesigned readiness |
| `index.html` | Compact accordion / overview / stage / findings CSS and focus styles |
| `smoke-test.mjs` | Assertions aligned to shared counters and semantics |
| `docs/readiness-semantics-unit.mjs` | Node unit checks for semantics |
| `docs/readiness-redesign-regression.mjs` | Playwright scenarios A–G (Compact + Guided) |
| `docs/readiness-redesign-regression.json` | Last browser suite results |
| `docs/PARTNERSHIP_READINESS_REDESIGN.md` | This report |

Downstream modules (`followup.js`, Communication, Journey Guide) consume the same `TBCase` APIs; journey completion still keys off an assessment answer, not legal verification.

## 3. Before / after screenshots

**Before (behaviour, no archived UI capture in-repo):** long page; unanswered labelled like missing evidence; Gap Analysis + Outstanding Issues + Questions to Clarify duplicated content; Action Plan filled with `Assess:` tasks; progress % easy to misread as partner score.

**After (acceptance captures):**

- Empty assessment (Compact): `docs/ai-usability-screenshots/pr-redesign-A-empty-de_compact.png`
- Empty assessment (Guided): `docs/ai-usability-screenshots/pr-redesign-A-empty-id_guided.png`
- After gap + verification (Compact): `docs/ai-usability-screenshots/pr-redesign-final-de_compact.png`
- After gap + verification (Guided): `docs/ai-usability-screenshots/pr-redesign-final-id_guided.png`

Observed empty-state counters (shared model): **0/18** assessed, **0** gaps, **0** verification, **18** not assessed; no auto gap tasks.

## 4. New assessment semantics

Normalization via `assessmentResponseFromItem` / `applyAssessmentResponse` (legacy `answer` + `status` preserved):

| UI state | Meaning | Stored mapping (typical) |
| --- | --- | --- |
| **Not assessed** | No answer recorded — not a gap | empty answer / `unknown` |
| **Confirmed — self-reported** | Positive claim; not TripBridge certification | `yes` / `supplied` or `reviewed` |
| **Gap identified** | Explicit missing capability / evidence | `no` → `missing` |
| **Needs verification** | Claim or partial info needing confirmation | `not_sure` / `under_review` / `requested` |
| **Not applicable** | Out of scope for this context | `not_applicable` |

Rules: unanswered ≠ gap; N/A is assessed but excluded from applicable capability conclusions; completing a task does not auto-verify the assessment; evidence notes preserved.

Primary counters exclude `post_appointment` later-stage items so overview and findings match.

## 5. Initial Screening vs Detailed Due Diligence

Two **in-module** stages (not a new journey step), via `SCREENING_ITEM_IDS` / `assessmentStageForItem`:

- **Stage 1 — Initial Partner Screening:** product fit, role/coverage, public identity, basic operational suitability. Can finish without answering all diligence items.
- **Stage 2 — Detailed Due Diligence:** registration docs, certificates, import/export, warehouse/production, commercial terms, payment, warranty/after-sales.

Screening does not imply research-listed registration/certificates are verified. Stage 2 is not a hard gate for Communication.

## 6. Findings generation rules

Single **Assessment Findings** block:

1. **Gaps identified** — `response === 'missing'`
2. **Needs verification** — `response === 'needs_verification'`
3. **Not assessed** — concise count + optional expandable list (not a full duplicate questionnaire)

If nothing assessed: *“Complete the partner assessment to identify gaps and verification needs.”*  
Each real finding: question, status, note/reason, recommended next action, optional **Prepare document request**.

## 7. Action Plan generation rules

`buildGapAnalysis` suggestions → `syncActionPlan`:

- Generate only from **identified gaps**, **needs verification**, plus optional qualification-call suggestion when those exist; **manual** actions preserved.
- **Do not** auto-create tasks from unanswered questions.
- Stable keys: `` `${itemId}::${kind}` ``; preserve edited title / owner / status; do not recreate completed tasks; do not delete history when assessment changes — archive / mark inactive instead.
- UI shows ≤5 active tasks with **Show all**.
- Responsibility: `actionOwner` + `evidenceProvider` (`our_company` | `potential_partner` | `joint` | `third_party` | `unassigned`). Evidence requests: our company follows up; partner typically supplies. Completing a task ≠ legal compliance.

Legacy `Assess:` / `kind: 'review'` tasks → `source: 'legacy_unanswered'`, archived, history kept.

## 8. Data migration and compatibility

Preserved: `case.partnerReadiness[partnerId]` items, notes, evidence, action plans, shortlists, selected partners, document requests, meetings, follow-up.

- Normalization layer only — no destructive rewrite of legacy responses.
- `migratePartnerReadiness` still merges catalog shape.
- Unchanged: `TBCase.resolveCaseTradeContext()`, market/trade/CEPA data, partner directory identities.
- Journey readiness completion remains “assessment answer recorded,” not independent legal verification.

## 9. Communication integration

**Prepare document request** (`requestPartnerDoc`):

1. Active Partnership Case  
2. Shortlists / selects the partner  
3. Ties to assessment item  
4. Creates or reuses editable draft (no send)  
5. Opens Communication → documents tab  

Does not auto-verify evidence, mark assessment complete, send a real message, or duplicate open requests for the same item.

## 10. Browser and regression results

| Suite | Result |
| --- | --- |
| `node smoke-test.mjs` | Pass |
| `node docs/readiness-semantics-unit.mjs` | Pass |
| `node docs/readiness-redesign-regression.mjs` (A–G × de_compact + id_guided) | Pass (`failed: 0`, `passed: 2`) |
| `node docs/p0-corridor-regression.mjs` | Pass (8/8) |
| `node docs/p1-regression.mjs` | Pass |
| `node docs/final-ux-polish-regression.mjs` | Pass (13/13, 0 console errors) |

Base URL for browser suites: `http://127.0.0.1:4173`.

## 11. Remaining limitations

- Current scope: no live partner messaging or independent legal verification.
- Self-reported “Confirmed” can still be over-trusted if users ignore the disclaimer.
- Responsibility defaults are role-based, not named employees.
- Later-stage (`post_appointment`) items remain in the catalog but are excluded from primary progress/gap counters.
- Compact vs Guided change presentation density only; same data and actions.
- Historical `Assess:` tasks stay in storage as archived legacy rows until users clear them.

**Success criterion:** users can tell what is known vs unknown, see real gaps and verification needs, and take a small set of useful next actions without duplicated questionnaires or unanswered-as-gap noise.
