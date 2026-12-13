# PartPakt — university presentationnstration Script

**Duration:** 8–10 minutes  
**Primary scenario:** Berlin BrakeTech (German manufacturer) → Indonesia → find a distributor for brake pads  
**Production URL (after release):** https://partpakt.vercel.app/  
**Fallback:** local `http://127.0.0.1:4173` if production is stale  

**Release freeze reminder:** Do not invent signed agreements, verified HS codes, in-force CEPA tariffs, or real meetings. Chat/meetings are simulated.

---

## 0. Pre-presentation checklist (2 min before start)

1. Open a **private / incognito** window (clean `localStorage`).
2. Confirm presentation starts on **Compact** (`de_compact`).
3. Language: **EN**.
4. Have a second tab ready only as emergency fallback (localhost).
5. Screenshots fallback (if live UI glitches): `docs/ai-usability-screenshots/final-ux-desktop-1440.png`.

---

## 1. Opening — problem & concept (≈ 60–75 s)

**Navigate:** Landing Overview (`dashboard`).

**Show**
- PartPakt branding + Germany ↔ Indonesia automotive scope.
- Partnership Journey in the left rail: Prepare, Find, Work together (the Partner Workspace step opens once a partner is shortlisted).
- Footer / notices: professional product framing.

**Say**
> German and Indonesian SMEs preparing cross-border automotive partnerships lose time on fragmented research, unclear trade requirements, and unprepared first meetings. PartPakt is a static preparation workspace that walks one Partnership Case from setup through follow-up — with researched market and partner evidence, cautious Trade/CEPA guidance, and in-app Communication.

**Expected**
- Journey steps visible; Overview hero for DE→ID framing after setup will refine.

---

## 2. Company Setup (≈ 60 s)

**Navigate:** Journey → **Company Setup** (or onboarding opens automatically on first visit).

**Enter**
- Contact: Klaus Weber / klaus@example.com / EN  
- Company: **Berlin BrakeTech GmbH**, Berlin  
- Home country: **Germany**  
- Business type: **Manufacturer**  
- Product: **Brake pads**  
- Objective: **Find a distributor**  
- Target city: **Jakarta**  

**Show**
- Header persona becomes **Germany · Manufacturer** (not a language stereotype).
- Corridor strip: brake pads · Germany → Indonesia · Jakarta.

**Say**
> Setup creates one Partnership Case. The corridor and partner filters come from that case — not from the UI language.

**Expected**
- Onboarding closes → Market Intelligence recommended.

---

## 3. Market Intelligence (≈ 75–90 s)

**Navigate:** Journey → **Market Intelligence** (or Continue CTA).

**Show**
- Product focus: Brake pads / Braking Systems.
- Research-reported bilateral trade figures (2023–2025 window as curated) with status labels — **not** invented TAM.
- Statistical limitation notes.
- Entry strategies; select one (e.g. local distributor) to complete the step.

**Say**
> Figures are research-reported with sources and limitations. Bilateral trade is not market size. We stay transparent about what is verified versus pending.

**Expected**
- Indonesia destination framing for a German manufacturer seeking distributors.
- Journey advances toward Trade after strategy selection.

---

## 4. Trade Preparation & CEPA (≈ 90 s)

**Navigate:** Journey → **Trade Preparation & CEPA**.

**Show**
- Goods movement **Germany → Indonesia**.
- HS research candidates (not auto-verified).
- Indonesian import screens (e.g. NIB / API) as **needs verification**, not automatic legal advice.
- CEPA: **signed, not yet in force** — no invented preferential 0% tariff.
- Compact: collapsed **View explanation** rows; expand one for what / why / remaining question.

**Say**
> Trade prep is product- and corridor-specific. CEPA is not treated as currently in force. Classifications stay candidate until a human verifies them.

**Expected**
- Source links / verification status visible even when explanations are collapsed.

---

## 5. Partner Discovery (≈ 75 s)

**Navigate:** Journey → **Partner Discovery**.

**Show**
- Indonesian **distributor** candidates for brake pads (research-listed + clear listed-profile labelling where applicable).
- Notices distinguishing research-listed companies vs listed profiles.
- Shortlist 1–2 partners (e.g. a Jakarta distributor with brake-pad relevance).

**Say**
> Discovery is filtered by the case corridor. We do not present listed firms as verified partners.

**Expected**
- Partner country = Indonesia; roles aligned to distributor search.

---

## 6. Partnership Readiness (≈ 45–60 s)

**Navigate:** Journey → **Partnership Readiness**.

**Show**
- Assessment questions for the selected / shortlisted distributor.
- Gaps (e.g. importer evidence) without inventing a fake “match score”.
- Evidence missing vs self-reported labels.

**Say**
> Readiness is a diligence checklist — not a credit score. Missing evidence becomes later communication and follow-up work.

---

## 7. Partner Workspace: chat, meetings, documents (≈ 60–75 s)

**Navigate:** Journey → **Partner Workspace**, tabs **Chat**, **Meetings & trips**, **Documents**.

**Show**
- Simulation notice: chat/meetings are **not** delivered to real companies.
- Partner context populated from shortlist (select partner if prompted).
- **Overview** → open questions from Readiness: **Ask partner** or **Create task** (the task closes when the question is answered).
- **Meetings & trips** → **Add to agenda** puts the chosen market strategy on the agenda; **Preparation** holds the draft Meeting Pack with open questions.

**Say**
> Communication runs in-app for preparation. The value is structuring requests and meeting prep against the same Partnership Case.

**Expected**
- No “No partner selected” empty state after a proper shortlist selection.

---

## 8. Trip Planning & Follow-up + cultural styles (≈ 90–120 s)

### A. Trip & Follow-up (brief)
**Navigate:** Partner Workspace → **Meetings & trips** (Business trip, Results) → **Agreement**.

**Show**
- Trip unlocks only for **confirmed in-person** meetings (online-only stays optional).
- Results, Tasks and Agreement track outcomes, actions and status — **no auto-signed partnership**.
- **Orders & quality** and **Team** open after the agreement is recorded as signed. Open a sample order: each of the eight steps shows its papers, and the app warns when one is missing ("Continue anyway" stays possible).

### B. Cultural presentation switch (same case)
**Action:** Keep Berlin BrakeTech case; switch Presentation Style **Compact → Guided**.

**Show**
| Compact (Germany-focused hypothesis) | Guided (Indonesia-focused hypothesis) |
|--------------------------------------|----------------------------------------|
| Evidence / data first | Explanations & next actions first |
| Numbered Journey steps, one line each | Richer guided banners / next-action cards |
| Trade details collapsed by default | More expanded guidance |

**Then:** Switch language EN → DE → ID; confirm presentation profile stays Guided and case data (company, corridor, shortlist) unchanged.

**Say**
> Presentation style is a UX preference, not nationality. Same facts — different guidance density. Language and presentation are independent.

**Close**
> PartPakt demonstrates a coherent Germany–Indonesia automotive preparation journey suitable for SME presentations — with cautious legal framing and transparent research limits.

---

## Timing summary

| Section | ~Time |
|---------|------:|
| Opening | 1:00 |
| Setup | 1:00 |
| Market | 1:30 |
| Trade & CEPA | 1:30 |
| Partners | 1:15 |
| Readiness | 1:00 |
| Partner Workspace | 1:00 |
| Trip / Follow-up / cultural switch | 1:30 |
| **Total** | **≈ 9:45** |

---

## Reliability notes

- Prefer **incognito** so prior cases do not confuse the story.
- If Partner Workspace is below the fold, scroll the left rail or use the pinned Continue CTA — active steps auto-scroll into view after navigation.
- If production lacks Compact/Guided or research partners, **stop** and use localhost — that means the validated build is not deployed yet.
- Never claim CEPA duties, signed contracts, or live messaging.
