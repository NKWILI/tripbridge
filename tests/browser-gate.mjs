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

const PAGES = ['dashboard', 'market', 'trade', 'partners', 'readiness', 'meetings', 'itinerary', 'followup', 'culture'];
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
          const r = await page.evaluate(() => {
            const steps = (window.getJourneyProgress && window.getJourneyProgress().steps) || [];
            return {
              scrollW: document.documentElement.scrollWidth,
              text: document.querySelector('.page.active')?.innerText || '',
              // Home shows one next step once setup is done.
              homeNext: !!document.querySelector('#homeBoard .hm-next .hm-next-btn'),
              // The sidebar may only say "journey complete" when every step is done or optional.
              falseComplete: !steps.every(s => s.status === 'completed' || s.status === 'optional')
                && (document.getElementById('sidebarNext')?.innerText || '').includes(t('jg_complete_title'))
            };
          });
          checks++;
          const where = `${direction} ${width}px ${lang} ${name}`;
          if (r.scrollW > width) failures.push(`${where}: horizontal overflow (${r.scrollW}px)`);
          const leaked = [...new Set((r.text.match(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g) || []).filter(w => KEYS.has(w)))];
          if (leaked.length) failures.push(`${where}: raw i18n keys ${leaked.join(', ')}`);
          if (name === 'dashboard' && !r.homeNext) failures.push(`${where}: Home has no next-step card`);
          if (r.falseComplete) failures.push(`${where}: sidebar says the journey is complete while steps are open`);
        }
      }
      if (width > 980) {
        const collapsed = await page.evaluate(() => document.body.classList.contains('sidebar-collapsed'));
        if (collapsed) failures.push(`${direction} ${width}px: desktop sidebar collapsed itself while navigating`);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`browser gate: ${checks} page checks, ${failures.length} failure(s)`);
for (const f of failures) console.log('  FAIL ' + f);
process.exit(failures.length ? 1 : 0);
