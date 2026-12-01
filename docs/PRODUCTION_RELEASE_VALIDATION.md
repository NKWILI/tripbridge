# TripBridge — Production Release Validation

**Prepared:** 2026-12-01  
**Target URL:** https://tripbridge.vercel.app/  
**Vercel project:** `nkwilis-projects/tripbridge` (existing — no duplicate created)  
**Release posture:** Freeze — no new features.

---

## 1. Deployment status and production URL

| Item | Status |
|------|--------|
| Public URL | https://tripbridge.vercel.app/ |
| Project | `tripbridge` (`prj_zXO0alEGRPlb6J9gNZ4H04P8ouER`) |
| Latest production deployment inspected | `dpl_F7anKyxAtcrhcF694nsFmsKGucVd` (Ready, ~2026-11-30 11:58 CET) |
| Alias | https://tripbridge.vercel.app · git-main alias present |
| Framework preset | Other (static root `.`) |
| `vercel.json` | Present — `cleanUrls`, security headers |
| **Validated Phase 1–3 / P0 / P1 / UX polish on production?** | **No — pending explicit deploy approval** |

### Production probe (live site, pre-redeploy)

Ran `node docs/prod-smoke-probe.mjs https://tripbridge.vercel.app`:

- Page loads; no console pageerrors recorded in probe.
- **Missing vs validated build:** `presentation.js`, `companies-data.js` (not referenced on live HTML).
- `#presentationSelect` / Compact–Guided control: **absent** on live.
- Live scripts: `i18n.js`, `market-data.js`, `trade-data.js`, `case-engine.js`, `journey-guide.js`, `workspace.js`, `comms.js`, `trip-maps.js`, `followup.js`.

**Conclusion:** Current production is the **30 Nov 2026** baseline, **not** the locally validated university demo build.

---

## 2. Git commit / version tested

| Layer | Identifier | Notes |
|-------|------------|-------|
| Last **committed** `main` / remote HEAD | `102723799ce1cc9930072f366bb7015c33c5f351` | “Open Company Setup first…” (2026-11-30) — matches live deploy vintage |
| **Validated working tree** (local) | Uncommitted changes + untracked files | Includes Phase 3 presentation, research `companies-data.js`, P0/P1/UX polish, docs |
| Critical untracked runtime files | `presentation.js`, `companies-data.js` | Required by local `index.html`; **404 if only old commit is deployed** |

Do **not** treat `10272379…` as the demo-ready version.

Recommended release artifact: deploy the **current working tree** (or a new commit that includes it), then record the resulting Vercel deployment ID here.

---

## 3. Deployment date

| Event | Date |
|-------|------|
| Last production deploy (currently live) | 2026-11-30 |
| Pre-deploy validation of local build | 2026-12-01 |
| Redeploy of validated build | **Not performed — awaiting approval** |

---

## 4. Pre-deployment test results (local)

Base: `http://127.0.0.1:4173` — **working tree**, not production.

| Suite | Result | Date |
|-------|--------|------|
| `node smoke-test.mjs` | **Passed** | 2026-12-01 |
| `node docs/p0-corridor-regression.mjs` | **8/8** | 2026-12-01 |
| `node docs/p1-regression.mjs` | **9/9** | 2026-12-01 |
| `node docs/final-ux-polish-regression.mjs` | **13/13** | 2026-12-01 |
| Prior AI usability V2 | 32/32 tasks (local) | See `docs/AI_USABILITY_EVALUATION_V2.md` |

No assertions were weakened. No release-blocking defects found in these local suites.

### Deployment readiness inspection (local)

| Check | Result |
|-------|--------|
| Entry point | `index.html` at site root |
| Required JS present locally | Yes (incl. `presentation.js`, `companies-data.js`) |
| Relative asset paths | OK (same-origin scripts) |
| CDN deps | Google Fonts + Leaflet (unpkg, SRI) |
| localhost in app runtime | Not used (only in test docs/scripts) |
| Secrets / API keys in app | None found |
| `vercel.json` | Suitable for static hosting |
| `.vercelignore` | Added to exclude `node_modules` from upload |
| Linked Vercel CLI user | `nkwili` — permissions OK for existing project |

---

## 5. Production browser test results

### A. Executed on production (pre-redeploy)

| Check | Result |
|-------|--------|
| Initial HTML load | OK |
| Script inventory vs validated build | **FAIL** — missing presentation + companies-data |
| Compact/Guided control | **Absent** |
| Full A–D scenario matrix on production | **Not run** (build under test is not live) |
| Screenshots | `docs/ai-usability-screenshots/prod-probe-desktop.png` |

### B. Deferred until post-deploy (must re-run)

After the validated build is live, re-run:

```bash
node docs/prod-smoke-probe.mjs https://tripbridge.vercel.app
# then extend with full A–D × Compact/Guided against TB_URL=https://tripbridge.vercel.app
```

Checklist for that pass:
- Onboarding, EN/DE/ID, Compact/Guided independence  
- Eight-step navigation, partners, research figures, Trade explainers  
- Communication simulation notice, trip, follow-up  
- Refresh + localStorage persistence  
- Console / network errors  
- Responsive: 1440×900, 768×1024, 390×844  

---

## 6. Four business scenarios

### Local (validated)

| Scenario | Corridor expectation | Local status |
|----------|----------------------|--------------|
| A Berlin BrakeTech → ID distributor | DE→ID goods; ID distributors | Pass (P0/P1/UX) |
| B Bandung Filters → DE distributor | ID→DE goods; DE distributors; EU import guidance | Pass |
| C Nusantara Auto Parts → DE manufacturer | DE→ID goods; DE manufacturers; shortlist→comms | Pass |
| D DE wholesaler → ID supplier (shocks) | ID→DE goods; ID suppliers | Pass |

Each scenario exercised in **Compact** and **Guided** locally (P0 8/8, UX polish 13/13).

### Production

**Not validated** on the current live deployment (stale build).

---

## 7. Cultural presentation comparison

| Aspect | Compact (`de_compact`) | Guided (`id_guided`) |
|--------|------------------------|----------------------|
| Layout density | Evidence / data first | Explanations & next actions |
| Journey | Concise | Guided banners / richer next actions |
| Trade details | Collapsed + “View explanation” | More expanded by default |
| Independence | Does not rewrite case / corridor / shortlist | Same |
| EN/DE/ID | Orthogonal to presentation | Same |

**Local:** verified by smoke Phase 3 + UX polish.  
**Production:** control not present on live HTML (pre-redeploy).

---

## 8. Desktop and mobile screenshots

| Source | Paths |
|--------|-------|
| Local validated UX | `docs/ai-usability-screenshots/final-ux-desktop-1440.png`, `final-ux-mobile-390.png`, tablet/desk/zoom set |
| Production probe (stale) | `docs/ai-usability-screenshots/prod-probe-desktop.png` |
| Post-deploy production set | *Pending redeploy* |

---

## 9. Remaining issues

1. **Release blocker for demo on public URL:** validated working tree is **not deployed**.
2. Live site lacks Phase 3 presentation module and research `companies-data.js` wiring.
3. Git `main` does not yet contain the validated tree — a Git-only redeploy of HEAD would stay stale.
4. POC limitations remain by design: simulated comms, mixed fictional/research partners, CEPA not in force, no backend.
5. Dense mobile top bar (persona/presentation) — known polish limitation, not a P0.

---

## 10. Release recommendation

**Do not present the current live Vercel build as the Phase 1–3 / P0 / P1 / UX-polished university demo.**

**Recommend:** After explicit approval,

1. Deploy the **current local working tree** to the existing `tripbridge` project (preferred for speed):

```bash
cd c:\Users\ngeuk\Desktop\GIWM\tripbridge
npx vercel --prod --yes
```

2. Optionally commit + push to `main` so GitHub and Vercel stay aligned (requires separate commit approval if desired).

3. Immediately re-run `docs/prod-smoke-probe.mjs` and the four scenarios against https://tripbridge.vercel.app/.

4. Use `docs/UNIVERSITY_DEMO_SCRIPT.md` for the presentation.

**Success criterion status:** Local logic is ready; **public URL is not yet verifiably on the validated build**. Criterion will be met only after approved redeploy + production re-validation.

---

## Appendix — Deploy approval request

Awaiting user confirmation to:

- [ ] Run `npx vercel --prod --yes` against existing project `tripbridge` (no new project, no domain change).
- [ ] Optionally create a git commit and push to `origin/main` (not done unless asked).

No production deployment has been performed in this Phase 4 session.
