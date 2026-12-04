# Documentation rules

Applies to every Markdown file in this repository.

The problem these rules exist for: agents produced report after report in this
repository (`AI_USABILITY_EVALUATION_V2.md`, `FINAL_UX_RELEASE_CHECK.md`,
`P0_CORRIDOR_FIX.md`, a codebase audit at the root…), several describing work
already shipped. The cost is not disk space — it is that nobody can tell which
document is true.

---

## Where things live

| Directory | Holds | Does not hold |
|---|---|---|
| `docs/case-study/` | the course deliverables, one file per task of the brief (`TASK_<n>_…md`) — authoritative for the examiners | implementation notes |
| `docs/architecture/` | system-wide design: script load order, globals, data flow, storage | one screen's rules |
| `docs/adr/` | decisions with long-term consequences, and why | routine choices |
| `docs/domains/` | product rules per area (readiness, partner fit, trade claims), approved behaviour | implementation plans |
| `docs/guides/` | how to do a task: run locally, run tests, deploy, demo script | behaviour specs |
| `docs/archive/` | superseded documents and old reports, kept for history | anything current |
| `docs/ideas/` | proposals not decided on | approved work |
| `docs/plans/active/` | implementation plans for work in progress | finished work |

`docs/README.md` is the index and is authoritative. Root-level Markdown is
limited to `README.md` and `CLAUDE.md`.

Regression scripts (`*.mjs`) and their JSON output are code and test results,
not documentation; they do not belong in `docs/` long-term.

## Before creating any Markdown file

1. Read `docs/README.md`.
2. `grep -ril "<topic>" docs/ *.md` — more than one match means the topic
   already has a home.
3. Decide whether an existing document should be updated instead.
4. If you still need a new file, it must have: a reader, a reason no existing
   document can hold it, and a line in `docs/README.md`.

An unindexed permanent document is worse than no document — it will be found
later, believed, and be wrong.

## Never create

- `*-v2.md`, `*-final.md`, `*-fixed.md`, `*-new.md`, `*_V2.md`
- `IMPLEMENTATION_COMPLETE.md`, `SUMMARY.md`, `REPORT.md`, `*_RELEASE_CHECK.md`,
  `*_FIX.md`, `*_AUDIT.md`
- a document describing work you just finished
- a document describing a documentation change

Report finished work in the conversation. Write a file only when the user asks
for one, or when the knowledge outlives the task.

## Plans versus specifications

A **plan** is temporary. It lists work to do, lives in `docs/plans/active/` (or
wherever the skill that created it puts it), and is deleted or archived when
the work ships — after anything durable in it moves into the permanent
documents.

A **specification** is permanent. It describes behaviour that is approved or
implemented, and lives in `docs/domains/` or `docs/case-study/`.

Never treat a plan, a review or an audit as evidence that something works.
Read the code and run the gates.

## ADRs

Write one when a decision constrains future work: storage model, the
German / Indonesian view split, script load order, what counts as a verified
figure. Not for a refactor or a copy change.

Shape: context, decision, alternatives considered, consequences, status.
Number sequentially (`docs/adr/0001-….md`), never reuse a number, never rewrite
an accepted ADR — add a new one and mark the old `superseded by NNNN`.

## Keeping documents true

Change documented behaviour and the documentation changes in the same commit.

Do not restate what the code already defines:

| Source of truth | Not documentation |
|---|---|
| `i18n.js` | string lists or translation tables |
| `market-data.js`, `trade-data.js`, `companies-data.js` | copies of figures, HS codes or company lists |
| `case-engine.js` + `smoke-test.mjs` | readiness question lists, fit scoring rules restated |
| `docs/domains/`, `docs/case-study/` | what the rules mean and why |
| `docs/adr/` | why the design is this way |

Link to the file and line that implements a rule where it helps.

## Status

Put a status line at the top of a document only where it changes how it is
read:

```
**Status:** draft | approved | superseded by <link> | archived
```

Track whether something is *implemented* separately from whether the document
is *approved* — they are different questions and conflating them is how plans
get mistaken for specs. Values in a case-study draft that still need a group
decision are marked **[A]**.

## Language

Engineering documentation and the case-study deliverables in English (the brief
asks for initial content in English). The product interface is trilingual —
English, German, Bahasa Indonesia — and that copy lives in `i18n.js`, never in
Markdown.

Where a translated version of a document exists, one version is authoritative
and the other links to it. Do not maintain two full copies.
