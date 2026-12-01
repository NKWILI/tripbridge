# Trip Preparation UX — Improvement Report

**Scope:** Business Trip → **Preparation** panel (`#trip-panel-prep` / document wallet)  
**Branch:** `feature/brand-logos-trip-ux`  
**Date:** 2026-12-01  
**Status:** Analysis only (no UI rewrite yet)

---

## 1. What’s wrong today (observed)

Live panel metrics (Partner Discovery trip with Astra Otoparts):

| Signal | Observation |
| --- | --- |
| Height | ~**6,200px** of continuous scroll in one tab |
| Items | **20** document cards always expanded |
| Progress | “Prepared **1/20**” — implies busywork, not readiness |
| Pattern | Every card repeats the same chrome: icon · title · “Tap Mark prepared…” · status · primary button · “More…” |
| Structure | A–D sections are labels only; nothing collapses or prioritizes |
| Extra load | Booking fields + visit checklist sit in the same mental “prep dump” |
| Demo noise | Gradient thumbnails + “Demo illustrations only” compete with real trip decisions |

**Core problem:** Preparation is presented as a long inventory of equal-weight cards, not as a short readiness path for a DE↔ID business visit.

---

## 2. Research synthesis (what strong products do)

### Progressive disclosure (Nielsen Norman Group)
- Show only the **few options people need first**; hide specialized options until asked.  
- Source: [Progressive Disclosure — NN/G](https://www.nngroup.com/articles/progressive-disclosure/)

### Government / complex-task patterns
- Use a **task list**: group related work, show status per group (`Not started` / `In progress` / `Completed`), summarize “X of Y done”, and offer a clear **Continue** into the next incomplete task.  
- Prefer **2–10 meaningful tasks**, not 20 peer-level rows.  
- Sources: [Scottish Government Task list](https://designsystem.gov.scot/patterns/task-list), [Agriculture Design System multi-task form](https://design-system.agriculture.gov.au/patterns/multi-task-form), [USWDS — Progress easily](https://designsystem.digital.gov/patterns/complete-a-complex-form/progress-easily/)

### Travel document / packing products
- **Group** documents by type; show holder / reference / dates / expiry when relevant.  
- Separate **reusable wallet docs** (passport, insurance) from **this-trip bookings** (flight, hotel).  
- Checklists: collapsible categories, “what’s left” filter, live progress — not 20 always-open cards.  
- Sources: [Kokai documents model](https://kokai.app/en/documentos/), [Globe Itinerary packing/checklist](https://help.globeitinerary.com/docs/packing-list-and-checklist), [Trawell document wallet](https://trawell.io/), [Travel Document Vault](https://traveldocumentvault.com/features/)

### Business-travel itinerary products (TripIt / Concur patterns)
- Trip surfaces stay **scannable**: summary first, detail on demand.  
- Documents attach to **trip objects** (flight, hotel, meeting) rather than living as a flat admin grid.  
- Sources: [TripIt product UX write-up](https://www.katangeles.com/tripit), [Concur itinerary redesign notes](https://www.chrisjwright.net/pages/concur_itinerary.html)

---

## 3. Diagnosis vs TripBridge intent

TripBridge is **partnership-prep**, not a packing app or marketplace.

| Today | Better fit for TripBridge |
| --- | --- |
| 20 equal checklist tiles | 4–6 **readiness gates** tied to the confirmed visit |
| Decorative “wallet” thumbs | Sparse list + status; illustrations optional / off by default |
| Same CTA on every row | One primary action per **priority incomplete** item |
| Prep + visit + booking notes in one scroll | Split: **Must have before travel** · **Bookings** · **Visit day** |
| “1/20 prepared” vanity counter | “Ready for Jakarta visit?” with blockers only |

---

## 4. Recommended redesign (priority order)

### P0 — Stop the wall of cards
1. **Replace the 20-card wallet with a 4-group task list**  
   - Entry & travel docs  
   - Transport & stay  
   - Business materials  
   - Visit-day checklist  
2. Each group shows **count + status badge** only; expand one group at a time (accordion).  
3. Default open = first incomplete group.  
4. Progress copy: **“2 of 4 prep areas ready”** (not 1/20).

### P1 — Prioritize what matters for this corridor
5. Mark items as **Required / Optional / If applicable** from case data (visa nationality disclaimer stays, but optional rows start collapsed).  
6. Surface **blockers** first (passport, visa, meeting pack, confirmed address).  
7. Add a sticky strip: **Next action** + primary button (e.g. “Mark passport checked”).

### P2 — Make documents feel like trip objects
8. Attach booking notes to **Transport** / **Stay** groups (reference, dates) — Kokai-style fields, not a second form dump at the bottom.  
9. Link Meeting Pack / Readiness questions back to existing Comms / Readiness pages (deep link, don’t duplicate content).  
10. Visit checklist moves under Agenda meeting card or a short “Visit day” sub-tab — not 14 more selects under the wallet.

### P3 — Visual / interaction polish
11. Drop decorative gradient thumbs (or one muted icon style).  
12. Primary control = checkbox / toggle “Prepared”; put Needs verification / N/A behind **More**.  
13. Filter chips: **All · To do · Prepared · N/A**.  
14. Keep panel height target **&lt; 1.5 viewports** for the default collapsed state on mobile.

---

## 5. Proposed information architecture

```
Preparation
├─ Summary strip: Ready? · Next action · 2/4 areas
├─ 1. Entry docs          [In progress 1/3]  ▾
│    passport · visa · insurance (optional collapsed)
├─ 2. Transport & stay    [Not started]      ▸
├─ 3. Business materials  [Not started]      ▸
└─ 4. Visit day           [Not started]      ▸
     (partner-specific checklist, short)
```

---

## 6. Success criteria

- Default Preparation view fits roughly **one phone screen + a little scroll**.  
- User can answer in &lt;10 seconds: “What still blocks this trip?”  
- Demo judges see **partnership readiness**, not a packing-list parody.  
- No change to underlying `TRAVEL_PREP_ITEMS` data model required for P0 — only presentation and progressive disclosure.

---

## 7. Suggested next build slice

Implement **P0 only** on `feature/brand-logos-trip-ux`: task-list groups + accordion + next-action strip. Keep existing status values (`not_started` / `prepared` / `needs_verification` / `not_applicable`).

---

## Sources

1. Nielsen Norman Group — Progressive Disclosure — https://www.nngroup.com/articles/progressive-disclosure/  
2. Scottish Government Design System — Task list — https://designsystem.gov.scot/patterns/task-list  
3. Agriculture Design System — Multi-task form — https://design-system.agriculture.gov.au/patterns/multi-task-form  
4. USWDS — Progress easily — https://designsystem.digital.gov/patterns/complete-a-complex-form/progress-easily/  
5. Kokai — Offline travel documents — https://kokai.app/en/documentos/  
6. Globe Itinerary — Packing list and checklist — https://help.globeitinerary.com/docs/packing-list-and-checklist  
7. Trawell — Document wallet / checklists — https://trawell.io/  
8. TripIt UX case notes — https://www.katangeles.com/tripit  
9. Concur itinerary redesign notes — https://www.chrisjwright.net/pages/concur_itinerary.html  
