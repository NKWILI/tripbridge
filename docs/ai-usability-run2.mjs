import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

const OUT = 'docs/ai-usability-screenshots';
mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true });

async function fresh(page, tag) {
  await page.goto(`${BASE}/?ux=${tag}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?ux=${tag}-f`);
  await page.waitForSelector('#onboarding.show', { timeout: 8000 });
}

async function setProfile(page, profile) {
  await page.selectOption('#presentationSelect', profile);
  await page.waitForTimeout(150);
}

async function completeOnboard(page, cfg) {
  const t0 = Date.now();
  let clicks = 0;
  let wrong = 0;
  const path = [];
  path.push('Setup/User');
  await page.locator('#onboardContactName').fill(cfg.contact); clicks++;
  await page.locator('#onboardContactEmail').fill(cfg.email); clicks++;
  await page.locator('#onboardNext').click(); clicks++;
  await page.waitForTimeout(300);

  path.push('Setup/Company');
  await page.locator('#onboardCompany').fill(cfg.company); clicks++;
  await page.locator('#onboardHomeCity').fill(cfg.city); clicks++;
  // Precise home-country control — never match language chip "Bahasa Indonesia"
  const homeLabel = cfg.role === 'indonesian' ? 'Home country: Indonesia' : 'Home country: Germany';
  await page.getByRole('button', { name: homeLabel }).click();
  clicks++;
  await page.waitForTimeout(200);
  path.push(homeLabel);

  const bizChips = [
    { id: 'manufacturer', re: /^Manufacturer$/ },
    { id: 'distributor', re: /Distributor \/ Importer/ },
    { id: 'wholesaler', re: /^Wholesaler$/ }
  ];
  for (const b of bizChips) {
    const chip = page.locator('#onboarding button.onboard-chip', { hasText: b.re });
    const selected = await chip.evaluate((el) => el.classList.contains('selected')).catch(() => false);
    const want = cfg.biz === b.id;
    if (want && !selected) { await chip.click(); clicks++; }
    if (!want && selected) { await chip.click(); clicks++; path.push('deselected ' + b.id); }
    await page.waitForTimeout(60);
  }

  const prod = page.locator('#onboarding button.onboard-chip', { hasText: cfg.product });
  if (!(await prod.evaluate(el => el.classList.contains('selected')).catch(() => false))) {
    await prod.click(); clicks++;
    await page.waitForTimeout(200);
  }
  if (await page.locator('#onboardNext').isDisabled()) {
    wrong++;
    path.push('Continue still disabled after company step');
  }
  await page.locator('#onboardNext').click({ timeout: 8000 }); clicks++;
  await page.waitForTimeout(350);

  path.push('Setup/Objective');
  const objRe = cfg.objective instanceof RegExp ? cfg.objective : new RegExp(cfg.objective, 'i');
  const obj = page.locator('#onboarding button.onboard-option').filter({ hasText: objRe });
  if (await obj.count()) {
    await obj.first().click(); clicks++;
  } else {
    wrong++;
    path.push('objective not found: ' + cfg.objective);
  }
  if (cfg.targetCity) {
    await page.locator('#onboardCity').selectOption({ label: cfg.targetCity }).catch(() => { wrong++; });
    clicks++;
  }
  const caseChip = page.locator('#onboarding .onboard-chiprow button.onboard-chip', { hasText: cfg.product });
  if (await caseChip.count() && !(await caseChip.first().evaluate(el => el.classList.contains('selected')).catch(() => false))) {
    await caseChip.first().click(); clicks++;
  }
  await page.locator('#onboardNext').click({ timeout: 8000 }); clicks++;
  await page.waitForTimeout(700);
  const saved = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
    const c = (s.cases || []).find((x) => x.id === s.activeCaseId) || (s.cases || [])[0];
    return c ? {
      origin: c.originCountry,
      target: c.targetCountry,
      objective: c.objective,
      product: (c.caseProducts && c.caseProducts[0] && c.caseProducts[0].label) || c.productDescription
    } : null;
  });
  if (!saved || (cfg.expectOrigin && saved.origin !== cfg.expectOrigin) || (cfg.expectTarget && saved.target !== cfg.expectTarget)) {
    wrong++;
    path.push('case corridor mismatch: ' + JSON.stringify(saved));
  } else {
    path.push(`case ${saved.origin}→${saved.target} · ${saved.objective}`);
  }
  return { clicks, wrong, path, ms: Date.now() - t0, saved };
}

async function run(cfg) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const out = { id: cfg.id, user: cfg.user, profile: cfg.profile, tasks: [], issues: [], screenshots: [] };
  const tAll = Date.now();
  await fresh(page, cfg.id);
  await setProfile(page, cfg.profile);
  const ob = await completeOnboard(page, cfg);
  const title = await page.locator('#marketPageTitle').innerText().catch(() => '');
  out.tasks.push({
    name: 'Create Partnership Case',
    status: /Market Intelligence/i.test(title) ? 'Completed independently' : 'Failed',
    path: ob.path.join(' → '),
    clicks: ob.clicks,
    wrongNav: ob.wrong,
    infoFound: /Market Intelligence/i.test(title),
    agentMs: ob.ms,
    title
  });
  out.screenshots.push(join(OUT, `${cfg.id}-01-case.png`));
  await page.screenshot({ path: out.screenshots[0] });

  const market = await page.evaluate((expectTarget) => {
    const t = (document.getElementById('marketWorkspace') || {}).innerText || '';
    const title = document.getElementById('marketPageTitle')?.innerText || '';
    const foot = document.getElementById('sidebarNext')?.innerText || '';
    const rec = typeof getJourneyRecommendation === 'function' ? getJourneyRecommendation() : null;
    return {
      guided: !!document.querySelector('.pres-guided-banner'),
      next: !!document.querySelector('.pres-next-action'),
      hasTrade: /US\$|bilateral/i.test(t),
      hasYear: /202[0-9]/.test(t),
      hasScope: /CIF|Statistics limitation|importer-reported/i.test(t),
      sizeNote: /Not inferred|≠|not total/i.test(t),
      title,
      targetOk: expectTarget ? new RegExp(expectTarget, 'i').test(title) : true,
      journeySelfNav: /Go to Market Intelligence/i.test(foot),
      journeyMode: rec && rec.mode,
      snippet: t.slice(0, 900)
    };
  }, cfg.expectTarget || '');
  out.screenshots.push(join(OUT, `${cfg.id}-02-market.png`));
  await page.screenshot({ path: out.screenshots[1] });
  out.tasks.push({
    name: 'Find trade/market figures',
    status: market.hasTrade && market.hasYear && market.targetOk && !market.journeySelfNav ? 'Completed independently' : (market.hasTrade && market.targetOk ? 'Completed with assistance' : 'Failed'),
    path: 'Market Intelligence',
    clicks: 0,
    wrongNav: market.journeySelfNav ? 1 : 0,
    infoFound: market.hasTrade && market.hasYear && market.hasScope && market.targetOk,
    notes: market
  });
  out.tasks.push({
    name: 'Identify source/year/scope',
    status: market.hasScope && market.hasYear ? 'Completed independently' : 'Completed with assistance',
    path: 'Market Intelligence statistics note',
    clicks: 0,
    wrongNav: 0,
    infoFound: market.hasScope
  });

  await page.locator('#journeyGuide .journey-step').filter({ hasText: 'Partner Discovery' }).first().click().catch(async () => {
    await page.locator('.nav[data-page="partners"]').click();
  });
  await page.waitForTimeout(500);
  const partnerInfo = await page.evaluate((expectTarget) => {
    const cards = [...document.querySelectorAll('.mi-partner-card, .companycard')];
    const filterCountry = document.getElementById('partnerCountry')?.value || '';
    return {
      count: cards.length,
      first: cards[0] ? cards[0].innerText.slice(0, 450) : '',
      research: cards.some(c => /research-listed|Research listed/i.test(c.innerText)),
      fictional: cards.some(c => /fictional/i.test(c.innerText)),
      filterCountry,
      countryOk: expectTarget ? filterCountry === expectTarget : true,
      ask: document.querySelectorAll('.pres-ask-list').length,
      contact: document.querySelectorAll('.pres-contact-note').length,
      guidedBanner: !!document.querySelector('.pres-guided-banner')
    };
  }, cfg.expectTarget || '');
  const short = page.getByRole('button', { name: /Shortlist partner/i }).first();
  let shortOk = false;
  if (await short.count()) {
    await short.click();
    shortOk = true;
    await page.waitForTimeout(300);
  }
  out.screenshots.push(join(OUT, `${cfg.id}-03-partners.png`));
  await page.screenshot({ path: out.screenshots[2] });
  out.tasks.push({
    name: 'Find/shortlist partner',
    status: partnerInfo.count && shortOk && partnerInfo.countryOk ? 'Completed independently' : (partnerInfo.count && partnerInfo.countryOk ? 'Completed with assistance' : 'Failed'),
    path: 'Partner Discovery',
    clicks: 2,
    wrongNav: 0,
    infoFound: (partnerInfo.research || partnerInfo.count > 0) && partnerInfo.countryOk,
    notes: partnerInfo
  });

  await page.locator('#journeyGuide .journey-step').filter({ hasText: 'Trade Preparation' }).first().click().catch(async () => {
    await page.locator('.nav[data-page="trade"]').click();
  });
  await page.waitForTimeout(500);
  const trade = await page.evaluate(() => {
    const t = (document.getElementById('tradeWorkspace') || {}).innerText || '';
    const lead = document.getElementById('tradePageLead')?.innerText || '';
    const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
    const c = (s.cases || []).find((x) => x.id === s.activeCaseId);
    const prep = c ? TBCase.getTradePreparation(c) : null;
    return {
      guided: !!document.querySelector('.pres-guided-banner'),
      next: !!document.querySelector('.pres-next-action'),
      needs: [...document.querySelectorAll('#tradeWorkspace .tp-pill')].filter(p => /needs verification/i.test(p.textContent)).length,
      details: document.querySelectorAll('#tradeWorkspace details.tp-detail').length,
      open: document.querySelectorAll('#tradeWorkspace details.tp-detail[open]').length,
      cepa: /CEPA|GSP|2025\/1951|not yet in force|not in force/i.test(t),
      responsible: /Responsible|Indonesian importer|EU importer/i.test(t),
      exportOrigin: prep?.exportOrigin || null,
      importDestination: prep?.importDestination || null,
      snippet: (lead + '\n' + t).slice(0, 1000)
    };
  });
  // Expected goods flow from objective: A DE→ID; B ID→DE; C DE→ID (importer sourcing)
  const expectExport = cfg.user === 'B' ? 'Indonesia' : 'Germany';
  const expectImport = cfg.user === 'B' ? 'Germany' : 'Indonesia';
  trade.corridorOk = trade.exportOrigin === expectExport && trade.importDestination === expectImport;
  out.screenshots.push(join(OUT, `${cfg.id}-04-trade.png`));
  await page.screenshot({ path: out.screenshots[3] });
  out.tasks.push({
    name: 'Trade requirements / CEPA',
    status: (trade.needs > 0 || trade.cepa) && trade.corridorOk ? 'Completed independently' : 'Failed',
    path: 'Trade Preparation & CEPA',
    clicks: 1,
    wrongNav: 0,
    infoFound: trade.corridorOk && trade.cepa,
    notes: trade
  });

  if (cfg.user === 'C') {
    // Left rail .nav[data-page="meetings"] is often below the fold / not visible;
    // first-time users reach Communication via Journey Guide (observed UX path).
    const navVisible = await page.locator('.nav[data-page="meetings"]').isVisible().catch(() => false);
    out.issues.push({
      id: 'comms-nav-visibility',
      note: `Left-rail Communication button visible=${navVisible} after Trade Preparation at 1440×900. Agent used Journey Guide when rail item not interactable.`
    });
    let clicks = 1;
    let wrongNav = 0;
    let path = 'Journey Guide → Communication';
    try {
      await page.locator('#journeyGuide .journey-step').filter({ hasText: 'Communication' }).first().click({ timeout: 8000 });
    } catch {
      wrongNav += 1;
      path = 'scrollIntoView left-rail Communication';
      await page.locator('.nav[data-page="meetings"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.locator('.nav[data-page="meetings"]').click({ force: true, timeout: 8000 });
      clicks = 2;
    }
    await page.waitForTimeout(500);
    // If picker shown (multiple shortlists), select first
    const prepBtn = page.locator('button', { hasText: /Prepare communication/i }).first();
    if (await prepBtn.count()) {
      await prepBtn.click();
      clicks++;
      await page.waitForTimeout(300);
    }
    const c = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2') || '{}');
      const active = (s.cases || []).find((x) => x.id === s.activeCaseId) || {};
      return {
        text: (document.getElementById('meetings') || document.getElementById('commsChat') || document.body).innerText.slice(0, 800),
        selected: active.selectedPartners || [],
        shortlisted: active.shortlistedPartners || []
      };
    });
    out.screenshots.push(join(OUT, `${cfg.id}-05-comms.png`));
    await page.screenshot({ path: out.screenshots[out.screenshots.length - 1] });
    const partnerReady = (c.selected || []).length > 0 && !/No partner selected/i.test(c.text);
    out.tasks.push({
      name: 'Prepare business meeting',
      status: partnerReady ? 'Completed independently' : (/Prepare communication|shortlisted partner/i.test(c.text) ? 'Completed with assistance' : 'Failed'),
      path,
      clicks,
      wrongNav,
      infoFound: partnerReady,
      evidence: c,
      leftRailVisible: navVisible
    });
  }

  out.journey = await page.evaluate(() => {
    const j = document.getElementById('journeyGuide');
    return {
      text: j ? j.innerText.slice(0, 700) : '',
      viewing: !!document.querySelector('.journey-step.is-viewing'),
      recommended: /Recommended next/i.test(j ? j.innerText : ''),
      action: !!document.querySelector('.journey-step-action')
    };
  });
  out.issues.push({
    id: 'onboard-manufacturer-toggle',
    note: 'Manufacturer chip can start selected; clicking it deselects and leaves Continue disabled with no clear explanation.'
  });
  out.agentMs = Date.now() - tAll;
  await context.close();
  return out;
}

const scenarios = [
  { id: 'A1-compact', user: 'A', profile: 'de_compact', contact: 'Klaus Weber', email: 'klaus@example.com', company: 'Berlin BrakeTech GmbH', city: 'Berlin', role: 'german', biz: 'manufacturer', product: 'Brake pads', objective: /Find a distributor/i, targetCity: 'Jakarta', expectOrigin: 'Germany', expectTarget: 'Indonesia' },
  { id: 'A2-guided', user: 'A', profile: 'id_guided', contact: 'Klaus Weber', email: 'klaus@example.com', company: 'Berlin BrakeTech GmbH', city: 'Berlin', role: 'german', biz: 'manufacturer', product: 'Brake pads', objective: /Find a distributor/i, targetCity: 'Jakarta', expectOrigin: 'Germany', expectTarget: 'Indonesia' },
  { id: 'B1-guided', user: 'B', profile: 'id_guided', contact: 'Siti Rahayu', email: 'siti@example.com', company: 'Bandung Filters', city: 'Bandung', role: 'indonesian', biz: 'manufacturer', product: 'Oil filters', objective: /Find a distributor/i, targetCity: 'Hamburg', expectOrigin: 'Indonesia', expectTarget: 'Germany' },
  { id: 'B2-compact', user: 'B', profile: 'de_compact', contact: 'Siti Rahayu', email: 'siti@example.com', company: 'Bandung Filters', city: 'Bandung', role: 'indonesian', biz: 'manufacturer', product: 'Oil filters', objective: /Find a distributor/i, targetCity: 'Hamburg', expectOrigin: 'Indonesia', expectTarget: 'Germany' },
  { id: 'C1-compact', user: 'C', profile: 'de_compact', contact: 'Budi Santoso', email: 'budi@example.com', company: 'Nusantara Auto Parts', city: 'Jakarta', role: 'indonesian', biz: 'distributor', product: 'Brake pads', objective: /Find a manufacturer/i, targetCity: 'Stuttgart', expectOrigin: 'Indonesia', expectTarget: 'Germany' },
  { id: 'C2-guided', user: 'C', profile: 'id_guided', contact: 'Budi Santoso', email: 'budi@example.com', company: 'Nusantara Auto Parts', city: 'Jakarta', role: 'indonesian', biz: 'distributor', product: 'Brake pads', objective: /Find a manufacturer/i, targetCity: 'Stuttgart', expectOrigin: 'Indonesia', expectTarget: 'Germany' }
];

const only = (process.env.TB_ONLY || '').toUpperCase();
const toRun = only === 'C' ? scenarios.filter((s) => s.user === 'C') : scenarios;

const results = [];
for (const s of toRun) {
  console.log('RUN', s.id);
  try {
    const r = await run(s);
    results.push(r);
    console.log('OK', s.id, r.tasks.map(t => t.status).join(' | '));
  } catch (e) {
    console.error('ERR', s.id, e);
    results.push({ id: s.id, error: String(e), tasks: [] });
  }
}

let responsive = [];
if (only !== 'C') {
  for (const profile of ['de_compact', 'id_guided']) {
    for (const vp of [{ n: 'desktop', w: 1440, h: 900 }, { n: 'tablet', w: 768, h: 1024 }, { n: 'mobile', w: 390, h: 844 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
      const page = await ctx.newPage();
      await fresh(page, `r-${profile}-${vp.n}`);
      await setProfile(page, profile);
      if (await page.locator('#onboarding.show').count()) {
        await page.getByRole('button', { name: /Skip for now/i }).click().catch(() => {});
        await page.waitForTimeout(250);
      }
      const m = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 8,
        mobileBar: !!document.querySelector('.journey-mobile-bar'),
        selectW: (document.getElementById('presentationSelect') || {}).offsetWidth || 0,
        selectH: (document.getElementById('presentationSelect') || {}).offsetHeight || 0
      }));
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = el && getComputedStyle(el);
        return {
          tag: el && el.tagName,
          outline: cs && `${cs.outlineStyle} ${cs.outlineWidth}`,
          name: (el && (el.getAttribute('aria-label') || el.textContent || '')).slice(0, 60)
        };
      });
      const shot = join(OUT, `responsive-${profile}-${vp.n}.png`);
      await page.screenshot({ path: shot });
      responsive.push({ profile, viewport: vp.n, ...m, focus, screenshot: shot });
      await ctx.close();
    }
  }
  // Preserve historical V1 raw results; write a new V2 artifact for post-fix evaluation
  writeFileSync('docs/ai-usability-raw-v2.json', JSON.stringify({ generatedAt: new Date().toISOString(), results, responsive }, null, 2));
} else {
  let prev = { results: [], responsive: [] };
  try { prev = JSON.parse(readFileSync('docs/ai-usability-raw-v2.json', 'utf8')); } catch (e) {}
  const map = new Map((prev.results || []).map((r) => [r.id, r]));
  for (const r of results) map.set(r.id, r);
  writeFileSync(
    'docs/ai-usability-raw-v2.json',
    JSON.stringify({ generatedAt: new Date().toISOString(), results: [...map.values()], responsive: prev.responsive || [] }, null, 2)
  );
}

await browser.close();
console.log('DONE', results.length);
