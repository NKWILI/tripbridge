# PartPakt

Static, browser-only workspace that prepares German and Indonesian automotive-parts
companies for a first cross-border partnership (brand: PartPakt — Connecting
Automotive Aftermarket Partners). University case study (GIWM), deployed on
Vercel. No backend, no build step, no package.json.

How work is done here: `.claude/rules/engineering-workflow.md`.
How documents are written here: `.claude/rules/documentation.md`.
Both apply to every change. Nothing in them relaxes the rules below.

## Layout

| Path | Role |
|---|---|
| `index.html` | shell, all CSS, legacy inline logic, page markup |
| `landing.js` | landing page for first-time visitors (no setup yet): German view (compact) and Indonesian view (guided) looks, independent language and view switches, "Start my company setup" and "Try with an example company": the visitor picks Germany → Indonesia or Indonesia → Germany and gets a fictional company with sample data in every step (`seedDemoCase` in `case-engine.js`; no customs code is proposed). This works on the live site, but only when no setup exists; the demo buttons inside Company Setup stay local-only |
| `case-engine.js` | domain model: Partnership Case, readiness catalogue, partner fit |
| `workspace.js` | setup, market intelligence, trade preparation, partner discovery, company profile |
| `comms.js` | readiness UI, communication, meeting packs |
| `trip-maps.js`, `followup.js`, `journey-guide.js`, `culture.js`, `presentation.js` | one module per journey area; `presentation.js` holds the German / Indonesian views |
| `partnership.js` | step 6 Partner Workspace after signing (overview, team, milestones, health, shipments, documents, meeting notes), the partner's free seat (demo invite code, no e-mail or name) with a read-only preview in the partner's language built only from `sharedRunView`, and the demo plan badge; data model in `case-engine.js` |
| `partner-space.js` | step 6 Partner Workspace frame: header with the current partner (always `case.selectedPartners[0]`), stage, eight tabs, and the overview. "Work with this partner" in Partner Discovery and on the company profile opens it. The overview lists the open Readiness questions: "Ask partner" opens the document request, "Create task" makes one private task per question (follow-up task before the agreement, Task Board after it) and `syncReadinessTasks` (in `touchCase`) closes it when the question is answered. Opening the Tasks tab creates nothing by itself. The strategy chosen in Market Intelligence is offered as an agenda topic in the meeting form and preparation (`comms.js`). Before the agreement the workspace uses the first-contact chat, the follow-up tasks and the meeting results; once it is signed, `syncWorkspaceLists` in `case-engine.js` (in `touchCase`) moves them into the channel "general", the Task Board and the meeting notes, marks them as moved (`moved`, `movedTo`) and keeps the old record, so there is one list of each. In `TABS`, `unsigned` places disappear after signing. The other tabs show the pages `meetings`, `itinerary`, `followup` and `partnership`, so `go('meetings')` still works. Orders & quality and Team open after the agreement is signed. Sample orders, messages and files exist only in demo runs (`isDemoRun`) |
| `doc-list.js` | Documents → All documents: the one document list per partner (company, product and agreement papers; shipment papers stay with each order; travel papers are private). Each paper has one status, kept in `c.docList`. `syncDocuments` in `case-engine.js` runs in `touchCase` and copies a change from Readiness, Trade Preparation, requests, dates or files to all the others. "Received" is the user's own mark, never a check by the app |
| `board.js` | Partner Workspace Task Board (Kanban / list / calendar over `partnerRun.boardTasks`), create/edit/assign/approve, deadlines on Calendar & Meetings; members come from the workspace team |
| `channels.js` | Partner Workspace Communication: Slack-style channels and DMs over `partnerRun.channelMessages`, simulated translation and cultural Adapt Message, message→Task Board, meeting prep, extended Meet call and simulated AI summary with post-meeting actions; reuses `board.js`, `culture.js` and `comms.js` video UI |
| `ops.js` | Partner Workspace Business Operations: document library (folders, review, simulated AI), agreements with expert review and demo signature; reuses `documents.js` vault, Task Board, channels and Expert Support |
| `orders.js` | Orders & quality → Orders: one place per order with eight steps. Each order has its own shipment (`shipment.orderId`). Every step shows its papers (`orderPapers` in `case-engine.js`): company, product and agreement papers from the one document list, the others from the shipment checklist. A missing paper warns and never blocks: "Continue anyway" is kept in the order history and the activity log. "Create task" and "Ask partner" per paper; `syncOrders` (in `touchCase`) ticks a received request and closes the task of a paper that is there. A problem reported on an order is an entry of the one quality list (`quality` in the partner run), shown under Orders & quality → Problems. Checklists from before orders had shipments stay visible as "Shipments without an order" |
| `culture.js` | Cultural Intelligence: Country Insights (national DE↔ID hypotheses) plus My Cultural Profile, Partner Compatibility, Collaboration Guide, Conflict Resolution and intercultural expert booking; tips used by Partner Workspace, Task Board and meetings |
| `documents.js` | protected documents inside step 6 (Documents tab, partner preview, Activity log tab): sample file or own PDF/JPG/PNG up to 5 MB, encrypted in the browser (Web Crypto AES-256-GCM, one key per document), shared only with purpose, end date and consent, withdrawn at once, every action logged. Demo: the server is simulated and the screen says so; file content, own file names and keys stay in memory and are gone after a reload, the case stores only type, format, size, sharing and log; samples are drawn in the browser and marked as fictional; no type exists for identity, travel or bank documents; an uploaded file is never called verified. Rules in `case-engine.js` (`RUN_FILE_*`) |
| `resources.js` | Resource library page: every official portal, read from the data files; journey steps link to it instead of listing portals |
| `learning.js`, `learning-data.js`, `assets/learn/` | Learn: video library and watch page (EN/DE/ID subtitles, sources, chapter-1 preview for locked videos) and the video cards in each journey step; one explainer per trade document (Trade preparation) and partner risk videos (open readiness items, can add the question to the document request); fictional case stories told from both sides; rule briefings for Trade Intelligence whose dates and status come from `calendar-data.js`; lesson text, photo credits and mappings live in `learning-data.js`, facts only from the data files; thumbnails are Wikimedia Commons photos (free licences, no faces or logos) |
| `experts.js`, `experts-data.js` | Experts page and the expert booking panel: need → matched fictional expert and the topics they will explain → time (shown for Berlin and Jakarta) → demo payment → booked, with status, summary and rating; portraits are CC0 illustrations of fictional people in `assets/experts/` ("Notionists" by Zoish, via DiceBear), never photos; team, needs, agenda topics (topics, never answers) and time rules in `experts-data.js`; bookings stored in `state.purchases` with whitelisted fields only |
| `billing.js`, `billing-data.js` | Plans page (Free, Pass, Annual, Pro, Trade Intelligence), feature comparison, demo checkout (Stripe for companies in Germany: PayPal and one Visa/Mastercard choice in EUR; Midtrans for Indonesia: GoPay, OVO and the same card choice in IDR; the €/Rp switch changes the prices and the method list; no payment, no card or bank fields; method marks are drawn wordmarks), Partner Workspace entitlements (team seats, storage, soft upgrade modal), Expert Support marketplace prices (booking in `experts.js`), workshops, upsell to Annual/Pro, chamber licence with member codes and a chamber view (counts only, sample data labelled), referral fee for the fictional partner hotels; prices and pure rules in `billing-data.js` |
| `market-data.js`, `trade-data.js`, `companies-data.js`, `calendar-data.js` | research data — every value carries a status and a source; `calendar-data.js` holds nationwide German holidays and Indonesian SKB national holidays / cuti bersama for the Partner Workspace calendar |
| `i18n.js` | `en`, `de`, `id` string blocks; `t(key, vars)` |
| `smoke-test.mjs` | headless acceptance checks of `case-engine.js` |

Scripts load in order and attach to `window`; later modules override functions
defined in `index.html`. Check the load order before changing a global.

## Gates

A change is not done until every gate that applies has been **run and its exit
code read**.

1. **Syntax** — `node --check <file>` for every changed `.js` file. Exit 0.
2. **Smoke test** — `node smoke-test.mjs`. Exit 0. Read the exit code itself:
   the script stops at the first failure, and piping it to `tail` or `grep`
   reports the pipe's exit code, not the test's.
3. **Translations** — every new or changed user-visible string exists in all
   three blocks of `i18n.js` (`en`, `de`, `id`). No English status name inside a
   German or Indonesian sentence.
4. **Browser** — for any UI change: `node tests/browser-gate.mjs`. Exit 0.
   It serves the repo itself, runs setup in both directions (plus a
   three-product case, the local-only demo button, and the landing page with its
   example company) and visits all
   fourteen pages at **360, 768 and 1440 px** in EN, DE and ID; it fails on any
   page error, horizontal overflow or raw i18n key. Needs Chrome installed
   (`playwright` is in `node_modules`). The two `Failed to load resource … 404`
   console errors on load are known and ignored. The gate does not judge
   layout: look at a screenshot of the changed screen before reporting.
5. **Claims** — no figure without source and status; bilateral trade is never
   presented as market size or growth; partner data uses the one provenance
   sentence ("Compiled from public sources, not contacted, nothing
   independently verified.").

## Git

- One branch per change, named for the change. Never commit to `main`.
- Commit or push only when the user asks.
- Open a PR with `gh`; **never merge it**. Merging to `main` is a production
  deploy — Vercel's Git integration publishes `main` to
  https://partpakt.vercel.app.
- Pushing a branch creates a Vercel **preview** deployment. That preview is
  the staging environment.
- No secrets in commits; `.vercel/` and `node_modules/` stay ignored.

## Run locally

`python -m http.server 8080 --bind 127.0.0.1` from the repo root, then open
http://127.0.0.1:8080. Leaflet and fonts need network access.
