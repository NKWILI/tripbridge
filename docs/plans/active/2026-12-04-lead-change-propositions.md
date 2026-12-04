# Plan: technical lead's change propositions (4 Dec 2026)

**Status:** draft — awaiting plan approval. Temporary: delete when the last PR merges.

Design approved in conversation on 4 Dec 2026 (items 1–9, documentation, revenue model;
item 10 parked). Weights: items 1–2 high risk, 4–5 standard, 3 and 6–9 small, docs standard.

## Architecture decisions

- **Case products are the single source.** One helper returns every case product with
  its localised label, category and research group; every screen reads it. Pads and discs
  share the brake-friction research group and appear as one series.
- **Research is shown per group, never summed.** Different HS groups added together mean nothing.
- **HS classification is stored per product** (`tradePreparation.byProduct[productId]`).
  Old cases migrate their single `hsCode` / `classificationStatus` onto their first product.
  Recorded in ADR 0001.
- **View override** is explicit state (`state.presentationOverride`) that
  `syncPresentationFromHomeCountry` respects; cleared only by switching back or by
  setup with a different home country.
- **Superseded meetings** are flagged, not unlinked — meetings without `caseId`
  match every case.

## Gate commands (every task)

```
node --check <each changed .js>          # exit 0
node smoke-test.mjs; echo "exit $?"      # exit 0, read the code
node tests/browser-gate.mjs              # exit 0 (added in task E2)
```

---

## PR E — workflow rules (small)

### Task E1: commit `CLAUDE.md` and `.claude/rules/*`
**Acceptance:** files on branch `chore/workflow-rules`; PR open.
**Verification:** `git diff --stat` shows only those three files.
**Files:** `CLAUDE.md`, `.claude/rules/engineering-workflow.md`, `.claude/rules/documentation.md`. **Size:** XS

### Task E2: committed browser gate
**Description:** turn the scratch Playwright checks into `tests/browser-gate.mjs` so gate 4 is reproducible: loads the local server, runs setup for DE→ID and ID→DE, visits all nine pages at 360 / 768 / 1440 px in EN, DE, ID; exits non-zero on any `pageerror`, horizontal overflow or raw i18n key.
**Acceptance:**
- [ ] exits 0 on current `main`
- [ ] exits 1 when a deliberate `throw` is added to `culture.js` (checked, then reverted)
**Files:** `tests/browser-gate.mjs`, `CLAUDE.md` (gate 4 command). **Size:** S

**Checkpoint E:** PR opened; human merges.

---

## PR C — small fixes (items 3, 6, 8, 9)

### Task C1: view override + top-bar toggle (item 3)
**Acceptance:**
- [ ] top-bar `Tampilan [ID|DE]` toggle switches the view; it survives navigation and reload
- [ ] culture-page button switches and its "current view" label updates
- [ ] setup with a different home country clears the override
**Verification:** new smoke assertion on override precedence (presentation logic is loadable in `vm`); browser gate.
**Files:** `presentation.js`, `workspace.js` (`syncCasePersona`), `index.html` (toggle + CSS), `culture.js`, `i18n.js`. **Size:** M

### Task C2: accordions stay open (item 6)
**Acceptance:**
- [ ] two checklist sections can be open together; clicking an open header closes it
- [ ] "Nearby stay and dining" stays open after "Add to day" and keeps its tab
**Verification:** browser check on Business Trip Planning with a confirmed in-person meeting.
**Files:** `trip-maps.js`. **Size:** S

### Task C3: applicability line + time-zone labels (items 8, 9)
**Acceptance:**
- [ ] one visible line under Trade Preparation section 2 heading, EN/DE/ID
- [ ] time-zone options read "Germany (CET / CEST)" / "Western Indonesia (WIB, UTC+7)" per language; stored values unchanged
**Files:** `workspace.js`, `comms.js`, `i18n.js`. **Size:** S

**Checkpoint C:** gates exit 0; PR opened; human merges.

---

## PR B — case direction and trip location (items 4, 5)

### Task B1: detach partner on direction change / new case (item 4)
**Acceptance:**
- [ ] editing setup to the other direction clears `selectedPartners`, `partnerReadiness`, `conversations`, `tripPlan`, `factoryVisits`; dashboard shows "Partner: —"
- [ ] that case's meetings get `supersededDirection: true`, are excluded from case filters and Business Trip Planning, and appear under "Previous direction" in the meeting history
- [ ] a new case never inherits a partner
**Verification:** smoke assertions for both paths (engine helper `detachCasePartner(c)`); browser run DE→ID → ID→DE.
**Files:** `case-engine.js`, `workspace.js`, `comms.js`, `smoke-test.mjs`, `i18n.js`. **Size:** M

### Task B2: typed meeting location as single source (item 5)
**Acceptance:**
- [ ] banner, schedule entry, visit summary and factory-visit address show the typed location
- [ ] without one, the partner city shows as "Partner based in …"
- [ ] destination is derived on every render, not stored once
**Verification:** browser run with a confirmed in-person meeting typed "Jakarta" for a partner in Ennepetal.
**Files:** `trip-maps.js`, `comms.js`, `i18n.js`. **Size:** S

**Checkpoint B:** gates exit 0; PR opened; human merges.

---

## PR D — documentation (standard)

### Task D1: `docs/README.md` index
**Acceptance:** every Markdown file under `docs/` and the root is listed with status (current / historical); older reports marked historical, not moved (moving is a separate approval).
**Size:** S

### Task D2: revenue model — Task 2a and 4a
**Acceptance:** lead's model (€149/month for the entering company, free for the side found) replaces the €49 tiers; rejected options with reasons; Task 4a financial targets recalculated from €149; open values still marked **[A]**.
**Files:** `docs/case-study/TASK_2A_…`, `TASK_4A_…`. **Size:** S

### Task D3: Task 3a, 8, 9 to the lead's specification
**Acceptance:** 3a lists the eight steps with the data each needs and the real service each would call (Access2Markets/TARIC, INSW, company register, mail/calendar) and what it replaces; 8 adds "simulated vs real" and the view-override mechanism; 9 kit unchanged except the fixed task wording. HS claims cite the US HTS check of 4 Dec and flag WCO wording as unverified.
**Size:** S

**Checkpoint D:** links resolve; PR opened; human merges.

---

## PR A — multi-product cases (items 1, 2, 7) — high risk

### Task A1: ADR 0001 + case-products helper
**Acceptance:** ADR written (context, decision, alternatives, consequences, status: proposed); `caseProductGroups(c)` in `case-engine.js` returns groups with product ids, localisable labels and research group; smoke assertions for a pads + discs + oil filters + shocks case (3 groups).
**Files:** `docs/adr/0001-per-product-classification.md`, `case-engine.js`, `smoke-test.mjs`. **Size:** S

### Task A2: Market Intelligence per product
**Acceptance:**
- [ ] product strip shows every group with latest value and change, never a sum
- [ ] detail tabs follow the selected group and say which one
- [ ] single-product cases look as today
**Files:** `case-engine.js` (`getMarketIntelligence(c, productId?)`), `workspace.js`, `index.html` (CSS), `i18n.js`. **Size:** M

### Task A3: Trade Preparation per product (+ migration)
**Acceptance:**
- [ ] section 1 is one row per product with its own HS candidates, proposed code and status
- [ ] requirements are the union, each tagged with the products it applies to
- [ ] an old case with one `hsCode` loads with that code on its first product (smoke assertion)
- [ ] header, product and category all come from the case-products helper (item 2)
**Files:** `case-engine.js`, `trade-data.js`, `workspace.js`, `smoke-test.mjs`, `i18n.js`. **Size:** L → split if it exceeds one session: A3a model + migration, A3b UI

### Task A4: Partner Discovery across case products
**Acceptance:** filter defaults to "All case products (n)" and lists only case products; fit uses the best-matching case product and names it.
**Files:** `case-engine.js` (`productMatchLevel`), `workspace.js`, `smoke-test.mjs`. **Size:** S

### Task A5: dashboard case card (item 7)
**Acceptance:** all labels translated, products as localised chips, DE→ID badge, translated next action; no English left in ID/DE (browser gate raw-key + manual read).
**Files:** `workspace.js`, `index.html`, `i18n.js`. **Size:** S

**Checkpoint A:** gates exit 0; fresh-context `mattpocock-skills:code-review`; Vercel preview checked in both directions; PR opened; human merges.

---

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Per-product HS model breaks saved cases in users' browsers | High | migration on load + smoke assertion with a legacy case object |
| Smoke test asserts single-product shapes (`productFocus`, `hsCode`) | Med | keep old fields populated from the first product; extend, don't rewrite, assertions |
| HS wording not verified against WCO text | Med | show codes as "research candidates", cite US HTS, flag WCO as unverified |
| Override vs home-country sync loops | Med | one function decides; smoke assertion on precedence |
| Time to 14 Dec | Med | order C → B → D → A; A can ship as A1–A2 first if A3 slips |

## Open questions

None — answered in conversation (Q1–Q13, design questions 1–3).
