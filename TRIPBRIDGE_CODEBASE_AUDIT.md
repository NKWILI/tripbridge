# TripBridge — Complete Codebase Audit

**Audit date:** 27 November 2026  
**Scope:** Read-only inspection of the repository at `c:\Users\ngeuk\Desktop\GIWM\tripbridge`  
**Constraint:** No code was modified, refactored, or implemented as part of this audit.

---

## 1. Executive Summary

TripBridge is a **static, browser-only POC** (no backend, no database, no authentication) for Germany ↔ Indonesia automotive B2B partnership preparation. Navigation is a single-page shell (`index.html`) with client-side page switching via `go()`. Domain logic lives mainly in `case-engine.js`, UI orchestration in `workspace.js` / `comms.js` / `trip-maps.js`, and copy in `i18n.js`.

**What works in-browser (verified in code + `smoke-test.mjs`):** multi-case Partnership Case model with `localStorage` persistence; role-based onboarding; market-entry strategy selection; trade/investment checklists with product-family hints; fictional partner directory + shortlist; adaptive Partnership Readiness Scan (Yes/No/Not sure/N/A); gap analysis + editable action plan; simulated chat document requests; Draft Meeting Pack from readiness; dual-zone video proposals (external link); Leaflet trip map with fictional pins + travel-document guidance; follow-up notes/tasks; EN/DE/ID shell strings.

**What is simulated or non-real:** chat delivery, partner “document supply,” company identities, CEPA preferential tariffs, legal verification from checkmarks, hotel/booking, live routing ETAs.

**Largest architectural gaps vs the intended product vision:** no server/API/auth; Indonesia→Germany market pack falls back to Germany→Indonesia copy; tourism module is UI-only; meetings live primarily in global `state.meetings` (with optional `caseId`) rather than solely on the case object; dual persistence keys (`tripbridge-poc-v1` / `v2`) and overlapping inline vs module renderers increase maintenance risk.

**Automated checks run:** `node smoke-test.mjs` — **all readiness acceptance checks passed** (exit 0). No `package.json`, so no lint/type-check/build scripts exist.

---

## 2. Technology Stack

| Layer | Technology | Evidence |
|-------|------------|----------|
| Runtime | Browser JavaScript (ES modules only for smoke test) | Static `.js` / `.html`; `smoke-test.mjs` uses `vm` |
| UI | Single HTML document + inline CSS | `index.html` |
| Domain | IIFE attaching `window.TBCase` | `case-engine.js` L1–L823 |
| Workspace / MI / CEPA / partners | IIFE patching globals | `workspace.js` |
| Comms / readiness UI / follow-up | IIFE | `comms.js` |
| Maps | Leaflet 1.9.4 via unpkg CDN + OSM tiles | `index.html` Leaflet link; `trip-maps.js` |
| Fonts | Google Fonts — Plus Jakarta Sans | `index.html` `<link>` |
| i18n | In-memory dictionary `en` / `de` / `id` | `i18n.js` |
| Persistence | `localStorage` | `workspace.js` `STORAGE = 'tripbridge-poc-v2'` |
| Hosting | Static (Vercel config present) | `vercel.json` |
| Backend / DB / Auth | **None** | No server code, no login routes |

**Not present:** React/Vue/Angular, Node API, SQL/NoSQL, OAuth, WebSockets, real messaging, payment, booking APIs.

---

## 3. Project Architecture

```
tripbridge/
├── index.html          # Shell, CSS, company directory, legacy inline app logic, page markup
├── case-engine.js      # Partnership Case model, catalogs, gap/actions/Meeting Pack builders
├── workspace.js        # Multi-case state, MI, trade, partners, onboarding override, meetings helpers
├── comms.js            # Chat, video, Meeting Pack UI, readiness scan/report/actions, follow-up
├── trip-maps.js        # Leaflet map + agenda generation + travel-doc block
├── i18n.js             # EN / DE / ID strings
├── smoke-test.mjs      # Headless readiness acceptance (loads case-engine only)
├── vercel.json         # Static headers / cleanUrls
├── README.md
└── design-system/tripbridge/MASTER.md  # Design tokens notes (not runtime)
```

**Architecture pattern:** Monolithic SPA with progressive script layering:

1. Inline script in `index.html` defines `state`, `companies`, `go()`, basic renderers, onboarding v1.
2. `case-engine.js` exposes `TBCase`.
3. `workspace.js` migrates state to multi-case, overrides persistence/onboarding/partners/market/trade.
4. `comms.js` / `trip-maps.js` attach page-specific `window.*` handlers.

**Confirmed issue:** Two persistence keys and overlapping renderers (`renderPartners` exists in both `index.html` ~L928 and `workspace.js` L632). Later-loaded `workspace.js` wins for partners when wired, but legacy paths remain in `index.html`.

---

## 4. Routes and Pages

There is **no URL router**. “Routes” are DOM sections toggled by `go(pageId)` (`index.html` ~L900).

| Page id | Nav label | Primary scripts |
|---------|-----------|-----------------|
| `dashboard` | Overview | `index.html` `render()` |
| `market` | Market intelligence | `workspace.js` `renderMarket` |
| `trade` | Trade preparation | `workspace.js` + inline trade checks |
| `partners` | Find distributors | `workspace.js` `renderPartners` (overrides) |
| `company` | (profile, via partners) | `index.html` `renderCompanyProfile` |
| `readiness` | Partnership readiness | `comms.js` `renderPartnerReadiness` |
| `meetings` | Communication | `comms.js` `renderComms*` |
| `itinerary` | Business trip | `trip-maps.js` `makeTrip` / `renderTripMap` |
| `followup` | Follow-up | `comms.js` `renderFollowUp` |
| `culture` | Cultural intelligence | Static HTML in `index.html` |
| `tourism` | Local experiences | Static HTML; badges “Future integration” |

Sidebar next-action CTA uses `caseNextAction` / `TB.nextAction` (`workspace.js` L68–L87, `case-engine.js` L482–L508).

---

## 5. Complete Feature Inventory

Status legend:

- **Implemented and functional** — code path exists and behavior verified in code and/or smoke test  
- **Partially implemented** — real logic, important gaps  
- **UI only** — screen without underlying capability  
- **Simulated** — mock/local-only behavior  
- **Not implemented** — not found  
- **Not verified** — code exists; end-to-end browser journey not re-run in this audit session beyond prior smoke test

### A. Onboarding

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Role selection (DE / ID SME) | Implemented and functional | `index.html` L1045–L1076; `workspace.js` overrides complete flow ~L900+ | Step 1 selects `german` / `indonesian`; sets `state.role` | No server registration |
| Business objective / goal | Implemented and functional | `index.html` `obGoals` L1006–L1018; `workspace.js` `mapGoalToObjective` L89–L98 | Step 2 picks goal; mapped into case `objective` / investment vs trade `path` | Goal ids are English phrase strings |
| Sector selection | Partially implemented | `obSectors` only `Automotive` L1020–L1022 | Only automotive selectable | Multi-sector marketplace not present |
| Target city | Implemented and functional | `obCityChoices` L1060–L1064; `syncOnboardingPreferences` L1122+ | Filters partner/trip city options by corridor | Small fixed city lists |
| Company name / home city | Implemented and functional | Step 4 inputs; `completeOnboarding` | Saved into `state.profile` | Optional; no validation beyond length |
| Product description, contact, experience | Implemented and functional | `workspace.js` enriched onboarding ~L914–L1029 | Workspace overrides `completeOnboarding` to persist product/contact/experience onto profile + case | Inline `index.html` `completeOnboarding` is simpler; overridden at runtime if `workspace.js` loads |
| Partnership Case creation on finish | Implemented and functional | `ensureCase` / `createNewCaseFromProfile` in `workspace.js` L133–L180; `TB.createCase` L311 | Completing onboarding creates/updates active case | Skip still creates a case |
| Account / password registration | Not implemented | — | No auth UI or APIs | Demo only |

### B. Market Research

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Market overview pack | Partially implemented | `case-engine.js` `marketPacks` L395–L445; `getMarketPack` L443–L445 | Shows overview, demand bullets, barriers, strategies, assessment, questions | **Only key `Automotive\|Germany\|Indonesia` defined**; ID→DE falls back to DE→ID pack |
| Source attribution / status pills | Implemented and functional | `workspace.js` `renderMarket` L264+ | Displays sourced / hypothesis / unavailable labels + official links | Stats are narrative, not live APIs |
| Product-specific research | Partially implemented | `detectProductFamily` L211; `productTradeHints` L220 | Braking / metal stamp / etc. affect trade notes & gap productHints | Not a separate research database |
| Entry strategy selection | Implemented and functional | `renderMarket` strategy buttons; persisted `c.entryStrategy` | Click selects strategy, drives `nextAction` | Legal feasibility still disclaimer-only |
| Save findings to case | Implemented and functional | `saveKeyFindings` in `workspace.js` | Appends sourced demand bullets into `marketResearch.findings` | User-authored free research editor limited |
| Live market statistics / HS import values | Not implemented (explicitly unavailable) | demand bullet status `unavailable` L402 | POC states data not available | Must use external Access2Markets etc. |

### C. Trade Preparation

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| CEPA legal-status board | Implemented and functional (research framing) | `index.html` trade frame; `workspace.js` CEPA cards | Negotiations concluded / signature / EIF / staging marked not assumed | **Does not compute tariffs** |
| Classification research form | Partially implemented | trade form + `tradeResult` / classification box in `workspace.js` | User enters product/use/HS; stores unverified classification | HS never auto-verified |
| Trade readiness checklist (11 tasks) | Implemented and functional | `defaultTradeTasks` L5–L17; `tradeTaskMeta` L451 | Expandable checklist with status select; critical open gates meetings | User marks ≠ legal verification |
| Investment checklist path | Implemented and functional | `defaultInvestTasks` L19–L28; `isInvestmentPath` | When objective maps to invest, different checklist | Separate from goods-trade CEPA depth |
| Product-family trade hints | Implemented and functional | `productTradeHints` L220–L267 | Brake vs bracket notes differ by corridor | Heuristic regex on description |
| Required documentation list | Partially implemented | hints `shipmentStage`; Meeting Pack `missingDocs` | Guidance lists, not file vault | No real document store |
| Certifications DB | Simulated / partial | readiness catalogs + fictional `certs` on companies | Claims marked demo/unverified | No certificate verification |

### D. Partner Discovery

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Company directory | Simulated | `index.html` `companies` L660–L668 (8 fictional profiles) | Hard-coded Scenario A/B + extras | Not a real directory |
| Search / filter | Partially implemented | `workspace.js` `renderPartners` L632 | Sector (fixed Automotive), role type, city; sorted by `partnerFit` | No free-text search |
| Partner profiles | Implemented and functional (demo data) | `renderCompanyProfile` | Chart, stats, insights, CEPA gaps CTA | `readiness` % on cards is **static demo field**, not computed from scan |
| Shortlisting / save | Implemented and functional | `state.saved`, `toggleSave` | Persists ids in localStorage | Separate from `selectedPartners` case link |
| Link partner to case | Implemented and functional | `selectPartnerForCase` L660 | Sets `selectedPartners=[id]`, initializes `partnerReadiness[id]` | Typically one primary partner |

### E. Partnership Readiness

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Adaptive catalog by country/type | Implemented and functional | `resolvePartnerProfile` L87–L96; smoke-test asserts | ID distributor vs ID supplier vs DE buyer catalogs | Types inferred from partner `type` string |
| Step questionnaire Y/N/NS/NA | Implemented and functional | `comms.js` `setReadyAnswer` L562; `answerToStatus` L43 | Updates answer + status; syncs actions | Not legal verification |
| Gap analysis report | Implemented and functional | `buildGapAnalysis` L~580–704; UI `renderReadyReport` | Missing / supplied / later-stage labels | Rule-based demo only |
| Editable action plan | Implemented and functional | `syncActionPlan` L707; `updateReadyAction` | Gap-derived + manual; statuses todo/in_progress/completed | Local only |
| Request Document → chat draft | Simulated | `requestPartnerDoc` L618; chat send path | Draft in chat; send marks item `requested` | Not delivered externally |
| Prepare Qualification Meeting Pack | Implemented and functional | `buildQualificationMeetingPack` L753; `prepareQualificationMeeting` | Creates Draft pack with missing docs & questions | Status Draft, not auto-Confirmed |
| Simulate partner supply | Simulated | `simulatePartnerSupply` L708 | Marks evidence supplied with demo note | Explicitly simulated |
| Evidence file upload | Not implemented | notes fields only | Text notes / simulated refs | No binary upload storage |
| Invented readiness score | Not implemented (intentionally avoided) | smoke-test asserts no score language | UI uses qualitative labels | Company card still shows static `%` field from directory |

### F. Communication

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Chat UI | Simulated | `renderCommsChat` L93; `sendChatMessage` L136 | Messages stored under `case.conversations[companyId]` | Keyword auto-reply; not delivered |
| Document request flow | Simulated | linked `readyItemId` on send | Updates readiness to requested | Same browser only |
| Document exchange | Simulated | `simulatePartnerSupply` | Status flip + note | No real files |
| Video-call proposals | Simulated | `proposeVideoCall` L247; dual zones L37 | Stores proposal + external Meet/Zoom URL user pastes | No embedded WebRTC |
| Meeting Pack editor | Partially implemented | `renderMeetingPackPanel` L280; `saveMeetingPack` | Edit fields; save Draft/Requested/Confirmed | Content mostly case-derived |
| Meeting request modal | Implemented and functional (local) | `submitMeeting` in `index.html` ~L999 | Pushes to `state.meetings` with status Requested | Warns on open critical trade gaps (gate modal) |
| Meeting statuses | Implemented and functional | Requested / Confirmed / Completed / Cancelled paths | Used by trip filter (Confirmed only) | Global array + optional `caseId` |

### G. Business Trip Planning

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Trip creation / agenda | Partially implemented | `trip-maps.js` `makeTrip` L86 | Day-by-day timeline from Confirmed meetings in city | Requires Confirmed meetings |
| Interactive map | Simulated coordinates | `renderTripMap` L21; Leaflet CDN | Pins for demo hotel/airport + partner addresses | Fictional lat/lng; needs network for tiles |
| Directions | Simulated / external | Opens Google Maps URLs | Not in-app routing | Buffers are sample text |
| Hotels / accommodation | UI only / prompts | tourism page badges; trip evening prompt | “Planning suggestions only — not reservations” | No booking |
| Travel-document guidance | Implemented and functional (guidance) | `travelDocGuidance` L269–L308 | DE→ID and ID→DE specific checklists + official links | Not visa issuance; dated demo notes |
| Factory visit checklist modal | Implemented and functional (local) | `openFactoryPrep` / `saveFactoryChecklist` in `comms.js` | Saved under `case.factoryVisits` | Checklist is local POC |

### H. Follow-up

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| Meeting notes / decisions | Implemented and functional | `renderFollowUp` L735; `updateMeetingFollow` | Textareas on meetings for active case | Filtered by `caseId` when present |
| Tasks + owner + deadline | Implemented and functional | `addFollowTask`, `toggleFollowTask` | Stored on `case.followUpTasks` | No notifications |
| Promote open Qs → tasks | Implemented and functional | `promoteOpenQuestions` L805 | Creates tasks from diligence questions | Manual trigger |
| Milestone field | Implemented and functional | `saveFollowMilestone` | `case.followUpMilestone` | Free text |
| CRM / email sync | Not implemented | — | — | — |

### I. Cross-Cutting

| Feature | Status | Files | Current behavior | Limitations |
|---------|--------|-------|------------------|-------------|
| DE→ID and ID→DE role switch | Partially implemented | role select; origin/target on case; partner country filter | Switches directory side, trip cities, hero copy | Market pack fallback for ID→DE; some UI still “distributor”-centric |
| EN / DE / ID | Partially implemented | `i18n.js` | Shell/nav/onboarding/toasts translated | Many readiness/comms/market strings remain English hard-coded in JS templates |
| Partnership Case consistency | Partially implemented | `cases[]` + `activeCaseId` | Most new flows case-scoped | `state.meetings` / `state.saved` / legacy `state.checks` still global |
| Persistence across refresh | Implemented and functional | `persist` L100; migrate L11 | Survives refresh in same browser | Cleared if storage wiped; not multi-device |
| Validation | Partially implemented | meeting date/objective; onboarding goal/sector required | Toast errors | Limited field-level validation |
| Responsive layout | Implemented and functional | CSS media queries; fixed sidebar shell | Mobile drawer ≤760px | Earlier sticky-gap bug fixed via fixed sidebar |
| Auth / multi-user | Not implemented | — | Anyone with browser can edit local state | Privacy = browser-local only |

---

## 6. Partnership Case Data Model

### 6.1 Creation

- Factory: `TBCase.createCase(seed)` — `case-engine.js` L311–L364.  
- ID: `'case-' + Date.now().toString(36) + random` (`uid` L3).  
- Created via `ensureCase()` / `createNewCaseFromProfile()` / onboarding complete (`workspace.js` L133–L180, ~L975+).

### 6.2 Storage and active pointer

- `window.state.cases: Case[]`  
- `window.state.activeCaseId: string`  
- Persisted JSON in `localStorage['tripbridge-poc-v2']` (`workspace.js` L8, L100–L104).  
- Legacy mirror write to `tripbridge-poc-v1`.  
- Inline `index.html` historically read/wrote `tripbridge-poc-v1` (L778–L782); migration pulls v2 when present (`migrateInto` L11–L66).

### 6.3 Important case fields (`createCase`)

`id`, `companyName`, `companyRole`, `contactEmail`, `contactName`, `objective`, `path` (`trade`|`investment`), `sector`, `componentType`, `productDescription`, `marketExperience`, `originCountry`, `targetCountry`, `targetCity`, `entryStrategy`, `partnerCriteria`, `marketResearch`, `tradePreparation`, `selectedPartners`, `partnerReadiness` (map by company id), `conversations`, `videoCalls`, `meetingPack`, `meetings`, `tripPlan`, `factoryVisits`, `followUpTasks`, `followUpMilestone`, timestamps.

### 6.4 Partner association

- `selectedPartners` holds company numeric ids from `companies` array.  
- `selectPartnerForCase(id)` sets `[id]` and initializes `partnerReadiness[id]` with `defaultPartnerReadiness(country, {partnerType})` (`workspace.js` L660–L670).  
- Readiness answers/documents notes are **per partner id** under the active case — verified by smoke-test isolation and `partnerReadiness` map shape.

### 6.5 Chat, meetings, trips, tasks linkage

| Artifact | Where stored | Linkage |
|----------|--------------|---------|
| Chat | `case.conversations[companyId]` | Partner id key |
| Video calls | `case.videoCalls[]` | Case-scoped |
| Meeting Pack | `case.meetingPack` | Single pack per case (not per partner historically) |
| Calendar meetings | Primarily `state.meetings[]` with optional `caseId` | Filtered in trip/follow-up; **also** `case.meetings` exists on model but UI prefers global array |
| Trip | `case.tripPlan` | Generated agenda metadata |
| Factory checklist | `case.factoryVisits[meetingId]` | |
| Follow-up tasks | `case.followUpTasks[]` | Can reference `meetingId` / source |

### 6.6 Persistence behavior

- Almost every mutating action calls `persist()` → full `state` JSON.  
- Refresh reloads from localStorage; `ensureCaseShape` + `migratePartnerReadiness` repair older shapes.  
- Smoke test confirms API-U requested status, Meeting Pack questions, and action plan survive serialize/migrate (`smoke-test.mjs` L72–L78).

### 6.7 Multiple cases

- `createNewCaseFromProfile` / UI “+ New case” supported (`workspace.js`).  
- Smoke test asserts distinct ids and isolated `marketResearch.findings` (L108–L112).  
- **Risk:** meetings without `caseId`, shared `saved` list, and pitch/checklist `state.checks` can bleed across cases.

### 6.8 Corridor workflow differences (genuine vs cosmetic)

| Area | Genuinely different | Mostly shared / fallback |
|------|---------------------|---------------------------|
| Partner directory side | Yes — filters by opposite country | |
| Readiness catalog | Yes — ID distributor/supplier vs DE buyer | |
| Travel docs | Yes — DE→ID vs ID→DE (`travelDocGuidance`) | |
| Trip cities / start pins | Yes | |
| Product trade hints | Yes — some family notes depend on corridor | |
| Market pack narrative | **No dedicated ID→DE pack** — falls back to DE→ID (`getMarketPack` L443–L445) | |
| Trade checklist tasks | Same 11 trade tasks for goods path | Investment path differs by objective |

---

## 7. Germany → Indonesia User Journey (Scenario A)

**Intended story:** German manufacturer (Berlin BrakeTech) → Indonesian distributor (PT Jakarta Auto Distribution) → readiness → chat → meeting → factory visit.

| Step | Works? | Implementation | What prevents “real-world” completion |
|------|--------|----------------|----------------------------------------|
| 1. Onboard as German SME, goal find distributors, Automotive, product e.g. ceramic brake pads | Yes (in-browser) | Onboarding + `createCase` with `originCountry: Germany` | No real company KYC |
| 2. Market intelligence, select distributor strategy | Yes | `renderMarket`, `entryStrategy='distributor'` | Pack is research baseline; no live demand stats |
| 3. Trade prep / classification | Partial | Checklist + unverified HS | Cannot legally clear goods in-app |
| 4. Find & link PT Jakarta Auto Distribution (id 1) | Yes (demo) | `companies` id 1; `selectPartnerForCase(1)` | Fictional partner |
| 5. Readiness scan (NIB, API-U, …) | Yes | Distributor catalog; smoke-test Scenario A | Checkmarks ≠ legal verification |
| 6. Gap report + action plan for missing API-U | Yes | `buildGapAnalysis`, `syncActionPlan` | — |
| 7. Request document via simulated chat | Simulated | `requestPartnerDoc` → chat | Not sent to a real company |
| 8. Qualification Meeting Pack Draft | Yes | `buildQualificationMeetingPack` | Draft only until user saves status |
| 9. Propose video / request meeting | Simulated / local | video URL external; `state.meetings` | No real calendar integration |
| 10. Confirm meeting → generate trip + map | Partial | Confirmed filter in `makeTrip`; Leaflet pins | Demo coordinates; hotel not booked |
| 11. Travel-doc guidance DE→ID | Yes (guidance) | `travelDocGuidance` | User must use official immigration sites |
| 12. Follow-up notes/tasks | Yes | `renderFollowUp` | Local only |

**Automated evidence:** `smoke-test.mjs` L16–L78 covers catalog, answers, gaps, actions, Meeting Pack, migrate for Scenario A shape.

---

## 8. Indonesia → Germany User Journey (Scenario B)

**Intended story:** Indonesian supplier (PT Bandung Precision Components) → German buyer (Rhine Automotive Buyer GmbH) → trade/docs → meeting → visit.

| Step | Works? | Implementation | Blockers / gaps |
|------|--------|----------------|-----------------|
| 1. Onboard Indonesian role, find German buyers, brackets product | Yes | Role + goal mapping → `find_buyers` | |
| 2. Market intelligence for ID→DE | Partial | UI runs; **pack content falls back to DE→ID automotive pack** | Wrong-corridor narrative risk |
| 3. Trade / product hints for metal stamp → DE | Yes (hints) | `productTradeHints('metal_stamp', …)` buyer-oriented questions | Still no live EU duty calc |
| 4. Discover Rhine Automotive Buyer (id 6) | Yes (demo) | Directory filter country Germany | Fictional |
| 5. Readiness with Handelsregister / VAT / EORI / buyer specs | Yes | `partnerReadinessCatalogDe`; smoke L80–L99 | Simulated evidence |
| 6. Supplier catalog if partner type Manufacturing | Yes | Bandung id 3 uses supplier catalog (ISO/IATF, no forced API-U) — smoke L101–L106 | Scenario B buyer path uses DE catalog |
| 7. Chat / Meeting Pack / video | Simulated / local | Same comms stack | |
| 8. Trip to Stuttgart/Berlin/Munich | Partial | City options swap; Stuttgart demo pins | Tourism hotels future-only |
| 9. Travel docs ID→DE Schengen checklist | Yes (guidance) | `travelDocGuidance` L285–L301 | Embassy/VFS external |

**Automated evidence:** smoke-test Scenario B assertions L80–L99; supplier catalog L101–L106.

---

## 9. External Services and Integrations

| Integration | Usage | Real-time? |
|-------------|-------|------------|
| Google Fonts | Typography | CDN fetch |
| Leaflet + OSM tiles | Trip map | Needs network; pins are local demo coords |
| Google Maps (outbound links) | “Get directions” | External site |
| unpkg.com | Leaflet assets (SRI hashes present) | CDN |
| Official reference hyperlinks | EC trade, Access2Markets, INSW, DJBC, GTAI, immigration, German Embassy | Open in new tab only — **no API ingestion** |
| Google Meet / Zoom | User-supplied URL on video proposal | External |

**No OAuth, SMTP, SMS, file storage bucket, or customs API.**

---

## 10. Mock Features vs Real Features

### Real (in-browser product logic)

- Partnership Case CRUD (local), readiness state machine, gap/actions, Meeting Pack builder, trade/invest checklists, partner fit ranking, i18n dictionary, multi-case switch, localStorage persistence, smoke-tested readiness rules.

### Mock / simulated

- All `companies[]` profiles and activity charts  
- Chat partner replies  
- `simulatePartnerSupply`  
- Video calls (link only)  
- Map coordinates and travel times  
- Hotel/dining/guides (tourism)  
- Any implication of CEPA duty rates or legal verification  

### UI-only / future

- Tourism “Stay / Dining / Guides” cards (`index.html` tourism section, badge “Future integration”)

---

## 11. Technical Issues and Limitations

### Confirmed issues

1. **Market pack missing for Indonesia→Germany** — `getMarketPack` falls back (`case-engine.js` L443–L445).  
2. **Dual storage keys & legacy inline state** — `v1` in `index.html` vs `v2` in `workspace.js`; migration exists but increases confusion.  
3. **Meetings primarily global** — `state.meetings` with optional `caseId`; case model also has `meetings` used by `nextAction` (`case-engine.js` L503–L505) which may disagree with UI if only global meetings are populated.  
4. **i18n incomplete** — large English strings embedded in `workspace.js` / `comms.js` templates.  
5. **Static `readiness` percentage on directory cards** can be misread as computed scan score (smoke test correctly avoids inventing scan scores in gap summary).  
6. **No automated UI/E2E tests** — smoke-test covers `case-engine` only, not DOM/comms/maps.  
7. **No backend security model** — all data readable/writable in DevTools; acceptable for POC, not for production PII.

### Potential risks (not fully proven as user-facing bugs)

- Overlapping `renderPartners` / `makeTrip` definitions between `index.html` and modules — order-dependent.  
- `partnerFit` and filters assume Automotive sector.  
- CDN dependency: offline map/fonts degrade.  
- `overflow` / layout regressions possible on unusual viewports (recent fixed-sidebar change addresses prior sticky gap).

---

## 12. Features Missing from the Intended Workflow

Relative to the product vision in the audit brief:

- Real company registration, identity verification, and authentication  
- Live market statistics / customs duty calculation  
- Real messaging network and document vault with exchange audit trail  
- Native video calling  
- Real hotel booking and verified travel itineraries  
- Server-side Partnership Case sync across users/devices  
- Dedicated Indonesia→Germany market intelligence content  
- Multi-sector expansion beyond Automotive  
- Legal/compliance certification workflow (explicitly out of scope of current disclaimers)

---

## 13. Build and Test Results

| Command | Outcome | Notes |
|---------|---------|-------|
| `node smoke-test.mjs` | **PASS** (exit 0) | 32 OK assertions: Scenario A readiness, Scenario B DE buyer, supplier catalog, case isolation |
| `npm test` / `npm run build` / lint / tsc | **Not available** | No `package.json` |
| Browser E2E in this audit session | **Not re-executed end-to-end** | Prior sessions exercised UI; this audit relies on code inspection + smoke test. Do not treat full click-path as freshly verified today. |

Smoke-test output summary: all readiness acceptance checks passed (ID distributor API-U/NIB/gaps/actions/Meeting Pack/migrate; DE buyer Handelsregister/EORI; manufacturing supplier catalog without API-U; distinct cases).

---

## 14. Recommended Priorities

Ordered for a **university POC**, not enterprise rewrite:

1. **Add `Automotive|Indonesia|Germany` market pack** (or corridor-aware copy) so Scenario B market page is truthful.  
2. **Unify meeting storage** on the active case (always set `caseId`; align `nextAction` with `state.meetings`).  
3. **Reduce dual-renderer / dual-storage debt** (single persist key; remove dead inline paths once safe).  
4. **Extend smoke tests** to cover `workspace` meeting/`caseId` and packKey fallback assertion.  
5. **i18n pass** for readiness/comms English hard-codes if multi-language demo is graded.  
6. Keep disclaimers; do **not** claim CEPA rates or legal verification without real integrations.

---

## 15. Relevant Files and Functions

| Concern | File | Symbols / lines (approx.) |
|---------|------|---------------------------|
| Case factory / shape | `case-engine.js` | `createCase` L311, `ensureCaseShape` L366 |
| Readiness catalogs | `case-engine.js` | L55–L128, `resolvePartnerProfile` L87 |
| Gap / actions / pack | `case-engine.js` | `buildGapAnalysis`, `syncActionPlan` L707, `buildQualificationMeetingPack` L753 |
| Market pack | `case-engine.js` | `marketPacks` L395, `getMarketPack` L443 |
| Travel docs | `case-engine.js` | `travelDocGuidance` L269 |
| Next step heuristic | `case-engine.js` | `nextAction` L482 |
| Persist / multi-case | `workspace.js` | `STORAGE` L8, `persist` L100, `ensureCase` L133, `setActiveCase` L155 |
| Market UI | `workspace.js` | `renderMarket` L264 |
| Partners | `workspace.js` | `renderPartners` L632, `selectPartnerForCase` L660 |
| Onboarding enrich | `workspace.js` | ~L900–L1051 (`completeOnboarding` override) |
| Chat / readiness UI | `comms.js` | `sendChatMessage` L136, `renderPartnerReadiness` L357, `setReadyAnswer` L562, `requestPartnerDoc` L618 |
| Follow-up | `comms.js` | `renderFollowUp` L735 |
| Trip map | `trip-maps.js` | `renderTripMap` L21, `makeTrip` L86 |
| Directory data | `index.html` | `companies` L660–L668 |
| Navigation | `index.html` | `go` ~L900 |
| i18n | `i18n.js` | `en` / `de` / `id` roots |
| Acceptance tests | `smoke-test.mjs` | full file |
| Deploy config | `vercel.json` | static headers |

### Script load order (`index.html` end)

Inline app → Leaflet → `workspace.js` → `comms.js` → `trip-maps.js` (and `case-engine.js` / `i18n.js` loaded earlier in document — confirm in head/body script tags when maintaining).

---

## Appendix A — What was inspected

- All runtime source files listed in §3  
- `README.md`, `vercel.json`, design-system MASTER (non-runtime)  
- `node smoke-test.mjs` execution on 27 Nov 2026  

## Appendix B — What was not fully re-tested in-browser this session

- Full manual click-through of Scenario A and B on production/local UI after the latest layout deploy  
- Visual regression across all breakpoints  
- Behavior with corrupted localStorage payloads beyond migrate helpers  

---

*End of audit. This document describes the application as implemented, not as aspirational marketing copy.*
