import { chromium } from "playwright";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:4173/?fx=1");
await page.evaluate(() => localStorage.clear());
await page.goto("http://127.0.0.1:4173/?fx=2");
await page.waitForSelector("#onboarding.show");
await page.fill("#onboardContactName", "Siti");
await page.fill("#onboardContactEmail", "siti@example.com");
await page.click("#onboardNext");
await page.waitForTimeout(200);
await page.fill("#onboardCompany", "Bandung Filters");
await page.fill("#onboardHomeCity", "Bandung");
await page.getByRole("button", { name: "Home country: Indonesia" }).click();
const mfr = page.locator("#onboarding button.onboard-chip", { hasText: /^Manufacturer$/ });
if (!(await mfr.evaluate(el => el.classList.contains("selected")))) await mfr.click();
const oil = page.locator("#onboarding button.onboard-chip", { hasText: "Oil filters" });
if (!(await oil.evaluate(el => el.classList.contains("selected")))) await oil.click();
await page.click("#onboardNext");
await page.waitForTimeout(250);
await page.locator("#onboarding button.onboard-option").filter({ hasText: /Find a distributor/i }).first().click();
await page.locator("#onboardCity").selectOption({ label: "Hamburg" });
await page.click("#onboardNext");
await page.waitForTimeout(700);
const snap = await page.evaluate(() => {
  const role = document.getElementById("role");
  const scroll = document.querySelector(".sidebar-scroll");
  const meetings = document.querySelector('.nav[data-page="meetings"], #journeyGuide [data-journey="meetings"]');
  const meetingsNav = document.querySelector('.nav[data-page="meetings"]');
  const jMeet = document.querySelector('#journeyGuide .journey-step[data-journey="meetings"]');
  const r = (el) => {
    if (!el) return null;
    const er = el.getBoundingClientRect();
    const sr = scroll ? scroll.getBoundingClientRect() : null;
    return {
      text: (el.innerText || "").replace(/\s+/g, " ").slice(0, 80),
      top: er.top, bottom: er.bottom,
      inScrollView: sr ? er.top >= sr.top - 2 && er.bottom <= sr.bottom + 2 : null
    };
  };
  return {
    roleValue: role?.value,
    roleLabel: role?.selectedOptions?.[0]?.text,
    pres: document.getElementById("presentationSelect")?.selectedOptions?.[0]?.text,
    meetingsNav: r(meetingsNav),
    journeyMeet: r(jMeet),
    scrollH: scroll?.clientHeight,
    scrollScrollH: scroll?.scrollHeight,
    tpExplain: null
  };
});
console.log(JSON.stringify(snap, null, 2));
await page.locator("#journeyGuide .journey-step").filter({ hasText: "Trade Preparation" }).first().click();
await page.waitForTimeout(400);
const trade = await page.evaluate(() => {
  const d = document.querySelector("#tradeWorkspace details.tp-detail summary");
  return d ? d.textContent.trim() : "no summary";
});
console.log("trade summary", trade);
await browser.close();
