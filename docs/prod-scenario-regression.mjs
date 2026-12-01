/**
 * Production A–D × Compact/Guided browser validation.
 * Usage: node docs/prod-scenario-regression.mjs [url]
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const BASE = process.argv[2] || process.env.TB_URL || 'https://tripbridge.vercel.app';
const OUT = 'docs/ai-usability-screenshots';
mkdirSync(OUT, { recursive: true });

const scenarios = [
  {
    id: 'A',
    contact: 'Klaus Weber', email: 'klaus@example.com', company: 'Berlin BrakeTech GmbH',
    homeCity: 'Berlin', home: 'german', biz: 'manufacturer', product: 'Brake pads',
    objective: /Find a distributor/i, targetCity: 'Jakarta',
    expectPersona: /Germany\s*·\s*Manufacturer/i,
    expectOrigin: 'Germany', expectTarget: 'Indonesia',
    expectGoods: /Germany\s*→\s*Indonesia/i
  },
  {
    id: 'B',
    contact: 'Siti Rahayu', email: 'siti@example.com', company: 'Bandung Filters',
    homeCity: 'Bandung', home: 'indonesian', biz: 'manufacturer', product: 'Oil filters',
    objective: /Find a distributor/i, targetCity: 'Hamburg',
    expectPersona: /Indonesia\s*·\s*Manufacturer/i,
    expectOrigin: 'Indonesia', expectTarget: 'Germany',
    expectGoods: /Indonesia\s*→\s*Germany/i
  },
  {
    id: 'C',
    contact: 'Budi Santoso', email: 'budi@example.com', company: 'Nusantara Auto Parts',
    homeCity: 'Jakarta', home: 'indonesian', biz: 'distributor', product: 'Brake pads',
    objective: /Find a manufacturer/i, targetCity: 'Stuttgart',
    expectPersona: /Indonesia\s*·\s*Distributor \/ Importer/i,
    expectOrigin: 'Indonesia', expectTarget: 'Germany',
    expectGoods: /Germany\s*→\s*Indonesia/i
  },
  {
    id: 'D',
    contact: 'Anna Müller', email: 'anna@example.com', company: 'Berlin Parts Wholesale GmbH',
    homeCity: 'Berlin', home: 'german', biz: 'wholesaler', product: 'Shock absorbers',
    objective: /Find a supplier/i, targetCity: 'Jakarta',
    expectPersona: /Germany\s*·\s*Wholesaler/i,
    expectOrigin: 'Germany', expectTarget: 'Indonesia',
    expectGoods: /Indonesia\s*→\s*Germany/i
  }
];

const results = [];
let failed = 0;
const consoleErrors = [];

function assert(cond, msg, row) {
  if (!cond) {
    failed++;
    row.errors.push(msg);
    console.error('FAIL', row.id, msg);
  }
}

async function fresh(page, tag) {
  await page.goto(`${BASE}/?prod=${encodeURIComponent(tag)}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?prod=${encodeURIComponent(tag)}-f`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForSelector('#onboarding.show', { timeout: 15000 });
}

async function onboard(page, cfg) {
  await page.fill('#onboardContactName', cfg.contact);
  await page.fill('#onboardContactEmail', cfg.email);
  await page.click('#onboardNext');
  await page.waitForTimeout(250);
  await page.fill('#onboardCompany', cfg.company);
  await page.fill('#onboardHomeCity', cfg.homeCity);
  await page.getByRole('button', {
    name: cfg.home === 'indonesian' ? 'Home country: Indonesia' : 'Home country: Germany'
  }).click();
  await page.waitForTimeout(120);
  const bizChips = [
    { id: 'manufacturer', re: /^Manufacturer$/ },
    { id: 'distributor', re: /Distributor \/ Importer/ },
    { id: 'wholesaler', re: /^Wholesaler$/ }
  ];
  for (const b of bizChips) {
    const chip = page.locator('#onboarding button.onboard-chip', { hasText: b.re });
    const selected = await chip.evaluate((el) => el.classList.contains('selected')).catch(() => false);
    const want = cfg.biz === b.id;
    if (want && !selected) await chip.click();
    if (!want && selected) await chip.click();
    await page.waitForTimeout(50);
  }
  const prod = page.locator('#onboarding button.onboard-chip', { hasText: cfg.product });
  if (!(await prod.evaluate((el) => el.classList.contains('selected')))) await prod.click();
  await page.click('#onboardNext');
  await page.waitForTimeout(300);
  await page.locator('#onboarding button.onboard-option').filter({ hasText: cfg.objective }).first().click();
  await page.locator('#onboardCity').selectOption({ label: cfg.targetCity });
  await page.click('#onboardNext');
  await page.waitForTimeout(900);
  await page.waitForSelector('#onboarding.show', { state: 'hidden', timeout: 10000 }).catch(() => {});
}

const browser = await chromium.launch({ headless: true });

for (const s of scenarios) {
  for (const profile of ['de_compact', 'id_guided']) {
    const row = { id: `${s.id}-${profile}`, errors: [], checks: {} };
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => consoleErrors.push(`${row.id}: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${row.id}: ${msg.text()}`);
    });
    const netFails = [];
    page.on('response', (res) => {
      if (res.status() >= 400 && /\.(js|css)(\?|$)/i.test(res.url())) {
        netFails.push(`${res.status()} ${res.url()}`);
      }
    });

    try {
      await fresh(page, row.id);
      await page.selectOption('#presentationSelect', profile);
      await onboard(page, s);

      const assets = await page.evaluate(() => ({
        scripts: [...document.querySelectorAll('script[src]')].map((el) => el.getAttribute('src')),
        presentation: !!window.TBPresentation,
        companies: Array.isArray(window.companies) ? window.companies.length : 0,
        research: Array.isArray(window.companies)
          ? window.companies.filter((c) => c && (c.directory === 'research' || c.fictional === false)).length
          : 0,
        market: !!window.TBMarketData,
        trade: !!window.TBTradeData,
        caseEngine: !!window.TBCase
      }));
      row.checks.assets = assets;
      assert(assets.scripts.some((x) => (x || '').includes('presentation.js')), 'presentation.js loaded', row);
      assert(assets.scripts.some((x) => (x || '').includes('companies-data.js')), 'companies-data.js loaded', row);
      assert(assets.presentation, 'TBPresentation present', row);
      assert(assets.companies > 0, 'companies array populated', row);
      assert(assets.research > 0, 'research companies present', row);
      assert(assets.market && assets.trade && assets.caseEngine, 'core data modules present', row);
      assert(!netFails.length, `asset network fails: ${netFails.join('; ')}`, row);

      const persona = (await page.locator('#casePersona').innerText()).trim();
      row.checks.persona = persona;
      assert(s.expectPersona.test(persona), `persona ${persona}`, row);

      const corridor = await page.evaluate(() => {
        const store = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
        const c = (store.cases || []).find((x) => x.id === store.activeCaseId) || (store.cases || [])[0];
        return c && window.TBCase ? window.TBCase.resolveCaseTradeContext(c) : null;
      });
      row.checks.corridor = corridor;
      assert(corridor?.homeCountry === s.expectOrigin, `origin ${s.expectOrigin}`, row);
      assert(corridor?.targetPartnerCountry === s.expectTarget, `target ${s.expectTarget}`, row);
      assert(s.expectGoods.test(corridor?.goodsFlowLabel || ''), `goods ${corridor?.goodsFlowLabel}`, row);

      const modules = ['market', 'trade', 'partners', 'readiness', 'meetings', 'itinerary', 'followup', 'dashboard'];
      const moduleOk = {};
      for (const m of modules) {
        await page.evaluate((id) => window.go(id), m);
        await page.waitForTimeout(280);
        moduleOk[m] = await page.evaluate((id) => {
          const pageEl = document.getElementById(id);
          const step = document.querySelector('#journeyGuide .journey-step.is-viewing, #journeyGuide .journey-step');
          return !!(pageEl && pageEl.classList.contains('active') && step);
        }, m);
        assert(moduleOk[m], `module ${m}`, row);
      }
      row.checks.modules = moduleOk;

      await page.evaluate(() => window.go('trade'));
      await page.waitForTimeout(500);
      const tradeText = await page.locator('#tradeWorkspace').innerText();
      row.checks.tradeHasExplain = /View explanation|Erklärung|Lihat penjelasan/i.test(tradeText);
      row.checks.cepaNotInForce = /not (yet )?in force|signed|belum|noch nicht/i.test(tradeText)
        || await page.evaluate(() => window.TBTradeData?.CEPA?.status === 'signed_not_in_force');
      assert(row.checks.tradeHasExplain || profile === 'id_guided', 'trade explanations discoverable', row);
      assert(row.checks.cepaNotInForce, 'CEPA not treated as in force', row);

      await page.evaluate(() => window.go('partners'));
      await page.waitForTimeout(500);
      const partnerSnap = await page.evaluate(() => ({
        cards: document.querySelectorAll('#companyGrid .companycard, #companyGrid .card').length,
        notice: (document.getElementById('partnersNotice')?.innerText || '').slice(0, 200),
        gridText: (document.getElementById('companyGrid')?.innerText || '').slice(0, 400)
      }));
      row.checks.partners = partnerSnap;
      assert(partnerSnap.cards > 0 || /partner|distributor|manufacturer|supplier|fictional|research/i.test(partnerSnap.gridText + partnerSnap.notice), 'partners visible', row);

      // shortlist → communication for C especially, but try for all
      const shortBtn = page.locator('#companyGrid button', { hasText: /Shortlist partner/i }).first();
      if (await shortBtn.count()) {
        await shortBtn.click();
        await page.waitForTimeout(300);
      }
      await page.evaluate(() => window.go('meetings'));
      await page.waitForTimeout(450);
      const comms = await page.locator('#meetings').innerText();
      row.checks.commsSim = /simulated|POC|not delivered/i.test(comms);
      assert(row.checks.commsSim, 'communication simulation notice', row);

      const pres = await page.evaluate(() => ({
        value: document.getElementById('presentationSelect')?.value,
        company: JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}').cases?.find(
          (c) => c.id === JSON.parse(localStorage.getItem('tripbridge-poc-v2')).activeCaseId
        )?.companyName
      }));
      await page.evaluate(() => window.setLang && window.setLang('de'));
      await page.waitForTimeout(200);
      const afterLang = await page.evaluate(() => ({
        value: document.getElementById('presentationSelect')?.value,
        company: JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}').cases?.find(
          (c) => c.id === JSON.parse(localStorage.getItem('tripbridge-poc-v2')).activeCaseId
        )?.companyName
      }));
      assert(pres.value === profile && afterLang.value === profile, 'presentation independent of language', row);
      assert(afterLang.company === s.company, 'case survived language switch', row);

      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      const afterRefresh = await page.evaluate(() => {
        const store = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
        const c = (store.cases || []).find((x) => x.id === store.activeCaseId);
        return {
          company: c?.companyName,
          profile: document.getElementById('presentationSelect')?.value,
          persona: document.getElementById('casePersona')?.textContent?.trim()
        };
      });
      assert(afterRefresh.company === s.company, 'case survived refresh', row);
      assert(afterRefresh.profile === profile, 'presentation survived refresh', row);

      if (s.id === 'A' && profile === 'de_compact') {
        await page.screenshot({ path: join(OUT, 'prod-A-compact-desktop.png'), fullPage: false });
      }
      if (s.id === 'B' && profile === 'id_guided') {
        await page.screenshot({ path: join(OUT, 'prod-B-guided-desktop.png'), fullPage: false });
      }
    } catch (e) {
      assert(false, e.message || String(e), row);
    }

    results.push(row);
    console.log(row.errors.length ? `FAIL ${row.id}` : `OK ${row.id}`);
    await ctx.close();
  }
}

// Responsive spot-check on production (scenario A compact)
{
  const row = { id: 'responsive-A', errors: [], checks: {} };
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  try {
    await fresh(page, 'resp-A');
    await page.selectOption('#presentationSelect', 'de_compact');
    await onboard(page, scenarios[0]);
    for (const vp of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 }
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      if (vp.width <= 980) {
        await page.click('#mobilemenu');
        await page.waitForTimeout(200);
      }
      await page.evaluate(() => window.go('meetings'));
      await page.waitForTimeout(300);
      const ok = await page.evaluate(() => {
        const step = document.querySelector('#journeyGuide .journey-step[data-journey="meetings"], #journeyGuide .journey-step.is-viewing');
        const scroll = document.querySelector('.sidebar-scroll');
        if (!step || !scroll) return false;
        const er = step.getBoundingClientRect();
        const sr = scroll.getBoundingClientRect();
        return er.top >= sr.top - 8 && er.bottom <= sr.bottom + 8;
      });
      row.checks[vp.name] = ok;
      assert(ok, `Communication visible at ${vp.name}`, row);
      await page.screenshot({ path: join(OUT, `prod-responsive-${vp.name}.png`), fullPage: false });
      if (vp.width <= 980) await page.evaluate(() => window.closeSidebar && window.closeSidebar());
    }
  } catch (e) {
    assert(false, e.message || String(e), row);
  }
  results.push(row);
  console.log(row.errors.length ? `FAIL ${row.id}` : `OK ${row.id}`);
  await ctx.close();
}

await browser.close();

const summary = {
  base: BASE,
  failed,
  passed: results.filter((r) => !r.errors.length).length,
  total: results.length,
  consoleErrors: [...new Set(consoleErrors)].slice(0, 50),
  results
};
writeFileSync('docs/prod-scenario-regression.json', JSON.stringify(summary, null, 2));
console.log(JSON.stringify({
  base: BASE,
  failed,
  passed: summary.passed,
  total: summary.total,
  consoleErrors: summary.consoleErrors.length
}, null, 2));
process.exit(failed ? 1 : 0);
