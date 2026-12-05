# Plan: journey sidebar redesign (5 Dec 2026)

**Status:** approved 5 Dec 2026; tasks 1–4 implemented on `feat/journey-sidebar`. Temporary: delete when the PR merges.

Design approved in conversation on 5 Dec 2026: rail instead of hiding (Q1), compact
stepper in both views with the Indonesian view showing the current **and** recommended
step (Q2 option A), header shows the active case only (Q3). Weight: standard.

## Decisions

- **Desktop state is the viewer's choice.** `expanded | rail` is stored in
  `localStorage` (`tripbridge-sidebar`), wrapped in try/catch; navigation never changes it.
  Mobile keeps the existing drawer, which still closes on navigation.
- **One step list, two densities.** German view: description on the current step only.
  Indonesian view: description on the current and the recommended step, plus the
  "recommended next action" line. The Cultural Intelligence table text changes with it.
- **The next action is shown once** — in the sticky footer.

## Gate commands (every task)

```
node --check <changed .js>            # exit 0
node smoke-test.mjs; echo "exit $?"   # exit 0
node tests/browser-gate.mjs           # exit 0
```

## Task 1 — keep the sidebar where the user left it (bug)

**Acceptance:**
- [ ] desktop: navigating between pages or journey steps leaves the sidebar expanded or railed as it was
- [ ] desktop: the state survives a reload
- [ ] mobile (≤980 px): navigating still closes the drawer
**Verification:** browser script at 1440 px (navigate 5 pages, reload) and 390 px (drawer closes).
**Files:** `index.html` (`go`, `closeSidebar`, init), `journey-guide.js` (`goJourneyStep`). **Size:** S

## Task 2 — compact stepper + single next action + progress bar

**Acceptance:**
- [ ] one line per step with status icon (✓ / ● / ○ / lock) and a connecting line; no "VIEWING" / monospace status text; no truncated text
- [ ] German view: description on the current step only; Indonesian view: current + recommended step and the next-action line
- [ ] progress bar with "Step n of 8 · x%" under the case; footer shows the next action once with one button
**Verification:** screenshots of both views at 1440 / 768 / 360 px; all 8 steps visible without scrolling at 1440 × 900.
**Files:** `journey-guide.js`, `index.html` (CSS), `i18n.js`, `culture.js` (view table text). **Size:** M

## Task 3 — 64 px rail

**Acceptance:**
- [ ] « collapses to a rail with logo, step circles (tooltips + accessible names) and a progress ring; » expands
- [ ] ☰ hidden on desktop, shown on mobile only
- [ ] rail is keyboard-reachable; focus visible
**Verification:** browser script: toggle, tab through rail, reload keeps rail.
**Files:** `index.html` (markup, CSS, toggle), `journey-guide.js` (rail render). **Size:** M

## Task 4 — header and readability

**Acceptance:**
- [ ] header: logo, TripBridge, active case (company · DE → ID); footer "Automotive demo …" text removed
- [ ] sidebar text ≥ 4.5:1 contrast on its background (checked with computed colours); step descriptions 13–14 px; thin scrollbar
**Files:** `index.html`, `i18n.js`. **Size:** S

## Checkpoint

Gates exit 0 → fresh-context `mattpocock-skills:code-review` → PR (`mattpocock-skills:pr`) → human merges.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Older `docs/*-regression.mjs` scripts click sidebar elements by text | Low | browser gate is the gate; note any selector change in the PR |
| Rail hides labels for screen-reader users | Med | `aria-label` on every rail button, rail is a `nav` list |
| Indonesian-view text change contradicts the Cultural Intelligence page | Med | update `culture.js` table in Task 2 |
