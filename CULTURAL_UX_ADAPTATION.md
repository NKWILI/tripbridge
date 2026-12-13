# TripBridge Phase 3 — Cultural UX Adaptation

Short design rationale for the university GIWM presentation. Presentation profiles change **information organization and guidance density**, not business facts, legal statuses, or Partnership Case data.

## Claims taxonomy

| Claim type | How used here |
|---|---|
| Course material | Hofstede dimensions (power distance, individualism/collectivism, uncertainty avoidance); organizational vs professional vs national culture; Henderson & Cook cultural adaptation framing from course PDFs |
| Professional UX sources | Progressive disclosure (Nielsen Norman Group); W3C i18n/l10n; WCAG 2.2 AA principles; Material Design navigation patterns |
| Team design hypotheses | Compact/evidence-first may suit efficiency-oriented B2B scanning; guided/context-first may support relationship preparation and term explanation — **not** proven for all German or Indonesian users |
| Validated by user testing | **Not claimed.** No formal usability study results are invented in this document |

Cultural models provide **hypotheses**, not rules about individuals. Users choose a presentation style independently of language and company country.

## Presentation profiles

| UX design decision | Germany-focused (`de_compact`) | Indonesia-focused (`id_guided`) | Hypothesis / rationale | Source | Component |
|---|---|---|---|---|---|
| Information density | Compact metrics, tables, sources first | Short interpretation and next actions before dense content | Lower vs higher need for contextual scaffolding when scanning enterprise data | Hofstede UAI / IDV as hypothesis; NN/g progressive disclosure | `presentation.js`, `workspace.js` Market / Trade |
| Journey Guide copy | Numbered steps, one line each | Steps with icons + a short explanation of the current step (same next-action button in both views) | Guided path supports sequential relationship preparation without hiding steps | Course culture materials; Material navigation patterns | `journey-guide.js` |
| Trade requirements | Structured table first; explanations collapsed | Explanations often expanded; partner ask highlighted | Progressive disclosure of technical abbreviations (NIB/API, etc.) | NN/g progressive disclosure; course CEPA/trade context | `workspace.js` `renderPrepItemRows` |
| Partner cards | Fit, evidence pills, products | Adds org context, unknown-contact note, suggested questions | Avoid inventing hierarchy; make uncertainty explicit | Trust / source transparency; course research ethics | `workspace.js` Partner Discovery |
| Readiness | Compact assessment + gap table | Why-it-matters notes + next-action banner | Same questionnaire; denser guidance only | Same facts principle | `comms.js` readiness |
| Communication drafts | Concise defaults | Optional relationship-oriented intro for **new** drafts only | Do not rewrite saved messages when profile switches | Professional B2B practice | `comms.js` |
| Preference control | Top-bar **Presentation Style** select | Same control | Language ⊥ presentation; persists in `localStorage` | W3C i18n (locale ≠ culture UI mode) | `index.html`, `presentation.js` |

## Same facts / same features

Both profiles:

- Use the same Partnership Case, market figures, trade statuses, and partner directory
- Preserve “Needs verification” (never auto-upgraded to Required)
- Keep all six journey steps and the workspace tabs accessible in both views
- Keep legal disclaimers and research source links
- Allow the same actions (shortlist, assess, request docs, meetings)

## Implementation map

| Area | Files |
|---|---|
| Profile state + helpers | `presentation.js` |
| Selector + CSS | `index.html` |
| Journey adaptation | `journey-guide.js` |
| MI / Trade / Partners | `workspace.js` |
| Readiness / Comms tone | `comms.js` |
| Locale-aware USD display | `market-data.js` (`formatUsdCompact`) |
| EN / DE / ID strings | `i18n.js` |
| Regression checks | `smoke-test.mjs` |

Storage keys:

- Presentation: `tripbridge-presentation-profile` and `state.presentationProfile`
- Language remains `state.lang`
- Business data remains in existing case localStorage — switching style does not reset the module or case

## UX consistency fixes (Phase 3)

- Sidebar / titles / journey: **Partner Discovery** (not mixed “Find distributors” as the module name)
- Onboarding label: **Company Setup — n of 3** vs Journey **Step n of 8**
- Success toast: **Partnership Case created successfully.** (no false claim that market research is complete)
- Sector naming: **Automotive Replacement Parts** retained

## Limitations and assumptions

1. Profiles are **presentation preferences**, not nationality inference (no IP/geo inference).
2. Hofstede scores are country-level aggregates; individuals and firms vary widely.
3. Organizational and professional cultures (automotive B2B) may dominate national stereotypes in practice.
4. Guided copy is team-authored scaffolding, not mandated etiquette.
5. No formal A/B or cross-cultural usability test has been completed for this release; classroom feedback remains future work.

## Research references used

- Course: `03_GIWM_culture_part1.pdf`, `03_GIWM_culture_part2.pdf`, `04 Culture and the impact for Deployment _pdf.pdf`
- W3C Internationalization — Localization vs internationalization: https://www.w3.org/International/questions/qa-i18n
- Nielsen Norman Group — Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Material Design 3 — Navigation drawer overview: https://m3.material.io/components/navigation-drawer/overview
