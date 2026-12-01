/**
 * Final UX polish regression: persona label, sidebar reachability, Compact/Guided labels,
 * presentation independence, case persistence, Trade explanation discoverability.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/ai-usability-screenshots';
mkdirSync(OUT, { recursive: true });

const scenarios = [
  {
    id: 'A',
    contact: 'Klaus Weber', email: 'klaus@example.com', company: 'Berlin BrakeTech GmbH',
    homeCity: 'Berlin', home: 'german', biz: 'manufacturer', product: 'Brake pads',
    objective: /Find a distributor/i, targetCity: 'Jakarta',
    expectPersona: /Germany\s*·\s*Manufacturer/i,
    expectOrigin: 'Germany', expectTarget: 'Indonesia'
  },
  {
    id: 'B',
    contact: 'Siti Rahayu', email: 'siti@example.com', company: 'Bandung Filters',
    homeCity: 'Bandung', home: 'indonesian', biz: 'manufacturer', product: 'Oil filters',
    objective: /Find a distributor/i, targetCity: 'Hamburg',
    expectPersona: /Indonesia\s*·\s*Manufacturer/i,
    expectOrigin: 'Indonesia', expectTarget: 'Germany'
  },
  {
    id: 'C',
    contact: 'Budi Santoso', email: 'budi@example.com', company: 'Nusantara Auto Parts',
    homeCity: 'Jakarta', home: 'indonesian', biz: 'distributor', product: 'Brake pads',
    objective: /Find a manufacturer/i, targetCity: 'Stuttgart',
    expectPersona: /Indonesia\s*·\s*Distributor \/ Importer/i,
    expectOrigin: 'Indonesia', expectTarget: 'Germany'
  },
  {
    id: 'D',
    contact: 'Anna Müller', email: 'anna@example.com', company: 'Berlin Parts Wholesale GmbH',
    homeCity: 'Berlin', home: 'german', biz: 'wholesaler', product: 'Shock absorbers',
    objective: /Find a supplier/i, targetCity: 'Jakarta',
    expectPersona: /Germany\s*·\s*Wholesaler/i,
    expectOrigin: 'Germany', expectTarget: 'Indonesia'
  }
];

const viewports = [
  { name: 'desk-1440', width: 1440, height: 900 },
  { name: 'desk-1280', width: 1280, height: 720 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'phone-390', width: 390, height: 844 }
];

const results = [];
let failed = 0;

function assert(cond, msg, row) {
  if (!cond) {
    failed++;
    row.errors.push(msg);
    console.error('FAIL', row.id, msg);
  }
}

async function fresh(page, tag) {
  await page.goto(`${BASE}/?fx=${tag}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?fx=${tag}-f`);
  await page.waitForSelector('#onboarding.show', { timeout: 10000 });
}

async function onboard(page, cfg) {
  await page.fill('#onboardContactName', cfg.contact);
  await page.fill('#onboardContactEmail', cfg.email);
  await page.click('#onboardNext');
  await page.waitForTimeout(200);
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
    await page.waitForTimeout(60);
  }
  const prod = page.locator('#onboarding button.onboard-chip', { hasText: cfg.product });
  if (!(await prod.evaluate((el) => el.classList.contains('selected')))) await prod.click();
  await page.click('#onboardNext');
  await page.waitForTimeout(300);
  await page.locator('#onboarding button.onboard-option').filter({ hasText: cfg.objective }).first().click();
  await page.locator('#onboardCity').selectOption({ label: cfg.targetCity });
  await page.click('#onboardNext');
  await page.waitForTimeout(700);
  await page.waitForSelector('#onboarding.show', { state: 'hidden', timeout: 8000 }).catch(() => {});
}

async function navReachability(page) {
  const pages = ['market', 'trade', 'partners', 'readiness', 'meetings', 'itinerary', 'followup', 'dashboard'];
  const out = {};
  for (const p of pages) {
    await page.evaluate((pageId) => window.go(pageId), p);
    await page.waitForTimeout(280);
    out[p] = await page.evaluate((pageId) => {
      const scroll = document.querySelector('.sidebar-scroll');
      const step = document.querySelector(`#journeyGuide .journey-step[data-journey="${pageId === 'meetings' ? 'meetings' : pageId === 'itinerary' ? 'itinerary' : pageId}"]`)
        || document.querySelector('#journeyGuide .journey-step.is-viewing');
      if (!scroll || !step) return { ok: false, reason: 'missing' };
      const er = step.getBoundingClientRect();
      const sr = scroll.getBoundingClientRect();
      const visible = er.top >= sr.top - 4 && er.bottom <= sr.bottom + 4;
      return {
        ok: visible,
        text: (step.innerText || '').replace(/\s+/g, ' ').slice(0, 60),
        hasMore: scroll.classList.contains('has-more-below'),
        continuePinned: !!document.querySelector('.sidebar-foot #sidebarNext, .sidebar-foot .journey-next')
      };
    }, p);
  }
  return out;
}

const browser = await chromium.launch({ headless: true });
const consoleErrors = [];

for (const s of scenarios) {
  for (const profile of ['de_compact', 'id_guided']) {
    const row = { id: `${s.id}-${profile}`, errors: [], checks: {} };
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (e) => consoleErrors.push(`${row.id}: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${row.id}: ${msg.text()}`);
    });

    try {
      await fresh(page, row.id);
      await page.selectOption('#presentationSelect', profile);
      await onboard(page, s);

      const persona = (await page.locator('#casePersona').innerText()).trim();
      row.checks.persona = persona;
      assert(s.expectPersona.test(persona), `persona expected ${s.expectPersona} got "${persona}"`, row);
      assert(!/German automotive SME|Indonesian automotive SME/i.test(persona), 'legacy SME persona leaked', row);

      const corridor = await page.evaluate(() => {
        const store = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
        const c = (store.cases || []).find((x) => x.id === store.activeCaseId) || (store.cases || [])[0];
        return (c && window.TBCase && window.TBCase.resolveCaseTradeContext(c)) || null;
      });
      row.checks.corridor = corridor;
      assert(corridor && corridor.homeCountry === s.expectOrigin, `origin ${s.expectOrigin}`, row);
      assert(corridor && corridor.targetPartnerCountry === s.expectTarget, `target ${s.expectTarget}`, row);

      const pres = await page.evaluate(() => ({
        value: document.getElementById('presentationSelect')?.value,
        label: document.getElementById('presentationSelect')?.selectedOptions?.[0]?.text,
        hint: document.getElementById('presentationHint')?.textContent?.trim()
      }));
      row.checks.presentation = pres;
      assert(pres.value === profile, `profile id ${profile}`, row);
      assert(/^(Compact|Guided|Kompakt|Geführt|Ringkas|Terpandu)$/i.test(pres.label || ''), `short label got "${pres.label}"`, row);

      await page.evaluate(() => window.setLang && window.setLang('de'));
      await page.waitForTimeout(200);
      const afterLang = await page.evaluate(() => ({
        profile: document.getElementById('presentationSelect')?.value,
        persona: document.getElementById('casePersona')?.textContent?.trim(),
        company: window.activeCase && window.activeCase()?.companyName
      }));
      assert(afterLang.profile === profile, 'presentation independent of language', row);
      assert(afterLang.company === s.company, 'case company survived language switch', row);
      await page.evaluate(() => window.setLang && window.setLang('en'));
      await page.waitForTimeout(150);

      await page.evaluate((p) => window.go(p), 'trade');
      await page.waitForTimeout(400);
      const tradeExplain = await page.locator('#tradeWorkspace details.tp-detail summary').first().textContent().catch(() => '');
      row.checks.tradeExplain = (tradeExplain || '').trim();
      assert(/View explanation|Erklärung anzeigen|Lihat penjelasan/i.test(row.checks.tradeExplain), 'trade explain label', row);

      const reach = await navReachability(page);
      row.checks.nav = reach;
      for (const [k, v] of Object.entries(reach)) {
        assert(v.ok, `nav ${k} not visible after go()`, row);
      }

      await page.reload();
      await page.waitForTimeout(600);
      const afterRefresh = await page.evaluate(() => ({
        company: window.activeCase && window.activeCase()?.companyName,
        persona: document.getElementById('casePersona')?.textContent?.trim(),
        profile: document.getElementById('presentationSelect')?.value
      }));
      assert(afterRefresh.company === s.company, 'case survived refresh', row);
      assert(afterRefresh.profile === profile, 'presentation survived refresh', row);
      assert(s.expectPersona.test(afterRefresh.persona || ''), `persona after refresh "${afterRefresh.persona}"`, row);

      if (s.id === 'B' && profile === 'de_compact') {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.screenshot({ path: join(OUT, 'final-ux-desktop-1440.png'), fullPage: false });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(200);
        await page.screenshot({ path: join(OUT, 'final-ux-mobile-390.png'), fullPage: false });
        await page.setViewportSize({ width: 1440, height: 900 });
      }
    } catch (e) {
      assert(false, e.message || String(e), row);
    }

    results.push(row);
    await page.close();
  }
}

// Viewport sweep on scenario B compact
{
  const page = await browser.newPage();
  page.on('pageerror', (e) => consoleErrors.push(`viewport: ${e.message}`));
  await fresh(page, 'vp-B');
  await page.evaluate(() => localStorage.setItem('tripbridge-presentation-profile', 'de_compact'));
  await page.reload();
  await page.waitForSelector('#onboarding.show');
  await onboard(page, scenarios[1]);
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    if (vp.width <= 980) {
      await page.click('#mobilemenu');
      await page.waitForTimeout(200);
    }
    await page.evaluate(() => window.go('meetings'));
    await page.waitForTimeout(350);
    const snap = await page.evaluate(() => {
      const scroll = document.querySelector('.sidebar-scroll');
      const step = document.querySelector('#journeyGuide .journey-step[data-journey="meetings"], #journeyGuide .journey-step.is-viewing');
      const foot = document.querySelector('.sidebar-foot');
      if (!scroll || !step) return { ok: false };
      const er = step.getBoundingClientRect();
      const sr = scroll.getBoundingClientRect();
      const fr = foot?.getBoundingClientRect();
      return {
        ok: er.top >= sr.top - 6 && er.bottom <= sr.bottom + 6,
        overlap: fr ? !(er.bottom <= fr.top + 2 || er.top >= fr.bottom - 2) : false,
        continueVisible: !!(foot && foot.getBoundingClientRect().height > 0)
      };
    });
    const row = { id: `viewport-${vp.name}`, errors: [], checks: snap };
    assert(snap.ok, `Communication visible at ${vp.name}`, row);
    assert(!snap.overlap, `nav/footer overlap at ${vp.name}`, row);
    assert(snap.continueVisible, `continue pinned at ${vp.name}`, row);
    results.push(row);
    await page.screenshot({ path: join(OUT, `final-ux-${vp.name}.png`), fullPage: false });
    if (vp.width <= 980) await page.evaluate(() => window.closeSidebar && window.closeSidebar());
  }
  // 200% zoom approximation via CDP
  const client = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await page.evaluate(() => window.go('meetings'));
  await page.waitForTimeout(400);
  const zoom = await page.evaluate(() => {
    const scroll = document.querySelector('.sidebar-scroll');
    const step = document.querySelector('#journeyGuide .journey-step.is-viewing, #journeyGuide .journey-step[data-journey="meetings"]');
    if (!scroll || !step) return { ok: false };
    const er = step.getBoundingClientRect();
    const sr = scroll.getBoundingClientRect();
    return { ok: er.top >= sr.top - 8 && er.bottom <= sr.bottom + 8 };
  });
  const zrow = { id: 'zoom-200', errors: [], checks: zoom };
  assert(zoom.ok, 'Communication visible at 200% zoom', zrow);
  results.push(zrow);
  await page.screenshot({ path: join(OUT, 'final-ux-zoom-200.png'), fullPage: false });
  await page.close();
}

await browser.close();

const summary = {
  failed,
  passed: results.filter((r) => !r.errors.length).length,
  total: results.length,
  consoleErrors: [...new Set(consoleErrors)].slice(0, 40),
  results
};
writeFileSync('docs/final-ux-polish-regression.json', JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ failed, passed: summary.passed, total: summary.total, consoleErrors: summary.consoleErrors.length }, null, 2));
process.exit(failed ? 1 : 0);
