/**
 * Lightweight production probe for TripBridge.
 * Usage: node docs/prod-smoke-probe.mjs [url]
 * Default: https://tripbridge.vercel.app
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const BASE = process.argv[2] || process.env.TB_URL || 'https://tripbridge.vercel.app';
const OUT = 'docs/ai-usability-screenshots';
mkdirSync(OUT, { recursive: true });

const report = {
  url: BASE,
  startedAt: new Date().toISOString(),
  ok: true,
  errors: [],
  consoleErrors: [],
  networkFails: [],
  checks: {}
};

function fail(msg) {
  report.ok = false;
  report.errors.push(msg);
  console.error('FAIL', msg);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

page.on('pageerror', (e) => report.consoleErrors.push(e.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') report.consoleErrors.push(msg.text());
});
page.on('response', (res) => {
  if (res.status() >= 400 && /\.(js|css|json|html)(\?|$)/i.test(res.url())) {
    report.networkFails.push({ status: res.status(), url: res.url() });
  }
});

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(1200);

report.checks.title = await page.title();
report.checks.hasOnboarding = await page.locator('#onboarding').count();
report.checks.scripts = await page.evaluate(() =>
  [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'))
);
report.checks.hasPresentationSelect = await page.locator('#presentationSelect').count();
report.checks.hasCasePersona = await page.locator('#casePersona').count();
report.checks.journeySteps = await page.locator('#journeyGuide .journey-step').count();

const needed = [
  'i18n.js', 'presentation.js', 'market-data.js', 'trade-data.js', 'companies-data.js',
  'case-engine.js', 'journey-guide.js', 'workspace.js', 'comms.js', 'trip-maps.js', 'followup.js'
];
const loaded = report.checks.scripts || [];
report.checks.missingScripts = needed.filter((n) => !loaded.some((s) => (s || '').includes(n)));
if (report.checks.missingScripts.length) {
  fail(`Missing script tags vs validated build: ${report.checks.missingScripts.join(', ')}`);
}

for (const failNet of report.networkFails) {
  fail(`Asset ${failNet.status}: ${failNet.url}`);
}

await page.screenshot({ path: join(OUT, 'prod-probe-desktop.png'), fullPage: false });

// Quick onboard only if onboarding present (disposable context)
if (report.checks.hasOnboarding) {
  try {
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#onboarding.show', { timeout: 10000 });
    await page.fill('#onboardContactName', 'Prod Probe');
    await page.fill('#onboardContactEmail', 'probe@example.com');
    await page.click('#onboardNext');
    await page.waitForTimeout(200);
    await page.fill('#onboardCompany', 'Berlin BrakeTech GmbH');
    await page.fill('#onboardHomeCity', 'Berlin');
    const home = page.getByRole('button', { name: 'Home country: Germany' });
    if (await home.count()) await home.click();
    const mfr = page.locator('#onboarding button.onboard-chip', { hasText: /^Manufacturer$/ });
    if (await mfr.count() && !(await mfr.evaluate((el) => el.classList.contains('selected')))) {
      await mfr.click();
    }
    const pads = page.locator('#onboarding button.onboard-chip', { hasText: 'Brake pads' });
    if (await pads.count() && !(await pads.evaluate((el) => el.classList.contains('selected')))) {
      await pads.click();
    }
    await page.click('#onboardNext');
    await page.waitForTimeout(250);
    const obj = page.locator('#onboarding button.onboard-option').filter({ hasText: /Find a distributor/i }).first();
    if (await obj.count()) await obj.click();
    if (await page.locator('#onboardCity').count()) {
      await page.locator('#onboardCity').selectOption({ label: 'Jakarta' }).catch(() => {});
    }
    await page.click('#onboardNext');
    await page.waitForTimeout(900);
    report.checks.persona = (await page.locator('#casePersona').innerText().catch(() => '')).trim();
    report.checks.presLabel = await page.locator('#presentationSelect option:checked').textContent().catch(() => null);
    report.checks.afterSetupUrl = page.url();
    await page.screenshot({ path: join(OUT, 'prod-probe-after-setup.png'), fullPage: false });
  } catch (e) {
    fail(`Onboarding probe: ${e.message}`);
  }
}

report.finishedAt = new Date().toISOString();
writeFileSync('docs/prod-smoke-probe.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  ok: report.ok,
  url: BASE,
  missingScripts: report.checks.missingScripts,
  hasPresentationSelect: report.checks.hasPresentationSelect,
  networkFails: report.networkFails.length,
  consoleErrors: report.consoleErrors.length,
  errors: report.errors
}, null, 2));

await browser.close();
process.exit(report.ok ? 0 : 2);
