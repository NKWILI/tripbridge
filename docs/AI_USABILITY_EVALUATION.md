# TripBridge — AI-Assisted Usability Evaluation

**Date:** 2026-12-01  
**App under test:** TripBridge static POC at `http://127.0.0.1:4173`  
**Scope:** Expert inspection + automated task walkthroughs. **Not** a human usability study.  
**Constraint:** Application code was **not** modified during testing.

---

## 1. Testing methodology

1. Confirmed the local preview server on port `4173`.
2. Drove the UI with **Playwright Chromium (headless)** using visible controls only (clicks, form fill, select options). No `localStorage` manipulation was used to *complete* business tasks (storage was cleared between scenarios for isolation only).
3. Simulated three first-time user goals (A/B/C), each in **Compact** (`de_compact`) and **Guided** (`id_guided`), with presentation order:

| User | First run | Second run |
|------|-----------|------------|
| A German manufacturer | Compact | Guided |
| B Indonesian manufacturer | Guided | Compact |
| C Indonesian importer | Compact | Guided |

4. Fresh browser context + cleared storage per scenario.
5. Captured screenshots under `docs/ai-usability-screenshots/`.
6. Recorded objective path/outcome metrics in `docs/ai-usability-raw.json`.
7. Responsive pass at 1440×900, 768×1024, 390×844 for both presentations.
8. **Re-scoring rule:** A task counts as *Completed independently* only when the **expected business information** for that persona was findable. Reaching a wrong-corridor screen is not scored as success.

Harness scripts (evaluation only): `docs/ai-usability-run2.mjs`.

---

## 2. Browser / environment

| Item | Value |
|------|--------|
| OS | Windows 10 (build 26300) |
| Browser | Playwright Chromium **159.0.8154.6** (HeadlessChrome) |
| Base URL | `http://127.0.0.1:4173` |
| Desktop viewport (scenarios) | 1440 × 900 |
| Responsive viewports | 1440×900, 768×1024, 390×844 |
| Language during runs | EN |
| Timing label | **Automated-agent execution time** only (not human completion time) |

No axe/Lighthouse automation was available in this harness; accessibility notes below are **manual / agent inspection**.

---

## 3. Six scenario executions

### A1 — German manufacturer · Compact

- **Case:** Berlin BrakeTech GmbH · Brake pads · Find distributor · Jakarta.
- **Market:** Germany → Indonesia **US$3.17 million (2025)**; Market size “Not inferred from trade”; CIF / scope note present.
- **Partner:** Research-listed Indonesian distributors (e.g. PT Astra Otoparts); shortlist succeeded.
- **Trade:** Export Germany → Import Indonesia; HS candidates; verification unresolved; needs-verification items present.
- **Agent time:** ~6.5 s (harness).
- **Screenshots:** `A1-compact-01-case.png` … `04-trade.png`.

### A2 — Same goals · Guided

- Same factual market/partner/trade outcomes as A1.
- Added Guided UI: interpretation banner + “RECOMMENDED NEXT ACTION: Continue with Trade Preparation”.
- Trade Guided banners explain classification-first and “Ask your partner for registration evidence”.
- **Agent time:** ~6.8 s.
- **Screenshots:** `A2-guided-01-case.png` … `04-trade.png`.

### B1 — Indonesian manufacturer · Guided

- **Case:** Bandung Filters · Oil filters · Find distributor · Hamburg.
- **Market shown:** “Oil filters in Indonesia” / bilateral Germany—Indonesia figures — **not a German-market brief**.
- **Partners shown:** Indonesian distribution partners (same Jakarta pool) — **not German distributors**.
- **Trade shown:** Export origin **Germany** / Import **Indonesia** — inverted vs ID→DE export intent. CEPA/GSP content is on the Trade step but framed for the wrong corridor.
- Header persona remained “DE German automotive SME” despite Indonesian company.
- **Screenshots:** `B1-guided-*.png`.

### B2 — Same goals · Compact

- Same corridor/partner mismatches as B1; Compact omits Guided banners; denser evidence chips.
- **Screenshots:** `B2-compact-*.png`.

### C1 — Indonesian importer · Compact

- **Case:** Nusantara Auto Parts · Brake pads · Find manufacturer · Stuttgart.
- **Partners shown:** Indonesian **manufacturing** partners (e.g. PT Akebono Brake Astra Indonesia) — **not German manufacturers**.
- **Trade shown:** Export **Indonesia** / Import **Germany** — opposite of sourcing from Germany into Indonesia.
- **Communication:** Reached via Journey Guide (left-rail Communication control **not visible** without scroll). Empty state: “No partner selected…” despite shortlist toast + Partner Discovery COMPLETED.
- **Screenshots:** `C1-compact-01` … `05-comms.png`.

### C2 — Same goals · Guided

- Same partner/corridor failures as C1; Guided banners present on Market/Trade.
- Communication empty-state same as Compact.
- **Screenshots:** `C2-guided-*.png`.

---

## 4. Task-completion table

Statuses: **I** = Completed independently · **A** = Completed with assistance · **F** = Failed (expected business info not found).

| # | User | Mode | Task | Status | Path (summary) | Clicks (agent) | Wrong nav | Expected info found? |
|---|------|------|------|--------|----------------|----------------|-----------|----------------------|
| 1 | A | Compact | Create Partnership Case | I | Setup User→Company→biz→Objective | ~10 | 0 | Yes |
| 2 | A | Compact | DE→ID braking trade figures | I | Market Intelligence (post-setup) | 0 | 0 | Yes — US$3.17m (2025) |
| 3 | A | Compact | Source / year / scope | I | Market stats + limitation note | 0 | 0 | Yes |
| 4 | A | Compact | Shortlist ID distributor | I | Partner Discovery → Shortlist | 2 | 0 | Yes — research-listed |
| 5 | A | Compact | Import reqs needing verification | I | Trade Preparation | 1 | 0 | Yes — needs verification pills |
| 6 | A | Guided | Create Partnership Case | I | Same | ~10 | 0 | Yes |
| 7 | A | Guided | Trade figures | I | Market + Guided banners | 0 | 0 | Yes |
| 8 | A | Guided | Source / year / scope | I | Market | 0 | 0 | Yes |
| 9 | A | Guided | Shortlist ID distributor | I | Partners | 2 | 0 | Yes |
| 10 | A | Guided | Import reqs verification | I | Trade | 1 | 0 | Yes |
| 11 | B | Guided | Create Partnership Case | I | Setup | ~10 | 0 | Yes |
| 12 | B | Guided | Research **German** market | F | Market Intelligence | 0 | 0 | No — Indonesia-framed |
| 13 | B | Guided | Find **German** distributor | F | Partner Discovery | 2 | 0 | No — Indonesian list |
| 14 | B | Guided | Relevant **EU** import reqs | F | Trade (wrong corridor) | 1 | 0 | No — DE→ID framing |
| 15 | B | Guided | Understand CEPA/GSP | I | Trade Preparation (same page) | 0 | 0 | Yes (present on Trade) |
| 16 | B | Compact | Create Partnership Case | I | Setup | ~10 | 0 | Yes |
| 17 | B | Compact | Research German market | F | Market | 0 | 0 | No |
| 18 | B | Compact | Find German distributor | F | Partners | 2 | 0 | No |
| 19 | B | Compact | EU import requirements | F | Trade | 1 | 0 | No |
| 20 | B | Compact | CEPA/GSP situation | I | Trade | 0 | 0 | Yes |
| 21 | C | Compact | Create Partnership Case | I | Setup | ~10 | 0 | Yes |
| 22 | C | Compact | Find **German** manufacturers | F | Partner Discovery | 2 | 0 | No — Indonesian manufacturers |
| 23 | C | Compact | Product compatibility / evidence | F | Partner cards | 0 | 0 | Partial labels only on wrong set |
| 24 | C | Compact | Prepare business meeting | A | Journey → Communication | 1 | 1* | Screen reached; empty state |
| 25 | C | Compact | Docs/responsibilities import to ID | F | Trade | 1 | 0 | No — ID→DE origin/dest |
| 26 | C | Guided | Create Partnership Case | I | Setup | ~10 | 0 | Yes |
| 27 | C | Guided | Find German manufacturers | F | Partners | 2 | 0 | No |
| 28 | C | Guided | Compatibility / evidence | F | Partners | 0 | 0 | No |
| 29 | C | Guided | Prepare business meeting | A | Journey → Communication | 1 | 1* | Empty state after shortlist |
| 30 | C | Guided | Docs for import into Indonesia | F | Trade | 1 | 0 | No |

\*Wrong-nav count: left-rail Communication not visible; recovered via Journey Guide.

**Totals:** 30 attempted · **16** independent · **2** with assistance · **12** failed.

---

## 5. Compact vs Guided comparison

Evidence-based only (no claims about national preference).

| Criterion | Compact (`de_compact`) | Guided (`id_guided`) |
|-----------|------------------------|----------------------|
| Ability to find important facts | High when corridor is correct (User A): trade value, year, “Not inferred from trade” visible without banners. | Same facts + interpretation banner; does **not** prevent wrong-corridor failures for B/C. |
| Ease of finding sources | Source chips (“Research reported”) and statistics limitation visible. | Same sources; Guided text explicitly says TripBridge does not invent market size. |
| Navigation mistakes | Same journey CTA conflicts. Manufacturer chip toggle risk during setup. | Same structural issues; banners sometimes **conflict** with Journey “Recommended next”. |
| Visibility of next actions | Journey sidebar + bottom “Go to …” only. | Extra in-page “RECOMMENDED NEXT ACTION” (e.g. Trade Preparation / ask for registration evidence). |
| Explanation of technical terms | Dense chips; `details` sections often **collapsed** (0 open / ~11 on Trade in Compact runs). | Plain-language banners before dense blocks; better first-screen guidance for HS / verification. |
| Unnecessary information | Fewer banners — less chrome. | Extra banners useful for A; still show ID-market copy when user needs DE market (B). |

**Advantage Compact:** Faster scan of evidence chips once the user knows what to look for; less vertical chrome.  
**Advantage Guided:** Clearer “what to do next” and “how to read” copy on Market/Trade when the corridor matches the case.  
**Shared critical gap:** Neither presentation fixes wrong partner geography or inverted export/import for reverse/objective-mismatched cases.

---

## 6. Confirmed UX problems (priority ranked)

### P0 — Partner Discovery returns wrong country for reverse / sourcing objectives

- **Evidence:** `B2-compact-03-partners.png`, `C1-compact-03-partners.png`; raw partner snippets (Astra / Akebono Indonesia while target cities were Hamburg / Stuttgart).
- **Repro:** Create case as ID manufacturer seeking DE distributor (or ID importer seeking DE manufacturer) → open Partner Discovery.
- **Affected:** Compact + Guided · Partner Discovery.
- **Impact:** Users B and C cannot complete core partner-finding tasks.
- **Recommendation:** Drive partner country from objective + home/target corridor (home market vs target market), not a single default Indonesia list.

### P0 — Trade Preparation export/import origin inverted for those same cases

- **Evidence:** B trade “EXPORT ORIGIN Germany / IMPORT DESTINATION Indonesia” for Bandung Filters; C trade “EXPORT ORIGIN Indonesia / IMPORT DESTINATION Germany” while user imports into Indonesia from Germany (`B1-guided-04-trade.png`, C trade snippets).
- **Repro:** Same cases → Trade Preparation.
- **Affected:** Both presentations · Trade.
- **Impact:** Responsibilities, documents, and CEPA framing can be read for the wrong direction.
- **Recommendation:** Set origin/destination from exporter/importer roles and objective (find manufacturer vs find distributor).

### P0 — Market Intelligence stays on Indonesia framing when the user needs the German market

- **Evidence:** `B1-guided-02-market.png` — “Oil filters in Indonesia”, “Bandung Filters → Indonesia”.
- **Repro:** User B case → Market Intelligence.
- **Impact:** Task “Research the German market” fails.
- **Recommendation:** Title and bilateral series should follow target market (Germany for ID→DE distributor search).

### P1 — Journey Guide “Recommended next” conflicts with current page and Guided banners

- **Evidence:** While VIEWING Market Intelligence, bottom CTA still “Go to Market Intelligence”; after Partners/Trade, Market remains RECOMMENDED NEXT because strategy not chosen; Guided banner says “Continue with Trade Preparation” (`A2-guided-02-market.png`, `A1-compact-04-trade.png`).
- **Impact:** First-time users get contradictory next steps.
- **Recommendation:** Hide/disable “Go to X” when already on X; align Guided next-action with Journey; clarify that “strategy choice” blocks completion.

### P1 — Communication empty after successful shortlist

- **Evidence:** `C1-compact-05-comms.png` — toast “Partner added to shortlist”, Partner Discovery COMPLETED, main pane “No partner selected”.
- **Impact:** Meeting preparation blocked without clear “select shortlisted partner” control on the empty state.
- **Recommendation:** Auto-select latest shortlist entry or list shortlisted partners to open a thread.

### P1 — Setup Manufacturer chip starts selected; re-click deselects and traps Continue

- **Evidence:** Playwright diagnosis during harness development: Manufacturer selected by default; clicking deselects; `#onboardNext` stays disabled with no explanatory error.
- **Impact:** First-time setup can stall with no message.
- **Recommendation:** Don’t toggle off the only selected type without feedback; show why Continue is disabled.

### P2 — Left-rail Communication control not visible at 1440×900 without scroll

- **Evidence:** Playwright `visible=false` on `.nav[data-page="meetings"]`; recovery via Journey Guide (`comms-nav-visibility` in raw JSON).
- **Impact:** Users relying on left icons miss Communication; Journey path still works.
- **Recommendation:** Ensure active journey steps / primary destinations remain in view or duplicate in Journey actions.

### P2 — Persona control shows “DE German automotive SME” for Indonesian cases

- **Evidence:** Header on B/C screenshots.
- **Impact:** Undermines trust that the case is ID-sided.
- **Recommendation:** Sync persona label with case role/home country.

### P3 — Presentation selector truncation / long labels on narrow widths

- **Evidence:** Responsive screenshots; select width ~260–276px with long option text.
- **Impact:** Cosmetic / mild readability.
- **Recommendation:** Shorter option labels or two-line select styling.

---

## 7. Screenshots

All files: `docs/ai-usability-screenshots/`

| Set | Files |
|-----|--------|
| A Compact | `A1-compact-01-case.png` … `04-trade.png` |
| A Guided | `A2-guided-01-case.png` … `04-trade.png` |
| B Guided | `B1-guided-01-case.png` … `04-trade.png` |
| B Compact | `B2-compact-01-case.png` … `04-trade.png` |
| C Compact | `C1-compact-01-case.png` … `05-comms.png` (+ `01-after-case.png`) |
| C Guided | `C2-guided-01-case.png` … `05-comms.png` |
| Responsive | `responsive-{de_compact\|id_guided}-{desktop\|tablet\|mobile}.png` |

Representative findings:

![A1 Compact Market — trade value and year](ai-usability-screenshots/A1-compact-02-market.png)

![A2 Guided Market — interpretation + next action](ai-usability-screenshots/A2-guided-02-market.png)

![B1 Guided Market — Indonesia framing for ID exporter](ai-usability-screenshots/B1-guided-02-market.png)

![C1 Compact Partners — Indonesian manufacturers for DE sourcing goal](ai-usability-screenshots/C1-compact-03-partners.png)

![C1 Communication empty after shortlist](ai-usability-screenshots/C1-compact-05-comms.png)

---

## 8. Recommended changes (priority order)

1. **Fix corridor logic** for Market, Partners, and Trade from case role + objective + home/target (P0).
2. **Align Journey recommended next** with actual completion gates and current page; resolve Guided vs Journey contradictions (P1).
3. **Wire Communication to shortlist** (select partner / empty-state list) (P1).
4. **Fix Manufacturer chip / disabled Continue messaging** in onboarding (P1).
5. **Keep Communication (and other deep nav items) reachable** without hunting off-screen left-rail icons (P2).
6. **Sync persona label** with case (P2).
7. **Optional Compact polish:** expand first verification `details` or surface “9 need verification” summary above the fold (P2/P3).

---

## 9. Comprehension checklist (observed)

| Topic | Observation |
|-------|-------------|
| Trade value vs market size | Clear on User A (“Not inferred from trade”, bilateral ≠ market size). |
| Reporting year | Visible (e.g. 2025). |
| Source / verification | “Research reported”, statistics limitation, partner “RESEARCH-LISTED” / unverified capabilities. |
| Fictional vs research partners | Research-listed labeling present on cards tested. |
| Abbreviations (HS/BTKI/CN, CEPA, GSP) | Present on Trade; Guided explains more upfront; Compact relies on collapsed details. |
| Responsible party | Present in Trade workspace text when corridor is correct. |
| Journey viewing / recommended / completed | Distinct labels exist; **logic conflicts** reduce trust. |

---

## 10. Mobile / accessibility inspection

| Check | Result |
|-------|--------|
| Horizontal overflow | Not detected (`overflow: false`) at tested sizes. |
| Mobile journey bar | Present (`.journey-mobile-bar`). |
| Presentation selector | Usable; long labels may truncate (P3). |
| Keyboard / focus | Tab moves focus; `outline: solid 3px` observed on journey controls (agent check). |
| Touch targets | Primary buttons appear large enough on mobile screenshot; not measured in CSS px. |
| Skip-setup empty state | Mobile Guided after Skip shows “product selection needed” + CTA — coherent empty state. |
| Automated a11y checker | **Not run** (tool not in harness). |

Screenshots: `responsive-*.png`.

---

## 11. Limitations of AI-based testing

- This is **not** validated German or Indonesian user behavior.
- Headless Chromium ≠ real mobile Safari/Chrome touch timing.
- Agent completion speed ≠ human task time.
- Harness avoided the Manufacturer toggle pitfall after discovery; first-time humans may still hit it.
- CEPA/GSP “understanding” scored on presence of UI text, not verified comprehension.
- No formal WCAG audit.
- Partner “suitability” judged from visible labels, not domain expertise.

---

## 12. Raw data

- Metrics: `docs/ai-usability-raw.json`
- Runner: `docs/ai-usability-run2.mjs`
