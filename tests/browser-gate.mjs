// Browser gate (CLAUDE.md gate 4).
// Serves the repo on a local port, runs Company Setup for both trade directions (and the demo button) and visits every
// page at three widths in all three languages. Exits 1 on any page error, horizontal overflow or
// raw i18n key in the visible text. Usage: node tests/browser-gate.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(join(ROOT, 'package-placeholder.js'))('playwright');

const PAGES = ['dashboard', 'market', 'trade', 'partners', 'readiness', 'meetings', 'itinerary', 'followup', 'partnership', 'culture', 'resources', 'learn', 'experts', 'plans'];
const WIDTHS = [360, 768, 1440];
const LANGS = ['en', 'de', 'id'];
// Each scenario: home-country role and the case's products (one multi-product case, ADR 0001).
const DIRECTIONS = {
  'DE→ID': { role: 'german', products: ['brake_pads'] },
  'ID→DE': { role: 'indonesian', products: ['brake_pads'] },
  'DE→ID 3 products': { role: 'german', products: ['brake_pads', 'oil_filters', 'shock_absorbers'] },
  // The local-only "Demo case" button on Company Setup (served from 127.0.0.1, so it is shown).
  'Demo button ID→DE': { demo: 'id_de' }
};
const KNOWN_CONSOLE_NOISE = /Failed to load resource/; // two pre-existing 404s, see CLAUDE.md

// Every i18n key, so a key that leaks into the page is caught exactly (no prefix guessing).
const sandbox = { window: {} };
vm.runInNewContext(await readFile(join(ROOT, 'i18n.js'), 'utf8'), sandbox);
const KEYS = new Set(Object.keys(sandbox.window.I18N.en).filter(k => k.includes('_')));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([\\/])+/, '');
  if (path.startsWith('..')) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(join(ROOT, path || 'index.html'));
    res.writeHead(200, { 'content-type': TYPES[extname(path || 'index.html')] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const failures = [];
const browser = await chromium.launch({ channel: 'chrome' });
let checks = 0;
try {
  for (const [direction, scenario] of Object.entries(DIRECTIONS)) {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      page.on('pageerror', e => failures.push(`${direction} ${width}px: pageerror ${e.message}`));
      page.on('console', m => {
        if (m.type() === 'error' && !KNOWN_CONSOLE_NOISE.test(m.text())) failures.push(`${direction} ${width}px: console ${m.text()}`);
      });
      // A step that throws inside the page is a gate failure, not a crash of the gate.
      const step = async (where, fn, arg) => {
        try { await page.evaluate(fn, arg); return true; }
        catch (e) { failures.push(`${where}: threw ${e.message.split('\n')[0]}`); return false; }
      };
      await page.goto(BASE);
      await page.waitForFunction(() => typeof window.completeOnboarding === 'function' && typeof window.renderCulture === 'function');
      await step(`${direction} ${width}px landing`, () => {
        // A new visitor sees the landing page first; its main button opens Company Setup.
        const landing = document.getElementById('landing');
        if (!landing || landing.hidden) throw new Error('landing page not shown on first visit');
        if (document.getElementById('onboarding').classList.contains('show')) throw new Error('Company Setup open over the landing page');
        landingStart();
        if (!landing.hidden || !document.getElementById('onboarding').classList.contains('show')) throw new Error('landing start did not open Company Setup');
      });
      await step(`${direction} ${width}px setup`, s => {
        if (s.demo) {
          const btn = document.querySelector(`.obx-demo button[onclick*="${s.demo}"]`);
          if (!btn) throw new Error('demo button missing on Company Setup');
          btn.click();
          const c = activeCase();
          const ok = state.onboardingComplete && c.companyName === 'PT Bandung Precision Components'
            && c.originCountry === 'Indonesia' && c.targetCountry === 'Germany'
            && c.caseProducts.length === 3 && c.objective === 'find_distributor'
            && TBPresentation.currentProfileId() === 'id_guided';
          if (!ok) throw new Error('demo case not created as specified');
          return;
        }
        onboardNext();
        onboardingDraft.companyName = 'Gate Test GmbH';
        onboardSetCountry(s.role);
        s.products.forEach(id => onboardToggleProduct(id, TBCase.findProductMeta(id).categoryId));
        onboardNext();
        onboardSelectObjective('find_distributor');
        completeOnboarding(false);
      }, scenario);
      for (const lang of LANGS) {
        await step(`${direction} ${width}px ${lang} setLang`, l => setLang(l), lang);
        for (const name of PAGES) {
          if (!await step(`${direction} ${width}px ${lang} ${name}`, p => go(p), name)) continue;
          await page.waitForTimeout(150);
          const r = await page.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            text: (document.getElementById('partnerSpace')?.innerText || '') + '\n' + (document.querySelector('.page.active')?.innerText || ''),
            hasAllProductsCard: !!document.querySelector('button.mx-pcard.mx-pcard-all')
          }));
          checks++;
          const where = `${direction} ${width}px ${lang} ${name}`;
          if (r.scrollW > width) failures.push(`${where}: horizontal overflow (${r.scrollW}px)`);
          if (name === 'market' && r.hasAllProductsCard) failures.push(`${where}: All products card is still present`);
          const leaked = [...new Set((r.text.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) || []).filter(w => KEYS.has(w)))];
          if (leaked.length) failures.push(`${where}: raw i18n keys ${leaked.join(', ')}`);
          // One shared next step: never "journey complete" while a step is open, and the Overview button agrees with the sidebar.
          const nav = await page.evaluate(() => {
            const p = getJourneyProgress();
            const open = p.steps.some(s => s.status === 'pending' || s.status === 'current');
            return {
              falseComplete: open && getJourneyRecommendation().mode === 'complete',
              steps: document.querySelectorAll('#journeyGuide .jx-step').length,
              hero: document.getElementById('heroNext').textContent.replace(' →', ''),
              side: document.querySelector('#sidebarNext .jx-next-label')?.textContent || ''
            };
          });
          if (nav.falseComplete) failures.push(`${where}: journey shown as complete while steps are open`);
          if (nav.steps !== 6) failures.push(`${where}: sidebar shows ${nav.steps} of 6 journey steps`);
          if (name === 'dashboard' && nav.hero !== nav.side) failures.push(`${where}: Overview button "${nav.hero}" differs from sidebar "${nav.side}"`);
          if (name === 'trade') {
            await page.evaluate(() => setTradeTab('tp-documents'));
            // Trade Documents: the A / B / C stages are tabs; A is selected by default and
            // each tab shows only its own checklist, with focus kept on the selected tab.
            const defaultSel = await page.evaluate(() =>
              document.querySelector('#tp-documents [role="tab"][aria-selected="true"]')?.id || '');
            if (defaultSel !== 'tp-tl-tab-A') failures.push(`${where}: stage tab A is not selected by default (${defaultSel || 'none'})`);
            for (const stage of ['B', 'C', 'A']) {
              const tab = page.locator(`#tp-tl-tab-${stage}`);
              if (!await tab.count()) {
                failures.push(`${where}: stage ${stage} tab is missing`);
                continue;
              }
              await tab.click();
              const state = await page.evaluate(stage => {
                const tab = document.getElementById(`tp-tl-tab-${stage}`);
                const panel = document.getElementById('tp-tl-panel');
                return {
                  selected: !!tab && tab.getAttribute('aria-selected') === 'true',
                  focused: !!tab && document.activeElement === tab,
                  panelFor: panel ? panel.getAttribute('aria-labelledby') : null,
                  rows: panel ? panel.querySelectorAll('.tp-task-check').length : 0,
                  panels: document.querySelectorAll('#tp-documents [role="tabpanel"]').length
                };
              }, stage);
              if (!state.selected || !state.focused || state.panelFor !== `tp-tl-tab-${stage}`
                || state.rows < 1 || state.panels !== 1) {
                failures.push(`${where}: stage ${stage} tab did not show its own checklist (${JSON.stringify(state)})`);
              }
            }
          }
        }
      }
      // Partner Workspace: every tab opens before and after signing, a real company has no sample orders; leaving must not loop, and must keep a language chosen inside it.
      for (const name of ['partnership', 'market']) await step(`${direction} ${width}px leave Partner Workspace: ${name}`, p => go(p), name);
      const kept = await page.evaluate(() => {
        const c = activeCase();
        const id = companies.find(x => x.country === c.targetCountry).id;
        const out = {};
        const visit = () => TBPartnerSpace.TABS.flatMap(tab => tab.places.map(p => {
          openPartnerTab(tab.id, p.id);
          const on = document.querySelector('#partnerSpace .ps-tab.is-on');
          const page = document.querySelector('.page.active');
          return on && on.id === 'psTab-' + tab.id && page.innerText.trim().length > 20
            && document.documentElement.scrollWidth <= innerWidth ? '' : `${tab.id}/${p.id}`;
        })).filter(Boolean);
        try {
          c.shortlistedPartners = []; c.selectedPartners = [];
          setLang('en'); go('partnership');
          out.empty = document.body.classList.contains('ps-empty');
          choosePartner(id);
          out.before = visit();
          out.locked = document.querySelectorAll('#partnerSpace .ps-tab.is-locked').length;
          TBCase.setPartnershipStatus(c, id, 'agreement_signed');
          go('partnership'); const member = TBCase.partnerRunFor(c, id).members.find(m => m.lang !== state.lang); setWorkspaceActor(member.id);
          openPartnerTab('agreement'); out.stays = state.lang === member.lang; go('market'); out.restored = state.lang;
          go('partnership'); out.after = visit();
          out.samples = TBCase.purchaseOrdersFor(c, id).length + TBCase.partnerRunFor(c, id).channelMessages.length; out.lang = state.lang;
          // A first order (with its shipment SH-001) must not turn a real company into the demo.
          const own = TBCase.addPurchaseOrder(c, id, { productId: 'brake_pads', quantity: 5 }); openOrder(own.id);
          for (let i = 0; i < 8; i++) { advanceOrder(own.id); if (document.getElementById('odWarn')) advanceOrder(own.id, true); }
          out.order = TBCase.findPurchaseOrder(c, id, own.id).stage === 7 && document.documentElement.scrollWidth <= innerWidth;
          out.samples += TBCase.purchaseOrdersFor(c, id).length - 1; closeOrder();
          // One task per open Readiness question, closed by the answer.
          const q = c.partnerReadiness[id].items.find(i => i.category !== 'post_appointment').id;
          const openTask = () => TBCase.readinessTask(activeCase(), id, q);
          setAssessmentResponse(id, q, 'missing'); openPartnerTab('overview');
          const listed = !!document.querySelector(`.ps-questions [data-question="${q}"]`);
          if (!openTask()) createQuestionTask(id, q);
          out.question = listed && openTask().place === 'board';
          setAssessmentResponse(id, q, 'confirmed'); out.question = out.question && !openTask();
          // One chat and one task list: first-contact messages and follow-up tasks move over.
          (c.conversations[id] = c.conversations[id] || { messages: [] }).messages.push({ id: 'm-gate', from: 'me', text: 'Gate message', ts: new Date().toISOString() });
          c.followUpTasks.push(TBCase.makeFollowUpTask({ title: 'Gate task', partnerId: id }));
          touchCase(c); openPartnerTab('chat'); openChannel('general');
          out.joined = /Gate message/.test(document.getElementById('partnershipWorkspace').innerText) && !document.querySelector('.ps-subs');
          openPartnerTab('tasks');
          out.joined = out.joined && TBCase.boardTasksFor(c, id).filter(x => x.title === 'Gate task').length === 1 && !document.querySelector('.ps-subs');
          const other = state.lang === 'id' ? 'de' : 'id'; setLang(other); go('market');
          out.chosen = state.lang === other;
          out.view = document.documentElement.dataset.presentation === TBPresentation.currentProfileId();
        } catch (e) { out.error = e.message; }
        return out;
      });
      checks++;
      const demo = !!scenario.demo;
      if (kept.error || !kept.empty || kept.before.length || kept.after.length || kept.locked !== 2 || (!demo && kept.samples) || !kept.order || !kept.question || !kept.joined || !kept.stays || kept.restored !== 'en' || kept.lang !== 'en' || !kept.chosen || !kept.view) failures.push(`${direction} ${width}px: Partner Workspace (${JSON.stringify(kept)})`);
      if (width > 980) {
        const collapsed = await page.evaluate(() => document.body.classList.contains('sidebar-collapsed'));
        if (collapsed) failures.push(`${direction} ${width}px: desktop sidebar collapsed itself while navigating`);
      }
      await page.close();
    }
  }
  // Landing page: both looks in all languages, independent switches, focus, and the example company.
  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    page.on('pageerror', e => failures.push(`landing ${width}px: pageerror ${e.message}`));
    await page.goto(BASE);
    await page.waitForFunction(() => typeof window.loadExampleCase === 'function' && typeof window.isLandingOpen === 'function');
    const open = await page.evaluate(() => ({
      open: isLandingOpen(),
      focus: document.activeElement && document.activeElement.id,
      inert: document.querySelector('body > .app').inert,
      locked: getComputedStyle(document.documentElement).overflowY === 'hidden'
    }));
    if (!open.open || open.focus !== 'landTitle' || !open.inert || !open.locked) failures.push(`landing ${width}px: not opened as the first screen (${JSON.stringify(open)})`);
    for (const view of ['de_compact', 'id_guided']) {
      for (const lang of LANGS) {
        const r = await page.evaluate(([v, l]) => {
          landingSetView(v); landingSetLang(l);
          const el = document.getElementById('landing');
          return { look: el.dataset.look, lang: state.lang, scrollW: el.scrollWidth, clientW: el.clientWidth, text: el.innerText };
        }, [view, lang]);
        checks++;
        const where = `landing ${width}px ${view} ${lang}`;
        if (r.look !== (view === 'id_guided' ? 'id' : 'de') || r.lang !== lang) failures.push(`${where}: language and view did not switch independently (${r.look}, ${r.lang})`);
        if (r.scrollW > r.clientW) failures.push(`${where}: horizontal overflow (${r.scrollW}px)`);
        const leaked = [...new Set((r.text.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) || []).filter(w => KEYS.has(w)))];
        if (leaked.length) failures.push(`${where}: raw i18n keys ${leaked.join(', ')}`);
      }
    }
    // Indonesian look, German example: the view does not decide which example loads.
    const ex = await page.evaluate(() => {
      landingSetLang('en'); landingSetView('id_guided'); landingPickExample('de_id');
      landingExample();
      const c = activeCase();
      const pid = c && c.selectedPartners[0];
      return {
        closed: !isLandingOpen(), inert: document.querySelector('body > .app').inert,
        company: c && c.companyName, from: c && c.originCountry, strategy: !!(c && c.entryStrategy),
        readiness: !!(c && c.partnerReadiness[pid]), run: !!(c && c.partnerRun && c.partnerRun[pid]),
        view: TBPresentation.currentProfileId()
      };
    });
    checks++;
    if (!ex.closed || ex.inert || ex.company !== 'Berlin BrakeTech GmbH' || ex.from !== 'Germany' || !ex.strategy || !ex.readiness || !ex.run || ex.view !== 'id_guided') {
      failures.push(`landing ${width}px: example company not loaded as picked (${JSON.stringify(ex)})`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`browser gate: ${checks} page checks, ${failures.length} failure(s)`);
for (const f of failures) console.log('  FAIL ' + f);
process.exit(failures.length ? 1 : 0);
