/**
 * AI usability walkthrough harness — UI clicks only.
 * Does not modify TripBridge application source.
 * Clears storage between isolated scenario runs (test hygiene).
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'ai-usability-screenshots');
const BASE = process.env.TB_URL || 'http://127.0.0.1:4173';
mkdirSync(OUT, { recursive: true });

function now() { return Date.now(); }

async function clearAndOpen(page, tag) {
  await page.goto(`${BASE}/?ux=${encodeURIComponent(tag)}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(`${BASE}/?ux=${encodeURIComponent(tag)}-fresh`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
}

async function shot(page, name) {
  const path = join(OUT, name);
  await page.screenshot({ path, fullPage: false });
  return path;
}

async function setPresentation(page, profile) {
  await page.selectOption('#presentationSelect', profile);
  await page.waitForTimeout(200);
}

async function onboardGermanManufacturer(page, { company, city, productLabel }) {
  const path = [];
  let clicks = 0;
  let wrong = 0;
  const t0 = now();

  // Step A — user
  if (!(await page.locator('#onboarding.show').count())) {
    // may already be open via landOnInitialJourney
  }
  await page.waitForSelector('#onboarding.show, #onboardBody', { timeout: 8000 }).catch(() => {});
  if (await page.locator('#onboarding.show').count()) {
    path.push('Onboarding/User');
    if (await page.getByLabel('Full name').count()) {
      await page.getByLabel('Full name').fill('Klaus Weber'); clicks++;
      await page.getByLabel('Email address').fill('klaus@example.com'); clicks++;
    }
    await page.getByRole('button', { name: /^Continue/ }).click(); clicks++;
    await page.waitForTimeout(250);

    // Company
    path.push('Onboarding/Company');
    await page.locator('#onboarding input#onboardCompany').fill(company); clicks++;
    await page.locator('#onboarding #onboardHomeCity').fill(city); clicks++;
    await page.evaluate(({ productLabel }) => {
      const root = document.getElementById('onboarding');
      if (!root) return;
      const clickExact = (label) => {
        const btn = [...root.querySelectorAll('button')].find(b => b.textContent.trim() === label || b.textContent.trim().startsWith(label + ' '));
        if (btn) btn.click();
      };
      clickExact('Manufacturer');
      clickExact(productLabel);
    }, { productLabel }); clicks += 2;
    await page.waitForFunction(() => {
      const b = document.getElementById('onboardNext');
      return b && !b.disabled;
    }, { timeout: 5000 }).catch(() => { wrong++; });
    await page.locator('#onboardNext').click(); clicks++;
    await page.waitForTimeout(250);

    // Objective
    path.push('Onboarding/Objective');
    const dist = page.locator('#onboarding').getByRole('button', { name: /Find a distributor/i });
    if (await dist.count()) { await dist.click(); clicks++; }
    if (await page.locator('#onboardCity').count()) {
      await page.locator('#onboardCity').selectOption({ label: 'Jakarta' }).catch(async () => {
        await page.locator('#onboardCity').selectOption('Jakarta').catch(() => wrong++);
      });
      clicks++;
    }
    await page.getByRole('button', { name: /Create case/i }).click(); clicks++;
    await page.waitForTimeout(600);
  } else {
    wrong++;
    path.push('Onboarding missing');
  }
  return { clicks, wrong, path, ms: now() - t0 };
}

async function onboardIndonesianManufacturer(page, { company, city, productLabel, targetCity }) {
  let clicks = 0, wrong = 0; const path = []; const t0 = now();
  await page.waitForSelector('#onboarding.show', { timeout: 8000 });
  path.push('Onboarding/User');
  await page.getByLabel('Full name').fill('Siti Rahayu'); clicks++;
  await page.getByLabel('Email address').fill('siti@example.com'); clicks++;
  await page.getByRole('button', { name: /^Continue/ }).click(); clicks++;
  await page.waitForTimeout(250);
  path.push('Onboarding/Company');
  await page.locator('#onboarding input#onboardCompany').fill(company); clicks++;
  await page.locator('#onboarding #onboardHomeCity').fill(city); clicks++;
  await page.evaluate(({ productLabel }) => {
    const root = document.getElementById('onboarding');
    const clickHas = (re) => {
      const btn = [...root.querySelectorAll('button')].find(b => re.test(b.textContent.trim()));
      if (btn) btn.click();
    };
    clickHas(/Indonesia/);
    clickHas(/^Manufacturer$/);
    clickHas(new RegExp(`^${productLabel}$`));
  }, { productLabel }); clicks += 3;
  await page.waitForFunction(() => document.getElementById('onboardNext') && !document.getElementById('onboardNext').disabled, { timeout: 5000 }).catch(() => { wrong++; });
  await page.locator('#onboardNext').click(); clicks++;
  await page.waitForTimeout(250);
  path.push('Onboarding/Objective');
  await page.locator('#onboarding').getByRole('button', { name: /Find a distributor/i }).click(); clicks++;
  if (targetCity && await page.locator('#onboardCity').count()) {
    await page.locator('#onboardCity').selectOption({ label: targetCity }).catch(() => wrong++);
    clicks++;
  }
  await page.getByRole('button', { name: /Create case/i }).click(); clicks++;
  await page.waitForTimeout(600);
  return { clicks, wrong, path, ms: now() - t0 };
}

async function onboardIndonesianImporter(page) {
  let clicks = 0, wrong = 0; const path = []; const t0 = now();
  await page.waitForSelector('#onboarding.show', { timeout: 8000 });
  path.push('Onboarding/User');
  await page.getByLabel('Full name').fill('Budi Santoso'); clicks++;
  await page.getByLabel('Email address').fill('budi@example.com'); clicks++;
  await page.getByRole('button', { name: /^Continue/ }).click(); clicks++;
  await page.waitForTimeout(250);
  path.push('Onboarding/Company');
  await page.locator('#onboarding input#onboardCompany').fill('Nusantara Auto Parts'); clicks++;
  await page.locator('#onboarding #onboardHomeCity').fill('Jakarta'); clicks++;
  await page.evaluate(() => {
    const root = document.getElementById('onboarding');
    const clickHas = (re) => {
      const btn = [...root.querySelectorAll('button')].find(b => re.test(b.textContent.trim()));
      if (btn) btn.click();
    };
    clickHas(/Indonesia/);
    clickHas(/Distributor \/ Importer/);
    clickHas(/^Brake pads$/);
  }); clicks += 3;
  await page.waitForFunction(() => document.getElementById('onboardNext') && !document.getElementById('onboardNext').disabled, { timeout: 5000 }).catch(() => { wrong++; });
  await page.locator('#onboardNext').click(); clicks++;
  await page.waitForTimeout(250);
  path.push('Onboarding/Objective');
  // importer typically finds manufacturer
  const mfrObj = page.locator('#onboarding').getByRole('button', { name: /Find a manufacturer|Find manufacturer/i });
  if (await mfrObj.count()) { await mfrObj.click(); clicks++; }
  else { wrong++; path.push('manufacturer objective not found'); }
  await page.getByRole('button', { name: /Create case/i }).click(); clicks++;
  await page.waitForTimeout(600);
  return { clicks, wrong, path, ms: now() - t0 };
}

async function inspectMarket(page) {
  const data = await page.evaluate(() => {
    const ws = document.getElementById('marketWorkspace');
    const t = ws ? ws.innerText : '';
    return {
      title: (document.getElementById('marketPageTitle') || {}).textContent || '',
      hasTrade: /US\$|bilateral|Germany|Indonesia/i.test(t),
      hasYear: /202[0-9]/.test(t),
      hasScope: /CIF|importer-reported|Statistics limitation|research/i.test(t),
      hasSizeDistinction: /Not inferred|≠|not total|not addressable/i.test(t),
      guided: !!document.querySelector('.pres-guided-banner'),
      next: !!document.querySelector('.pres-next-action'),
      snippet: t.slice(0, 1200)
    };
  });
  return data;
}

async function shortlistPartner(page, preferDistributor) {
  let clicks = 0, wrong = 0; const path = ['Journey→Partner Discovery'];
  await page.getByRole('button', { name: /Partner Discovery/i }).first().click(); clicks++;
  await page.waitForTimeout(500);
  // Prefer research directory
  const research = page.getByRole('button', { name: /Research/i });
  if (await research.count()) { await research.first().click(); clicks++; }
  const shortlist = page.getByRole('button', { name: /Shortlist/i }).first();
  if (await shortlist.count()) {
    await shortlist.click(); clicks++;
    path.push('Shortlist partner');
  } else {
    wrong++;
    path.push('No Shortlist button visible');
  }
  const cardText = await page.locator('.mi-partner-card, .companycard').first().innerText().catch(() => '');
  return {
    clicks, wrong, path,
    found: /research|distributor|manufacturer|Shortlist|exact|category/i.test(cardText),
    cardSnippet: cardText.slice(0, 500),
    fictionalLabel: /fictional|research-listed|Research listed/i.test(cardText),
    guidedExtras: await page.locator('.pres-ask-list, .pres-contact-note').count()
  };
}

async function inspectTrade(page) {
  let clicks = 0;
  await page.getByRole('button', { name: /Trade Preparation/i }).first().click(); clicks++;
  await page.waitForTimeout(500);
  const data = await page.evaluate(() => {
    const ws = document.getElementById('tradeWorkspace');
    const t = ws ? ws.innerText : '';
    const needs = [...document.querySelectorAll('.tp-pill')].map(el => el.textContent.trim());
    const details = document.querySelectorAll('details.tp-detail').length;
    const openDetails = document.querySelectorAll('details.tp-detail[open]').length;
    return {
      guided: !!document.querySelector('.pres-guided-banner'),
      next: !!document.querySelector('.pres-next-action'),
      hasNeedsVerification: needs.some(x => /needs verification|prüfung|verifikasi/i.test(x)),
      needsSample: needs.slice(0, 8),
      details, openDetails,
      hasCepa: /CEPA|GSP|2025\/1951|not yet in force|not in force/i.test(t),
      hasResponsible: /Responsible|Indonesian importer|EU importer|Verantwortlich/i.test(t),
      hasExplain: /What does|Explain|tp_explain|What \/ Why|NIB|API|EORI/i.test(t) || details > 0,
      snippet: t.slice(0, 1500)
    };
  });
  return { clicks, ...data };
}

async function inspectComms(page) {
  let clicks = 0;
  await page.getByRole('button', { name: /^Communication/i }).first().click(); clicks++;
  await page.waitForTimeout(400);
  const text = await page.locator('#meetings, #commsPageLead, .page#meetings').first().innerText().catch(() => '');
  return { clicks, hasSimNotice: /simul/i.test(text), snippet: text.slice(0, 400) };
}

async function runScenario(browser, cfg) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const result = {
    id: cfg.id,
    user: cfg.user,
    profile: cfg.profile,
    tasks: [],
    issues: [],
    screenshots: [],
    agentMs: 0
  };
  const tAll = now();
  await clearAndOpen(page, cfg.id);
  await setPresentation(page, cfg.profile);

  // Task 1 — create case
  let onboard;
  if (cfg.user === 'A') onboard = await onboardGermanManufacturer(page, { company: 'Berlin BrakeTech GmbH', city: 'Berlin', productLabel: 'Brake pads' });
  else if (cfg.user === 'B') onboard = await onboardIndonesianManufacturer(page, { company: 'Bandung Filters', city: 'Bandung', productLabel: 'Oil filters', targetCity: 'Hamburg' });
  else onboard = await onboardIndonesianImporter(page);

  const onMarket = /Market Intelligence/i.test(await page.locator('#marketPageTitle, #topTitle').first().innerText().catch(() => ''));
  result.tasks.push({
    name: 'Create Partnership Case',
    status: onMarket || (await page.locator('#marketWorkspace').count()) ? 'Completed independently' : 'Failed',
    path: onboard.path.join(' → '),
    clicks: onboard.clicks,
    wrongNav: onboard.wrong,
    infoFound: onMarket,
    agentMs: onboard.ms
  });
  result.screenshots.push(await shot(page, `${cfg.id}-01-after-case.png`));

  // Task 2/3 market
  if (!(await page.locator('#marketWorkspace').isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /Market Intelligence/i }).first().click();
  }
  await page.waitForTimeout(400);
  const market = await inspectMarket(page);
  result.screenshots.push(await shot(page, `${cfg.id}-02-market.png`));
  result.tasks.push({
    name: cfg.user === 'C' ? 'Research market / manufacturers context' : 'Find market / trade figures',
    status: market.hasTrade && market.hasYear ? 'Completed independently' : (market.hasTrade ? 'Completed with assistance' : 'Failed'),
    path: 'Market Intelligence',
    clicks: 1,
    wrongNav: 0,
    infoFound: market.hasTrade && market.hasYear && market.hasScope,
    notes: {
      sizeDistinction: market.hasSizeDistinction,
      guidedBanner: market.guided,
      nextAction: market.next
    },
    evidence: market.snippet.slice(0, 400)
  });
  if (cfg.user !== 'C') {
    result.tasks.push({
      name: 'Identify source, year, statistical scope',
      status: market.hasScope && market.hasYear ? 'Completed independently' : 'Completed with assistance',
      path: 'Market Intelligence overview / statistics note',
      clicks: 0,
      wrongNav: 0,
      infoFound: market.hasScope && market.hasYear,
      evidence: market.snippet.match(/Statistics limitation:[^\n]+/)?.[0] || market.snippet.slice(0, 200)
    });
  }

  // Partners
  const partners = await shortlistPartner(page, cfg.user !== 'C');
  result.screenshots.push(await shot(page, `${cfg.id}-03-partners.png`));
  result.tasks.push({
    name: cfg.user === 'C' ? 'Find German manufacturers + evidence' : 'Find and shortlist suitable partner',
    status: partners.found ? 'Completed independently' : 'Failed',
    path: partners.path.join(' → '),
    clicks: partners.clicks,
    wrongNav: partners.wrong,
    infoFound: partners.found && partners.fictionalLabel,
    notes: { guidedExtras: partners.guidedExtras, card: partners.cardSnippet }
  });

  // Trade
  const trade = await inspectTrade(page);
  result.screenshots.push(await shot(page, `${cfg.id}-04-trade.png`));
  const tradeTaskName = cfg.user === 'B'
    ? 'Identify EU import requirements + CEPA/GSP'
    : (cfg.user === 'C' ? 'Import docs/responsibilities into Indonesia' : 'Identify import requirements needing verification');
  result.tasks.push({
    name: tradeTaskName,
    status: trade.hasNeedsVerification || trade.hasCepa ? 'Completed independently' : 'Failed',
    path: 'Trade Preparation & CEPA',
    clicks: trade.clicks,
    wrongNav: 0,
    infoFound: !!(trade.hasNeedsVerification && trade.hasResponsible),
    notes: {
      guided: trade.guided,
      next: trade.next,
      openDetails: trade.openDetails,
      details: trade.details,
      cepa: trade.hasCepa,
      explain: trade.hasExplain,
      pills: trade.needsSample
    },
    evidence: trade.snippet.slice(0, 400)
  });

  if (cfg.user === 'C') {
    // prepare meeting — Communication
    const comms = await inspectComms(page);
    result.screenshots.push(await shot(page, `${cfg.id}-05-comms.png`));
    result.tasks.push({
      name: 'Prepare for a business meeting',
      status: /Communication|Meeting|simul/i.test(comms.snippet) ? 'Completed independently' : 'Completed with assistance',
      path: 'Communication',
      clicks: comms.clicks,
      wrongNav: 0,
      infoFound: comms.hasSimNotice,
      evidence: comms.snippet
    });
  }

  // Journey guide visibility
  const journey = await page.evaluate(() => {
    const j = document.getElementById('journeyGuide');
    return {
      text: j ? j.innerText.slice(0, 800) : '',
      viewing: !!document.querySelector('.journey-step.is-viewing'),
      recommended: !!document.querySelector('.journey-step.is-recommended, .journey-step-status'),
      action: !!document.querySelector('.journey-step-action')
    };
  });
  result.journey = journey;
  result.agentMs = now() - tAll;
  await context.close();
  return result;
}

async function responsiveChecks(browser) {
  const findings = [];
  for (const profile of ['de_compact', 'id_guided']) {
    for (const vp of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 }
    ]) {
      const context = await browser.newContext({ viewport: vp });
      const page = await context.newPage();
      await clearAndOpen(page, `resp-${profile}-${vp.name}`);
      await setPresentation(page, profile);
      // dismiss onboarding if present to inspect chrome
      if (await page.locator('#onboarding.show').count()) {
        const skip = page.getByRole('button', { name: /Skip for now/i });
        if (await skip.count()) await skip.click();
        await page.waitForTimeout(300);
      }
      const metrics = await page.evaluate(() => {
        const sel = document.getElementById('presentationSelect');
        const label = document.getElementById('presentationLabel');
        const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 8;
        const mobileBar = !!document.querySelector('.journey-mobile-bar');
        const rect = sel ? sel.getBoundingClientRect() : null;
        return {
          overflow,
          mobileBar,
          selectWidth: rect && rect.width,
          selectHeight: rect && rect.height,
          labelText: label && label.textContent,
          selectValue: sel && sel.value
        };
      });
      // keyboard focus sample
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = el ? getComputedStyle(el) : null;
        return {
          tag: el && el.tagName,
          name: el && (el.getAttribute('aria-label') || el.textContent || '').slice(0, 80),
          outline: cs && cs.outlineStyle,
          outlineWidth: cs && cs.outlineWidth
        };
      });
      const file = await shot(page, `responsive-${profile}-${vp.name}.png`);
      findings.push({ profile, viewport: vp.name, ...metrics, focus, screenshot: file });
      await context.close();
    }
  }
  return findings;
}

const scenarios = [
  { id: 'A1-compact', user: 'A', profile: 'de_compact' },
  { id: 'A2-guided', user: 'A', profile: 'id_guided' },
  { id: 'B1-guided', user: 'B', profile: 'id_guided' },
  { id: 'B2-compact', user: 'B', profile: 'de_compact' },
  { id: 'C1-compact', user: 'C', profile: 'de_compact' },
  { id: 'C2-guided', user: 'C', profile: 'id_guided' }
];

const browser = await chromium.launch({ headless: true });
const results = [];
for (const s of scenarios) {
  console.log('Running', s.id);
  try {
    results.push(await runScenario(browser, s));
  } catch (e) {
    results.push({ id: s.id, user: s.user, profile: s.profile, error: String(e), tasks: [], screenshots: [] });
    console.error(s.id, e);
  }
}
const responsive = await responsiveChecks(browser);
await browser.close();

const out = { generatedAt: new Date().toISOString(), base: BASE, results, responsive };
writeFileSync(join(__dirname, 'ai-usability-raw.json'), JSON.stringify(out, null, 2));
console.log('Wrote ai-usability-raw.json with', results.length, 'scenarios');
