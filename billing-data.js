/* PartPakt — plans, demo checkout, Expert Support and workshops (Group C).
 * DEMO ONLY: nothing is charged, no card or bank details are asked for, nothing personal is stored.
 * Providers in the real product: Stripe (company in Germany, EUR) and Midtrans (company in Indonesia, IDR).
 * Methods follow the currency the visitor picks: EUR → PayPal and one Visa/Mastercard choice;
 * IDR → GoPay, OVO and the same card choice. PayPal, Visa and Mastercard are named in
 * PAYMENT_SOURCE_DE. GoPay and OVO are the wallets from the course, not a market ranking.
 * Price rule: Rp = € × 10,000 (plans, Expert Support). Workshops are a deliberate exception (Rp 290,000).
 * Status: 'decided' = agreed by the group; 'proposal' = [A] still to confirm. Last checked: 2026-12-12.
 * Prices exclude VAT / PPN; tax is added at checkout in the real product (no rate shown: no source).
 */
(function (global) {
  const PLANS = {
    free: { eur: 0, idr: 0, days: 0, seats: 0, teamSeats: 1, storageGb: 0, freeExperts: 0, status: 'decided' },
    pass: { eur: 149, idr: 1490000, days: 90, seats: 1, teamSeats: 2, storageGb: 1, freeExperts: 0, status: 'decided' },
    annual: { eur: 590, idr: 5900000, days: 365, seats: 2, teamSeats: 5, storageGb: 5, freeExperts: 1, status: 'decided' },
    pro: { eur: 990, idr: 9900000, days: 365, seats: 3, teamSeats: 15, storageGb: 25, freeExperts: 2, status: 'decided' },
    intel: {
      monthly: { eur: 99, idr: 990000, days: 30 },
      yearly: { eur: 990, idr: 9900000, days: 365 },
      seats: 0, teamSeats: 0, storageGb: 0, freeExperts: 0, status: 'decided'
    }
  };
  /** Partnership plans first; Trade Intelligence stays a separate offering at the end. */
  const PLAN_ORDER = ['free', 'pass', 'annual', 'pro', 'intel'];

  /**
   * Partner Workspace entitlements for the demo (soft gates + indicators).
   * Values: false | 'preview' | true | 'limited' | number (GB / seats already on PLANS).
   */
  const PLAN_FEATURES = {
    free: { workspace: false, tasks: false, comms: false, docs: false, orders: false, agreements: false },
    pass: { workspace: 'preview', tasks: false, comms: true, docs: 'limited', orders: false, agreements: false },
    annual: { workspace: true, tasks: true, comms: true, docs: true, orders: true, agreements: true },
    pro: { workspace: true, tasks: true, comms: true, docs: true, orders: true, agreements: true },
    intel: { workspace: false, tasks: false, comms: false, docs: false, orders: false, agreements: false }
  };

  /** Pass price counts toward Annual or Pro during the Pass and up to this many days after it ends. */
  const PASS_CREDIT_GRACE_DAYS = 30;
  /** Banner before the Pass ends. */
  const PASS_ENDING_DAYS = 14;
  /** Expert share of Expert Support and workshop revenue. */
  const EXPERT_SHARE = 0.7;

  const PROVIDERS = {
    stripe: { currency: 'EUR', methods: ['paypal', 'card'] },
    midtrans: { currency: 'IDR', methods: ['gopay', 'ovo', 'card'] }
  };
  /** Drawn wordmarks for a method. `card` is one choice that shows both networks. */
  const METHOD_MARKS = {
    paypal: ['paypal'],
    card: ['visa', 'mastercard'],
    gopay: ['gopay'],
    ovo: ['ovo']
  };
  /**
   * PayPal, Visa and Mastercard are named in this study. It is not a claim that they are
   * the largest German methods (girocard is wider for debit). Status: sourced.
   */
  const PAYMENT_SOURCE_DE = {
    publisher: 'Deutsche Bundesbank',
    title: 'Payment behaviour in Germany in 2025',
    published: '2026-06-17',
    url: 'https://www.bundesbank.de/en/publications/reports/studies/payment-behaviour-in-germany-in-2025-997852',
    status: 'sourced'
  };

  /** Chamber licence (demo): a fictional chamber buys one licence a year; each member code gives a
   * member company Partnership Annual. Real chambers would be approached separately. Price: proposal [A]. */
  const CHAMBER = { eur: 6000, idr: 60000000, seats: 50, days: 365, plan: 'annual', status: 'proposal' };
  const DEMO_MEMBER_CODES = ['DEMO-CHAMBER-2027'];
  /** Chamber view numbers. Invented for the demo and labelled "Sample data" on screen: counts only, no names. */
  const CHAMBER_SAMPLE = {
    seatsUsed: 31,
    cases: { de_id: 18, id_de: 13 },
    gaps: [{ id: 'cert', count: 14 }, { id: 'import_reg', count: 11 }, { id: 'capacity', count: 9 }, { id: 'payment', count: 6 }]
  };

  /** Referral fee partner hotels pay per booking from the trip planner. Demo assumption [A]; never shown to guests. */
  const HOTEL_REFERRAL = { rate: 0.1, status: 'proposal' };

  const EXPERT_PACKAGES = [
    { id: 'doc_check', eur: 190, idr: 1900000, minutes: 0, replyDays: 3, status: 'decided' },
    { id: 'partner_call', eur: 290, idr: 2900000, minutes: 60, replyDays: 0, status: 'decided' },
    { id: 'customs_session', eur: 390, idr: 3900000, minutes: 90, replyDays: 0, status: 'decided' },
    { id: 'contract_review', eur: 390, idr: 3900000, minutes: 0, replyDays: 5, status: 'decided' }
  ];
  /** Marketplace rows on the Plans page (Packages 3 and 5 services). formatId → EXPERT_PACKAGES. */
  const EXPERT_SERVICES = [
    { id: 'document_review', formatId: 'doc_check', eur: 190, idr: 1900000 },
    { id: 'partner_evaluation', formatId: 'partner_call', eur: 290, idr: 2900000 },
    { id: 'cultural_consult', formatId: 'partner_call', eur: 290, idr: 2900000 },
    { id: 'conflict_mediation', formatId: 'partner_call', eur: 290, idr: 2900000 },
    { id: 'customs_consult', formatId: 'customs_session', eur: 390, idr: 3900000 },
    { id: 'contract_review', formatId: 'contract_review', eur: 390, idr: 3900000 }
  ];
  const EXPERT_LANGS = ['en', 'de', 'id'];
  /** Free expert sessions per year on Annual (1) and Pro (2). Formats: written answer or 60-minute call. Proposal [A]. */
  const ANNUAL_FREE_EXPERT = { per: 1, formats: ['doc_check', 'partner_call'], status: 'proposal' };
  const PRO_FREE_EXPERT = { per: 2, formats: ['doc_check', 'partner_call', 'contract_review'], status: 'proposal' };

  /** Live online workshops. Dates are planned (to_confirm), placed around calendar-data.js. */
  const WORKSHOPS = [
    { id: 'ws_origin', date: '2027-01-26', audience: 'both', lessonId: 'i1', eur: 79, idr: 290000, status: 'to_confirm' },
    { id: 'ws_lebaran', date: '2027-01-28', audience: 'both', lessonId: 'p4', eur: 79, idr: 290000, status: 'to_confirm' },
    { id: 'ws_buyers', date: '2027-02-16', audience: 'id_de', lessonId: 'i2', eur: 79, idr: 290000, status: 'to_confirm' },
    { id: 'ws_trip', date: '2027-03-23', audience: 'de_id', lessonId: 'd4', eur: 79, idr: 290000, status: 'to_confirm' }
  ];

  /* ——— Dates ——— */

  function isoDay(d) {
    const x = d instanceof Date ? d : new Date(String(d) + 'T00:00:00');
    if (Number.isNaN(x.getTime())) return '';
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  }

  function addDays(iso, n) {
    const d = new Date(String(iso) + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + n);
    return isoDay(d);
  }

  function daysBetween(a, b) {
    const da = new Date(a + 'T00:00:00');
    const db = new Date(b + 'T00:00:00');
    return Math.round((db - da) / 86400000);
  }

  /* ——— Prices and providers ——— */

  /** Company in Indonesia → Midtrans (IDR); otherwise Stripe (EUR). */
  function providerForCountry(homeCountry) {
    return homeCountry === 'Indonesia' ? 'midtrans' : 'stripe';
  }

  function currencyForProvider(provider) {
    return (PROVIDERS[provider] || PROVIDERS.stripe).currency;
  }

  /** The € / Rp switch selects the provider, and with it the method list. */
  function providerForCurrency(currency) {
    return currency === 'IDR' ? 'midtrans' : 'stripe';
  }

  function methodsForCurrency(currency) {
    return (PROVIDERS[providerForCurrency(currency)] || PROVIDERS.stripe).methods.slice();
  }

  /** Plan price in a currency. period: 'monthly' | 'yearly' for Trade Intelligence. */
  function planPrice(plan, currency, period) {
    const p = PLANS[plan];
    if (!p) return null;
    const row = plan === 'intel' ? p[period === 'yearly' ? 'yearly' : 'monthly'] : p;
    return currency === 'IDR' ? row.idr : row.eur;
  }

  function planDays(plan, period) {
    const p = PLANS[plan];
    if (!p) return 0;
    return plan === 'intel' ? p[period === 'yearly' ? 'yearly' : 'monthly'].days : p.days;
  }

  /** Licence price per member company, rounded to a whole unit. */
  function chamberPerMember(currency) {
    return Math.round((currency === 'IDR' ? CHAMBER.idr : CHAMBER.eur) / CHAMBER.seats);
  }

  function itemPrice(item, currency) {
    return item ? (currency === 'IDR' ? item.idr : item.eur) : null;
  }

  function expertPackage(id) {
    return EXPERT_PACKAGES.find(p => p.id === id) || null;
  }

  function workshop(id) {
    return WORKSHOPS.find(w => w.id === id) || null;
  }

  /* ——— Subscription (demo) ——— */

  function normalizeSubscription(s) {
    if (!s || typeof s !== 'object' || !PLANS[s.plan]) return null;
    return {
      plan: s.plan,
      period: s.period === 'yearly' ? 'yearly' : 'monthly',
      provider: PROVIDERS[s.provider] || s.provider === 'chamber' ? s.provider : 'stripe',
      method: String(s.method || '').slice(0, 20),
      startedAt: isoDay(s.startedAt),
      expiresAt: isoDay(s.expiresAt),
      receiptId: /^DEMO-\d{4}-\d{4}$/.test(String(s.receiptId)) ? s.receiptId : '',
      amount: Number(s.amount) || 0,
      currency: s.currency === 'IDR' ? 'IDR' : 'EUR',
      credit: Number(s.credit) || 0
    };
  }

  function receiptId(seq, today) {
    return `DEMO-${String(today).slice(0, 4)}-${String(seq % 10000).padStart(4, '0')}`;
  }

  /** Credit from a Pass toward Annual: during the Pass and up to 30 days after it ends. */
  function passCredit(sub, currency, today) {
    const s = normalizeSubscription(sub);
    if (!s || s.plan !== 'pass' || !s.expiresAt || !today) return 0;
    if (daysBetween(s.expiresAt, today) > PASS_CREDIT_GRACE_DAYS) return 0;
    return currency === 'IDR' ? PLANS.pass.idr : PLANS.pass.eur;
  }

  /** What the checkout charges for a plan, after any Pass credit (Annual or Pro). */
  function checkoutAmount(plan, period, currency, sub, today) {
    const base = planPrice(plan, currency, period);
    const credit = (plan === 'annual' || plan === 'pro') ? passCredit(sub, currency, today) : 0;
    return { base, credit, total: Math.max(0, base - credit) };
  }

  function planTeamSeats(plan) {
    const p = PLANS[plan];
    return p && typeof p.teamSeats === 'number' ? p.teamSeats : 0;
  }

  function planStorageBytes(plan) {
    const p = PLANS[plan];
    const gb = p && typeof p.storageGb === 'number' ? p.storageGb : 0;
    return Math.round(gb * 1024 * 1024 * 1024);
  }

  function planFeature(plan, feature) {
    const row = PLAN_FEATURES[plan] || PLAN_FEATURES.free;
    return row[feature];
  }

  function planIncludesWorkspace(plan) {
    const v = planFeature(plan, 'workspace');
    return v === true || v === 'preview';
  }

  function planIncludesOps(plan) {
    return !!planFeature(plan, 'orders');
  }

  function suggestedUpgrade(plan, feature) {
    if (feature === 'orders' || feature === 'agreements' || feature === 'tasks' || feature === 'storage') {
      return plan === 'pro' ? null : 'annual';
    }
    if (feature === 'team' || feature === 'experts') return 'pro';
    if (feature === 'comms' || feature === 'workspace') return plan === 'free' ? 'pass' : 'annual';
    return 'annual';
  }

  /** New subscription after a successful demo payment. */
  function activate(plan, period, provider, method, today, seq, sub) {
    const currency = currencyForProvider(provider);
    const amt = checkoutAmount(plan, period, currency, sub, today);
    return {
      plan,
      period: plan === 'intel' && period === 'yearly' ? 'yearly' : 'monthly',
      provider,
      method,
      startedAt: today,
      expiresAt: addDays(today, planDays(plan, period)),
      receiptId: receiptId(seq, today),
      amount: amt.total,
      currency,
      credit: amt.credit
    };
  }

  function normalizeMemberCode(code) {
    return String(code || '').toUpperCase().replace(/\s+/g, '').slice(0, 40);
  }

  /**
   * Member code → Partnership Annual paid by the chamber, no checkout. A code works once per browser and
   * never replaces a paid plan that is still running (its receipt and any Pass credit would be lost).
   * Result: { ok, reason: 'invalid' | 'used' | 'has_plan' | null, code, sub }.
   */
  function redeemMemberCode(code, today, usedCodes, currency, currentSub) {
    const c = normalizeMemberCode(code);
    if (!DEMO_MEMBER_CODES.includes(c)) return { ok: false, reason: 'invalid', code: c, sub: null };
    if ((usedCodes || []).includes(c)) return { ok: false, reason: 'used', code: c, sub: null };
    const cur = normalizeSubscription(currentSub);
    if (cur && cur.provider !== 'chamber' && subscriptionActive(cur, today)) return { ok: false, reason: 'has_plan', code: c, sub: null };
    return {
      ok: true, reason: null, code: c,
      sub: {
        plan: CHAMBER.plan, period: 'monthly', provider: 'chamber', method: 'member_code',
        startedAt: today, expiresAt: addDays(today, CHAMBER.days), receiptId: '',
        amount: 0, currency: currency === 'IDR' ? 'IDR' : 'EUR', credit: 0
      }
    };
  }

  function subscriptionActive(sub, today) {
    const s = normalizeSubscription(sub);
    return !!(s && s.expiresAt && today <= s.expiresAt);
  }

  /* ——— Workshops ——— */

  /** Free seats left: Pass 1, Annual 2 (one per company), counted within the current subscription. */
  function freeSeatsLeft(plan, sub, purchases, today) {
    const p = PLANS[plan];
    if (!p || !p.seats) return 0;
    const s = normalizeSubscription(sub);
    const from = s && s.plan === plan && subscriptionActive(s, today) ? s.startedAt : '';
    const used = (purchases || []).filter(x => x && x.kind === 'workshop' && x.free && (!from || x.date >= from)).length;
    return Math.max(0, p.seats - used);
  }

  /** Free expert sessions left on Annual or Pro, counted within the current subscription year. */
  function freeExpertLeft(plan, sub, purchases, today) {
    const allowance = plan === 'pro' ? PRO_FREE_EXPERT.per : plan === 'annual' ? ANNUAL_FREE_EXPERT.per : 0;
    if (!allowance) return 0;
    const s = normalizeSubscription(sub);
    const from = s && s.plan === plan && subscriptionActive(s, today) ? s.startedAt : '';
    const used = (purchases || []).filter(x => x && x.kind === 'expert' && x.free && (!from || x.date >= from)).length;
    return Math.max(0, allowance - used);
  }

  function workshopsFor(series) {
    return WORKSHOPS.filter(w => w.audience === 'both' || w.audience === series);
  }

  /* ——— Upsell to Annual ——— */

  /** 'first_order' after the trial order or first shipment; 'pass_ending' 14 days before the Pass ends. */
  function upsellReason(plan, c, sub, today) {
    if (plan === 'annual' || plan === 'pro') return null;
    const runs = c && c.partnerRun && typeof c.partnerRun === 'object' ? Object.values(c.partnerRun) : [];
    const ordered = runs.some(r => r && r.milestones && ['trial_order', 'first_shipment'].some(k => r.milestones[k] && r.milestones[k].status === 'done'));
    if (ordered && (plan === 'free' || plan === 'pass')) return 'first_order';
    const s = normalizeSubscription(sub);
    if (plan === 'pass' && s && s.plan === 'pass' && s.expiresAt && today) {
      const left = daysBetween(today, s.expiresAt);
      if (left >= 0 && left <= PASS_ENDING_DAYS) return 'pass_ending';
    }
    return null;
  }

  global.TBBilling = {
    PLANS, PLAN_ORDER, PLAN_FEATURES, PROVIDERS, METHOD_MARKS, PAYMENT_SOURCE_DE, EXPERT_PACKAGES, EXPERT_SERVICES, EXPERT_LANGS,
    ANNUAL_FREE_EXPERT, PRO_FREE_EXPERT, WORKSHOPS,
    PASS_CREDIT_GRACE_DAYS, PASS_ENDING_DAYS, EXPERT_SHARE,
    CHAMBER, DEMO_MEMBER_CODES, CHAMBER_SAMPLE, HOTEL_REFERRAL, chamberPerMember, normalizeMemberCode, redeemMemberCode,
    isoDay, addDays, daysBetween, providerForCountry, currencyForProvider, providerForCurrency, methodsForCurrency, planPrice, planDays, itemPrice,
    expertPackage, workshop, normalizeSubscription, receiptId, passCredit, checkoutAmount, activate,
    planTeamSeats, planStorageBytes, planFeature, planIncludesWorkspace, planIncludesOps, suggestedUpgrade,
    subscriptionActive, freeSeatsLeft, freeExpertLeft, workshopsFor, upsellReason
  };
})(typeof window !== 'undefined' ? window : globalThis);
