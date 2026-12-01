/**
 * P0 corridor regression: 4 business scenarios × Compact + Guided via real UI.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/ai-usability-screenshots';
mkdirSync(OUT, { recursive: true });

const scenarios = [
  {
    id: 'A-de-mfr-distributor',
    contact: 'Klaus Weber',
    email: 'klaus@example.com',
    company: 'Berlin BrakeTech GmbH',
    homeCity: 'Berlin',
    homeCountry: 'german',
    biz: 'manufacturer',
    product: 'Brake pads',
    objective: /Find a distributor/i,
    targetCity: 'Jakarta',
    expect: {
      origin: 'Germany',
      target: 'Indonesia',
      exportOrigin: 'Germany',
      importDestination: 'Indonesia',
      marketCountry: /Indonesia/i,
      partnerCountry: 'Indonesia',
      partnerType: 'Distribution partner',
      partnerCountryInCard: /Indonesia/i
    }
  },
  {
    id: 'B-id-mfr-distributor',
    contact: 'Siti Rahayu',
    email: 'siti@example.com',
    company: 'Bandung Filters',
    homeCity: 'Bandung',
    homeCountry: 'indonesian',
    biz: 'manufacturer',
    product: 'Oil filters',
    objective: /Find a distributor/i,
    targetCity: 'Hamburg',
    expect: {
      origin: 'Indonesia',
      target: 'Germany',
      exportOrigin: 'Indonesia',
      importDestination: 'Germany',
      marketCountry: /Germany/i,
      partnerCountry: 'Germany',
      partnerType: 'Distribution partner',
      partnerCountryInCard: /Germany/i
    }
  },
  {
    id: 'C-id-importer-manufacturer',
    contact: 'Budi Santoso',
    email: 'budi@example.com',
    company: 'Nusantara Auto Parts',
    homeCity: 'Jakarta',
    homeCountry: 'indonesian',
    biz: 'distributor',
    product: 'Brake pads',
    objective: /Find a manufacturer/i,
    targetCity: 'Stuttgart',
    expect: {
      origin: 'Indonesia',
      target: 'Germany',
      exportOrigin: 'Germany',
      importDestination: 'Indonesia',
      marketCountry: /Germany|sourcing/i,
      partnerCountry: 'Germany',
      partnerType: 'Manufacturing partner',
      partnerCountryInCard: /Germany/i
    }
  },
  {
    id: 'D-de-wholesale-supplier',
    contact: 'Anna Müller',
    email: 'anna@example.com',
    company: 'Berlin Parts Wholesale GmbH',
    homeCity: 'Berlin',
    homeCountry: 'german',
    biz: 'wholesaler',
    product: 'Shock absorbers',
    objective: /Find a supplier/i,
    targetCity: 'Jakarta',
    expect: {
      origin: 'Germany',
      target: 'Indonesia',
      exportOrigin: 'Indonesia',
      importDestination: 'Germany',
      marketCountry: /Indonesia|sourcing/i,
      partnerCountry: 'Indonesia',
      partnerType: 'Manufacturing partner',
      partnerCountryInCard: /Indonesia/i
    }
  }
];

async function fresh(page, tag) {
  await page.goto(`${BASE}/?p0=${tag}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?p0=${tag}-f`);
  await page.waitForSelector('#onboarding.show', { timeout: 10000 });
}

async function onboard(page, cfg) {
  await page.fill('#onboardContactName', cfg.contact);
  await page.fill('#onboardContactEmail', cfg.email);
  await page.click('#onboardNext');
  await page.waitForTimeout(250);

  await page.fill('#onboardCompany', cfg.company);
  await page.fill('#onboardHomeCity', cfg.homeCity);
  await page.getByRole('button', { name: cfg.homeCountry === 'indonesian' ? 'Home country: Indonesia' : 'Home country: Germany' }).click();
  await page.waitForTimeout(150);

  // Ensure exclusive biz type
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
    await page.waitForTimeout(80);
  }

  const prod = page.locator('#onboarding button.onboard-chip', { hasText: cfg.product });
  if (!(await prod.evaluate((el) => el.classList.contains('selected')))) await prod.click();
  await page.click('#onboardNext');
  await page.waitForTimeout(300);

  await page.locator('#onboarding button.onboard-option').filter({ hasText: cfg.objective }).first().click();
  if (cfg.targetCity) await page.locator('#onboardCity').selectOption({ label: cfg.targetCity });
  await page.click('#onboardNext');
  await page.waitForTimeout(800);
}

async function readCase(page) {
  return page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2'));
    const c = s.cases.find((x) => x.id === s.activeCaseId);
    const ctx = TBCase.resolveCaseTradeContext(c);
    const prep = TBCase.getTradePreparation(c);
    return {
      role: s.role,
      origin: c.originCountry,
      target: c.targetCountry,
      city: c.targetCity,
      obj: c.objective,
      biz: c.businessTypes,
      ctx,
      prep: {
        exportOrigin: prep.exportOrigin,
        importDestination: prep.importDestination,
        sourcing: prep.sourcing,
        needsCorridor: prep.needsCorridor
      },
      title: document.getElementById('marketPageTitle')?.innerText || '',
      lead: document.getElementById('marketPageLead')?.innerText || '',
      consoleErrors: window.__tbErrors || []
    };
  });
}

async function goJourney(page, stepText) {
  await page.locator('#journeyGuide .journey-step').filter({ hasText: stepText }).first().click({ timeout: 8000 });
  await page.waitForTimeout(500);
}

async function runOne(browser, cfg, profile) {
  const id = `${cfg.id}-${profile}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { window.__tbErrors = []; window.addEventListener('error', (e) => window.__tbErrors.push(e.message)); });

  await fresh(page, id);
  await page.selectOption('#presentationSelect', profile);
  await onboard(page, cfg);

  const afterCase = await readCase(page);
  afterCase.consoleErrors = afterCase.consoleErrors.concat(errors);

  await page.screenshot({ path: join(OUT, `p0-${id}-market.png`), fullPage: false });

  await goJourney(page, 'Partner Discovery');
  const partners = await page.evaluate(() => {
    const country = document.getElementById('partnerCountry')?.value;
    const type = document.getElementById('partnerType')?.value;
    const cards = [...document.querySelectorAll('#companyGrid .card, #companyGrid .companycard')]
      .slice(0, 5)
      .map((el) => el.innerText.replace(/\s+/g, ' ').trim());
    return { country, type, cards, lead: document.getElementById('partnersPageLead')?.innerText || '' };
  });
  await page.screenshot({ path: join(OUT, `p0-${id}-partners.png`), fullPage: false });

  await goJourney(page, 'Trade Preparation');
  const trade = await page.evaluate(() => {
    const text = document.getElementById('tradeWorkspace')?.innerText || '';
    const lead = document.getElementById('tradePageLead')?.innerText || '';
    return { text: text.slice(0, 1200), lead };
  });
  await page.screenshot({ path: join(OUT, `p0-${id}-trade.png`), fullPage: false });

  // Refresh persistence
  await page.reload();
  await page.waitForTimeout(700);
  const afterRefresh = await readCase(page);

  await context.close();

  const exp = cfg.expect;
  const checks = [];
  const pass = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

  pass('case.origin', afterCase.origin === exp.origin, afterCase.origin);
  pass('case.target', afterCase.target === exp.target, afterCase.target);
  pass('case.objective', !!afterCase.obj, afterCase.obj);
  pass('ctx.exportOrigin', afterCase.prep.exportOrigin === exp.exportOrigin, afterCase.prep.exportOrigin);
  pass('ctx.importDestination', afterCase.prep.importDestination === exp.importDestination, afterCase.prep.importDestination);
  pass('market.title', exp.marketCountry.test(afterCase.title), afterCase.title);
  pass('partners.country', partners.country === exp.partnerCountry, partners.country);
  pass('partners.type', partners.type === exp.partnerType, partners.type);
  pass('partners.cards', partners.cards.length > 0 && partners.cards.every((t) => exp.partnerCountryInCard.test(t)), partners.cards.slice(0, 2));
  pass('trade.export', new RegExp(exp.exportOrigin, 'i').test(trade.text + trade.lead), (trade.lead || '').slice(0, 160));
  pass('trade.import', new RegExp(exp.importDestination, 'i').test(trade.text + trade.lead), '');
  pass('no.corridor.banner', !afterCase.prep.needsCorridor, afterCase.prep.needsCorridor);
  pass('refresh.origin', afterRefresh.origin === exp.origin, afterRefresh.origin);
  pass('refresh.target', afterRefresh.target === exp.target, afterRefresh.target);
  pass('no.pageerror', errors.length === 0, errors);

  const failed = checks.filter((c) => !c.ok);
  return {
    id,
    profile,
    ok: failed.length === 0,
    failed,
    checks,
    afterCase,
    partners,
    tradeLead: trade.lead
  };
}

const browser = await chromium.launch({ headless: true });
const results = [];
for (const s of scenarios) {
  for (const profile of ['de_compact', 'id_guided']) {
    console.log('RUN', s.id, profile);
    try {
      const r = await runOne(browser, s, profile);
      results.push(r);
      console.log(r.ok ? 'OK' : 'FAIL', r.id, r.failed.map((f) => f.name).join(', '));
    } catch (e) {
      results.push({ id: `${s.id}-${profile}`, ok: false, error: String(e) });
      console.error('ERR', s.id, profile, e);
    }
  }
}
await browser.close();

const summary = {
  generatedAt: new Date().toISOString(),
  passed: results.filter((r) => r.ok).length,
  total: results.length,
  results
};
writeFileSync('docs/p0-corridor-regression.json', JSON.stringify(summary, null, 2));
console.log('DONE', summary.passed + '/' + summary.total);
process.exit(summary.passed === summary.total ? 0 : 1);
