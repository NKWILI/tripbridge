/**
 * P1 regression: Communication shortlist bridge, Journey CTA consistency, onboarding biz validation.
 * Also re-checks all four corridors in Compact + Guided with precise home-country selectors.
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
    expect: { origin: 'Germany', target: 'Indonesia', exportOrigin: 'Germany', importDestination: 'Indonesia' }
  },
  {
    id: 'B',
    contact: 'Siti Rahayu', email: 'siti@example.com', company: 'Bandung Filters',
    homeCity: 'Bandung', home: 'indonesian', biz: 'manufacturer', product: 'Oil filters',
    objective: /Find a distributor/i, targetCity: 'Hamburg',
    expect: { origin: 'Indonesia', target: 'Germany', exportOrigin: 'Indonesia', importDestination: 'Germany' }
  },
  {
    id: 'C',
    contact: 'Budi Santoso', email: 'budi@example.com', company: 'Nusantara Auto Parts',
    homeCity: 'Jakarta', home: 'indonesian', biz: 'distributor', product: 'Brake pads',
    objective: /Find a manufacturer/i, targetCity: 'Stuttgart',
    expect: { origin: 'Indonesia', target: 'Germany', exportOrigin: 'Germany', importDestination: 'Indonesia' }
  },
  {
    id: 'D',
    contact: 'Anna Müller', email: 'anna@example.com', company: 'Berlin Parts Wholesale GmbH',
    homeCity: 'Berlin', home: 'german', biz: 'wholesaler', product: 'Shock absorbers',
    objective: /Find a supplier/i, targetCity: 'Jakarta',
    expect: { origin: 'Germany', target: 'Indonesia', exportOrigin: 'Indonesia', importDestination: 'Germany' }
  }
];

async function fresh(page, tag) {
  await page.goto(`${BASE}/?p1r=${tag}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/?p1r=${tag}-f`);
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
  if (cfg.targetCity) await page.locator('#onboardCity').selectOption({ label: cfg.targetCity });
  await page.click('#onboardNext');
  await page.waitForTimeout(800);
}

async function assertCase(page, exp) {
  return page.evaluate((expected) => {
    const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2'));
    const c = s.cases.find((x) => x.id === s.activeCaseId);
    const prep = TBCase.getTradePreparation(c);
    const ok =
      c.originCountry === expected.origin &&
      c.targetCountry === expected.target &&
      prep.exportOrigin === expected.exportOrigin &&
      prep.importDestination === expected.importDestination &&
      !!c.objective;
    return {
      ok,
      origin: c.originCountry,
      target: c.targetCountry,
      objective: c.objective,
      product: (c.caseProducts?.[0]?.label) || c.productDescription,
      exportOrigin: prep.exportOrigin,
      importDestination: prep.importDestination
    };
  }, exp);
}

async function goStep(page, text) {
  await page.locator('#journeyGuide .journey-step').filter({ hasText: text }).first().click({ timeout: 8000 });
  await page.waitForTimeout(450);
}

const browser = await chromium.launch({ headless: true });
const results = [];

// --- Targeted onboarding trap ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await fresh(page, 'onboard');
  await page.fill('#onboardContactName', 'Test');
  await page.fill('#onboardContactEmail', 't@example.com');
  await page.click('#onboardNext');
  await page.waitForTimeout(200);
  const mfr = page.locator('#onboarding button.onboard-chip[aria-pressed]', { hasText: /^Manufacturer$/ });
  // Prefer aria-pressed chip; fall back
  const chip = (await mfr.count())
    ? mfr
    : page.locator('#onboarding button.onboard-chip', { hasText: /^Manufacturer$/ });
  await chip.click();
  await page.waitForTimeout(150);
  const onboard = await page.evaluate(() => ({
    selected: [...document.querySelectorAll('#onboarding button.onboard-chip')].some(
      (b) => /^Manufacturer$/i.test(b.textContent.trim()) && b.classList.contains('selected')
    ),
    disabled: document.getElementById('onboardNext')?.disabled,
    hint: document.getElementById('onboardBizHint')?.textContent || '',
    title: document.getElementById('onboardNext')?.getAttribute('title') || ''
  }));
  results.push({
    id: 'onboard-biz-trap',
    ok: !onboard.selected && onboard.disabled && /business type/i.test(onboard.hint + onboard.title),
    detail: onboard
  });
  await page.screenshot({ path: join(OUT, 'p1-onboard-biz-validation.png') });
  await ctx.close();
}

// --- Four scenarios × two presentations ---
for (const s of scenarios) {
  for (const profile of ['de_compact', 'id_guided']) {
    const id = `${s.id}-${profile}`;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await fresh(page, id);
      await page.selectOption('#presentationSelect', profile);
      await onboard(page, s);
      const caseSnap = await assertCase(page, s.expect);
      if (!caseSnap.ok) {
        results.push({ id, ok: false, stage: 'case', caseSnap });
        await ctx.close();
        continue;
      }

      // Journey on Market: must not say Go to Market Intelligence
      const journey = await page.evaluate(() => {
        const foot = document.getElementById('sidebarNext')?.innerText || '';
        const guided = document.querySelector('.pres-next-action')?.innerText || '';
        const rec = typeof getJourneyRecommendation === 'function' ? getJourneyRecommendation() : null;
        return { foot, guided, mode: rec?.mode, button: rec?.buttonLabel, banner: rec?.bannerTitle };
      });
      const journeyOk = !/Go to Market Intelligence/i.test(journey.foot)
        && journey.mode === 'in-module'
        && !/Go to Market Intelligence/i.test(journey.banner || '');

      await goStep(page, 'Partner Discovery');
      await page.locator('#companyGrid button', { hasText: /Shortlist partner/i }).first().click();
      await page.waitForTimeout(250);
      // Second shortlist if available
      const second = page.locator('#companyGrid button', { hasText: /Shortlist partner/i });
      if (await second.count()) {
        await second.first().click().catch(() => {});
        await page.waitForTimeout(200);
      }

      await goStep(page, 'Communication');
      const commsBefore = await page.evaluate(() => ({
        shortlisted: (JSON.parse(localStorage.getItem('tripbridge-poc-v2')).cases.find(
          (c) => c.id === JSON.parse(localStorage.getItem('tripbridge-poc-v2')).activeCaseId
        ) || {}).shortlistedPartners || [],
        selected: (JSON.parse(localStorage.getItem('tripbridge-poc-v2')).cases.find(
          (c) => c.id === JSON.parse(localStorage.getItem('tripbridge-poc-v2')).activeCaseId
        ) || {}).selectedPartners || [],
        chat: (document.getElementById('commsChat')?.innerText || '').slice(0, 500),
        lead: document.getElementById('commsPageLead')?.innerText || ''
      }));

      let selectedOk = false;
      if (commsBefore.shortlisted.length === 1) {
        // auto-selected
        selectedOk = commsBefore.selected.length === 1 && !/No partner selected/i.test(commsBefore.chat);
      } else if (commsBefore.shortlisted.length > 1) {
        const pick = page.locator('button', { hasText: /Prepare communication/i }).first();
        if (await pick.count()) {
          await pick.click();
          await page.waitForTimeout(300);
        }
        const after = await page.evaluate(() => ({
          selected: (JSON.parse(localStorage.getItem('tripbridge-poc-v2')).cases.find(
            (c) => c.id === JSON.parse(localStorage.getItem('tripbridge-poc-v2')).activeCaseId
          ) || {}).selectedPartners || [],
          chat: (document.getElementById('commsChat')?.innerText || '').slice(0, 300)
        }));
        selectedOk = after.selected.length >= 1 && !/No partner selected/i.test(after.chat);
      }

      // Meeting prep tab
      const prepTab = page.locator('#commsTabs .tab', { hasText: /Meeting|Prep|Vorbereitung|Persiapan/i }).last();
      if (await prepTab.count()) {
        await prepTab.click().catch(() => {});
        await page.waitForTimeout(200);
      }

      await page.reload();
      await page.waitForTimeout(700);
      // Navigate back to meetings if needed
      await goStep(page, 'Communication').catch(async () => {
        await page.evaluate(() => { if (typeof go === 'function') go('meetings'); });
        await page.waitForTimeout(400);
      });
      const afterRefresh = await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('tripbridge-poc-v2'));
        const c = s.cases.find((x) => x.id === s.activeCaseId);
        return {
          selected: c.selectedPartners || [],
          shortlisted: c.shortlistedPartners || [],
          chat: (document.getElementById('commsChat')?.innerText || '').slice(0, 250)
        };
      });
      const persistOk = afterRefresh.shortlisted.length > 0
        && (afterRefresh.selected.length > 0 || /Prepare communication|Select a shortlisted/i.test(afterRefresh.chat));

      await page.screenshot({ path: join(OUT, `p1-${id}-comms.png`) });

      const ok = caseSnap.ok && journeyOk && selectedOk && persistOk && errors.length === 0;
      results.push({
        id, ok, caseSnap, journey, journeyOk, selectedOk, persistOk, errors,
        shortlistedCount: commsBefore.shortlisted.length
      });
      console.log(ok ? 'OK' : 'FAIL', id, {
        journeyOk, selectedOk, persistOk, mode: journey.mode, short: commsBefore.shortlisted.length
      });
    } catch (e) {
      results.push({ id, ok: false, error: String(e) });
      console.error('ERR', id, e);
    }
    await ctx.close();
  }
}

await browser.close();
const summary = {
  generatedAt: new Date().toISOString(),
  passed: results.filter((r) => r.ok).length,
  total: results.length,
  results
};
writeFileSync('docs/p1-regression.json', JSON.stringify(summary, null, 2));
console.log('DONE', summary.passed + '/' + summary.total);
process.exit(summary.passed === summary.total ? 0 : 1);
