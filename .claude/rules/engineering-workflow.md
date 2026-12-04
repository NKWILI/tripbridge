# Engineering workflow

How a change gets from a sentence to production. The gates and git rules in
`CLAUDE.md` are not restated here — they still apply, and this file never
relaxes them.

---

## Three weights

Match the process to the risk. Most work is **standard**.

| Weight | What it is | Process |
|---|---|---|
| **Small** | a wrong string or translation, a CSS fix on one screen, a stale doc link | investigate → implement → gates → PR. No spec, no research, no ADR |
| **Standard** | a new screen or module, a change to a journey step, a new filter or rule in `case-engine.js` | the full table below, research only if something is unfamiliar |
| **High risk** | anything shown to users as a legal, customs or tariff fact (CEPA, GSP, HS codes, import licences); real company names, logos or contact data; anything stored about a person in `localStorage`; `vercel.json` and deploy settings; the case-study deliverables in `docs/case-study/` | everything, plus external research against primary sources, independent review in a fresh context, and the Vercel preview checked before merge |

Arguing about the weight costs less than using the wrong one. When unsure,
say which you picked and why.

## The stages

| # | Stage | Use | Writes |
|---|---|---|---|
| 1 | ROUTE | `agent-skills:using-agent-skills` | no |
| 2 | UNDERSTAND | `mattpocock-skills:grilling` | no |
| 3 | INVESTIGATE | `Explore` agent, `docs/README.md`, `CLAUDE.md` | no |
| 4 | RESEARCH | `agent-skills:source-driven-development` | no |
| 5 | DESIGN | `agent-skills:frontend-ui-engineering` for screens; `agent-skills:documentation-and-adrs` only for an architectural decision | ADR |
| 6 | **APPROVAL** | **a human** | — |
| 7 | PLAN | `agent-skills:planning-and-task-breakdown` | plan file |
| 8 | IMPLEMENT | `agent-skills:incremental-implementation` + `agent-skills:test-driven-development` | code, tests |
| 9 | GATES | the five in `CLAUDE.md` | no |
| 10 | BROWSER TESTING | Playwright — see below | screenshots in the scratchpad, not the repo |
| 11 | REVIEW | `mattpocock-skills:code-review`, fresh context | no |
| 12 | PR | `mattpocock-skills:pr` + `agent-skills:git-workflow-and-versioning` | branch, PR |
| 13 | STAGING | the Vercel preview deployment of the branch | no |
| 14 | **PRODUCTION** | **a human** — merging to `main` deploys | — |

Specialists, when the subject calls for them — not in addition to the stage
skill, in place of it: `mattpocock-skills:domain-modeling` for vocabulary,
`mattpocock-skills:diagnosing-bugs` for a reproducible defect,
`agent-skills:security-and-hardening` for anything touching personal data or
third-party content, `agent-skills:performance-optimization` for a measured
regression, `dataviz` for any chart.

**One skill per stage.** Two planning skills, or two implementation skills,
produce two plans that disagree.

## Four approvals

Nothing past these happens on an agent's own judgement:

1. **Design** — before any code is written.
2. **Plan** — for standard and high-risk work.
3. **Merge** — a PR is opened, never merged, without a human.
4. **Production** — merging to `main` deploys to https://tripbridge.vercel.app.
   Always asked, never assumed. "Push it to prod" is that approval for the
   change in front of it only, and it still goes through a PR the human merges.

## When a feature is requested

Do not open an editor. In order:

1. State the business objective in one sentence and have it corrected.
2. Read the code that already touches the area, and `smoke-test.mjs` for what
   is asserted about it.
3. Read `docs/case-study/` and `docs/adr/` for the approved rule.
4. Say whether the functionality already exists — it often half does
   (example: the German / Indonesian views existed in `presentation.js` before
   a reviewer reported them missing).
5. Research only what is genuinely unfamiliar.
6. Offer two or three approaches when they meaningfully differ, and
   recommend one.
7. Name the skills the work will use.
8. Stop for approval.

**Three different things, never conflated:**

| | |
|---|---|
| What the code does | read the `.js` files — this is behaviour, not intent |
| What the product promises | `docs/case-study/`, `docs/adr/`, the course brief — this is the rule |
| What someone once planned or reported | `docs/archive/` and the older reports in `docs/` — this is history, not a requirement |

A review or report that lists work is input to stage 2, not a plan. Establish
with the human which items are in scope before building anything.

## Skills that write files

`mattpocock-skills:research` writes a Markdown file into the repo by default.
`agent-skills:planning-and-task-breakdown` writes a plan. Both are subject to
`.claude/rules/documentation.md`: ask before creating a permanent document, keep
temporary plans out of `docs/` except `docs/plans/active/`, and report findings
in the conversation unless an artifact was requested.

Some skills can only be started by the human typing them. Check the
available-skills list before claiming a skill exists or was used.

---

## Browser testing (stage 10)

There is no HTTP API in this project, so the API-testing stage is replaced by
browser testing. Unit-level checks (`smoke-test.mjs`) cannot see layout,
translations, sticky positioning or page errors.

### Before changing a screen

1. Find the existing regression script for the area in `docs/*-regression.mjs`
   and read what it asserts. Some of them point at production — read the URL
   before running one.
2. Note which steps mutate `localStorage` (Company Setup, shortlist, readiness
   answers). Use a fresh browser context for every run.
3. Extend an existing script rather than starting a parallel one.

### What a scenario set covers

Pick what the screen actually has:

- **Both directions** — Germany → Indonesia and Indonesia → Germany cases
- **Both views** — `de_compact` and `id_guided`
- **All three languages** — no raw i18n keys (`/\b[a-z]{2,3}_[a-z0-9_]+\b/`) in
  the page text
- **Widths** — 360, 768, 1440 px; short screens (1280 × 600) for modals
- **Empty states** — a case without a product, a skipped setup
- **Case switching** — edit setup to the other direction and check nothing
  from the previous direction leaks (filters, shortlist, language)

### Safety

- Confirm the base URL before running anything: `http://127.0.0.1:8080` is
  local, `https://tripbridge.vercel.app` is production. Never run a script that
  writes test data against production without asking — production has no
  server-side data today, but the habit matters.
- If the local server or Chrome is not available, report the browser tests
  **blocked**. Do not substitute a guess.

### Reporting

A page that loads is not a pass — the assertions have to pass too. Never edit
an expected value to match behaviour you have not confirmed is correct.

| Scenario | Width | Language / view | Result | Exit code |
|---|---|---|---|---|

State which scenarios ran, which failed, which were not executed, and where
coverage is still missing.

---

## Evidence

A gate counts when its command was run and its **exit code** read. "Tests
should pass" is not a result. "I ran X, it exited 0" is.

This repository has already reported a check that was not real: the smoke test
was described as passing in an audit while it was failing on a wording
assertion, and piping it to `tail` hides its exit code. Read the code, not the
output.

A skill counts as used only when it was actually invoked.
