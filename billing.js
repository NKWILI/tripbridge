/* PartPakt — Plans page, demo checkout (Stripe for Germany, Midtrans for Indonesia), Expert Support,
 * workshops and the upsell to Partnership Annual (Group C).
 * DEMO ONLY: no payment is taken, no card or bank details are asked for.
 * Method marks are drawn wordmarks (PayPal, Visa, Mastercard, GoPay, OVO), not official logo files.
 * Stored: state.subscription, state.purchases, state.receiptSeq, state.upsellShown, state.memberCodesUsed (nothing personal).
 * Group D: chamber licence with member codes and the chamber view (counts only), referral fee for partner hotels.
 */
(function () {
  if (!window.TBBilling) return;
  const B = window.TBBilling;
  const TB = window.TBCase || null;
  const ID_RE = /^[a-z_]{2,20}$/;

  const ui = { currency: null, period: 'monthly', highlight: null, more: false, chamberView: false, codeMsg: '' };
  const co = { item: null, step: 1, method: '', failed: false, done: null, returnFocus: null, returnKey: '' };

  /* ——— Helpers ——— */

  function ac() {
    return typeof window.activeCase === 'function' ? window.activeCase() : null;
  }

  function lang() {
    return ['en', 'de', 'id'].includes(state.lang) ? state.lang : 'en';
  }

  function todayIso() {
    return B.isoDay(new Date());
  }

  function homeCountry() {
    const c = ac();
    if (c && (c.originCountry === 'Indonesia' || c.originCountry === 'Germany')) return c.originCountry;
    return state.role === 'indonesian' ? 'Indonesia' : 'Germany';
  }

  function provider() {
    return B.providerForCountry(homeCountry());
  }

  function series() {
    return homeCountry() === 'Indonesia' ? 'id_de' : 'de_id';
  }

  function pageCurrency() {
    return ui.currency || B.currencyForProvider(provider());
  }

  function fmt(amount, currency) {
    const loc = lang() === 'de' ? 'de-DE' : lang() === 'id' ? 'id-ID' : 'en-GB';
    const n = Number(amount || 0).toLocaleString(loc, { maximumFractionDigits: 0 });
    if (currency === 'IDR') return `Rp\u00a0${n}`;
    return lang() === 'en' ? `€${n}` : `${n}\u00a0€`;
  }

  function fmtDay(iso) {
    if (!iso) return '';
    const loc = lang() === 'de' ? 'de-DE' : lang() === 'id' ? 'id-ID' : 'en-GB';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function currentPlan() {
    return TB && TB.normalizeDemoPlan ? TB.normalizeDemoPlan(state.demoPlan) : 'free';
  }

  function sub() {
    return B.normalizeSubscription(state.subscription);
  }

  function purchases() {
    if (!Array.isArray(state.purchases)) state.purchases = [];
    if (state.purchases.some(p => !p || typeof p !== 'object')) state.purchases = state.purchases.filter(p => p && typeof p === 'object');
    return state.purchases;
  }

  function save() {
    if (typeof persist === 'function') persist();
  }

  function itemCurrency() {
    return B.currencyForProvider(provider());
  }

  function upcomingWorkshops() {
    const today = todayIso();
    return B.workshopsFor(series()).filter(w => w.date >= today);
  }

  function periodLabel(plan, period) {
    if (plan === 'intel') return t(period === 'yearly' ? 'bill_period_yearly' : 'bill_period_monthly');
    if (plan === 'pro') return t('bill_period_annual');
    return t('bill_period_' + plan);
  }

  /* ——— Plans page ——— */

  function priceBlock(plan, currency) {
    if (plan === 'free') return `<p class="bl-price"><strong>${safe(fmt(0, currency))}</strong></p>`;
    const per = plan === 'pass' ? t('bill_per_90')
      : (plan === 'annual' || plan === 'pro') ? t('bill_per_year')
      : t(ui.period === 'yearly' ? 'bill_per_year' : 'bill_per_month');
    return `<p class="bl-price"><strong>${safe(fmt(B.planPrice(plan, currency, ui.period), currency))}</strong> <span>${safe(per)}</span></p>`;
  }

  const FEATURES = { free: 3, pass: 5, annual: 6, pro: 6, intel: 3 };

  function planCard(plan, currency) {
    const cur = currentPlan() === plan;
    const s = sub();
    const until = cur && s && s.plan === plan && s.expiresAt ? `<p class="bl-until">${safe(t('bill_active_until', { date: fmtDay(s.expiresAt) }))}</p>` : '';
    const hl = ui.highlight === plan;
    const list = Array.from({ length: FEATURES[plan] || 3 }, (_, i) => `<li>${tbIcon('check', 14)} ${safe(t(`bill_feat_${plan}_${i + 1}`))}</li>`).join('');
    const featured = plan === 'pro' || plan === 'annual';
    const btn = cur
      ? `<span class="bl-current">${safe(t('bill_current'))}</span>`
      : plan === 'free' ? '' : `<button type="button" class="btn${hl || featured ? '' : ' outline'}" data-co="plan:${plan}" onclick="openCheckout('plan','${plan}')">${safe(t('bill_choose'))}</button>`;
    return `<article class="bl-plan${cur ? ' is-current' : ''}${hl ? ' is-highlight' : ''}${plan === 'pro' ? ' is-pro' : plan === 'annual' ? ' is-annual' : ''}" aria-labelledby="blPlan_${plan}">
      ${hl ? `<span class="bl-flag">${safe(t('bill_highlight'))}</span>`
        : plan === 'pro' ? `<span class="bl-flag">${safe(t('bill_flag_pro'))}</span>`
        : plan === 'annual' ? `<span class="bl-flag is-soft">${safe(t('bill_after_agreement'))}</span>` : ''}
      <h2 id="blPlan_${plan}">${safe(t('plan_' + plan))}</h2>
      ${priceBlock(plan, currency)}
      ${plan === 'intel' ? `<div class="bl-seg" role="group" aria-label="${safe(t('bill_billing_period'))}">
        <button type="button" aria-pressed="${ui.period === 'monthly'}" onclick="setBillPeriod('monthly')">${safe(t('bill_monthly'))}</button>
        <button type="button" aria-pressed="${ui.period === 'yearly'}" onclick="setBillPeriod('yearly')">${safe(t('bill_yearly'))}</button></div>` : ''}
      <ul class="bl-feats">${list}</ul>
      ${until}
      <div class="bl-plan-cta">${btn}</div>
    </article>`;
  }

  function compareHtml() {
    const tick = (v) => v === true ? '✓' : v === false ? '–' : v;
    const rows = [
      ['bill_cmp_mi', [t('bill_cmp_limited'), '✓', '✓', '✓', '✓']],
      ['bill_cmp_discovery', [t('bill_cmp_limited'), '✓', '✓', '✓', '✓']],
      ['bill_cmp_ready', [t('bill_cmp_limited'), '✓', '✓', '✓', '✓']],
      ['bill_cmp_culture', [t('bill_cmp_basic'), '✓', '✓', '✓', '–']],
      ['bill_cmp_trip', [t('bill_cmp_limited'), '✓', '✓', '✓', '–']],
      ['bill_cmp_workspace', ['–', t('bill_cmp_preview'), '✓', '✓', '–']],
      ['bill_cmp_tasks', ['–', '–', '✓', '✓', '–']],
      ['bill_cmp_comms', ['–', '✓', '✓', '✓', '–']],
      ['bill_cmp_storage', ['–', t('bill_cmp_limited'), '5 GB', '25 GB', '–']],
      ['bill_cmp_orders', ['–', '–', '✓', '✓', '–']],
      ['bill_cmp_agreements', ['–', '–', '✓', '✓', '–']],
      ['bill_cmp_team', ['1', '2', '5', '15', '–']],
      ['bill_cmp_experts', [t('bill_cmp_paid'), t('bill_cmp_paid'), '1', '2', '–']],
      ['bill_cmp_alerts', ['–', '–', '–', '–', '✓']]
    ].map(([k, v]) => [k, v.map(tick)]);
    return `<details class="bl-compare"${ui.more ? ' open' : ''} ontoggle="billCompareToggled(this.open)">
      <summary>${safe(t('bill_compare'))}</summary>
      <div class="bl-table-wrap"><table class="bl-table">
        <thead><tr><th scope="col"><span class="sr-only">${safe(t('bill_feature'))}</span></th>${B.PLAN_ORDER.map(p => `<th scope="col">${safe(t('plan_' + p))}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([k, v]) => `<tr><th scope="row">${safe(t(k))}</th>${v.map(x => `<td>${safe(x)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </details>`;
  }

  function workshopsHtml() {
    const currency = itemCurrency();
    const plan = currentPlan();
    const seats = B.freeSeatsLeft(plan, state.subscription, purchases(), todayIso());
    const booked = new Set(purchases().filter(p => p.kind === 'workshop').map(p => p.itemId));
    return `<section class="bl-sec" aria-labelledby="blWsTitle">
      <h2 id="blWsTitle">${safe(t('bill_ws_title'))}</h2>
      <p class="muted">${safe(t('bill_ws_lead'))}</p>
      <ul class="bl-list">${upcomingWorkshops().map(w => {
        const isBooked = booked.has(w.id);
        const action = isBooked
          ? `<span class="bl-booked">${tbIcon('check', 14)} ${safe(t('bill_ws_booked'))}</span>`
          : seats > 0
            ? `<button type="button" class="btn small" onclick="bookWorkshop('${w.id}')">${safe(t('bill_ws_free_seat', { n: seats }))}</button>`
            : `<button type="button" class="btn small outline" data-co="workshop:${w.id}" onclick="openCheckout('workshop','${w.id}')">${safe(t('bill_ws_book', { price: fmt(B.itemPrice(w, currency), currency) }))}</button>`;
        return `<li class="bl-item">
          <div class="bl-item-text">
            <strong>${safe(t('bill_ws_' + w.id))}</strong>
            <span class="bl-meta">${safe(fmtDay(w.date))} · ${safe(t('bill_ws_planned'))} · ${safe(t('bill_ws_aud_' + w.audience))} · ${safe(t('bill_ws_online'))}</span>
          </div>
          ${action}
        </li>`;
      }).join('')}</ul>
    </section>`;
  }

  function expertHtml() {
    const currency = itemCurrency();
    const services = B.EXPERT_SERVICES || [];
    return `<section class="bl-sec" aria-labelledby="blExTitle">
      <h2 id="blExTitle">${safe(t('bill_ex_title'))}</h2>
      <p class="muted">${safe(t('bill_ex_lead'))}</p>
      <ul class="bl-list">${services.map(s => `<li class="bl-item">
        <div class="bl-item-text">
          <strong>${safe(t('bill_svc_' + s.id))}</strong>
          <span class="bl-meta">${safe(t('bill_svc_' + s.id + '_desc'))}</span>
        </div>
        <span class="bl-ex-price">${safe(s.id === 'contract_review' ? t('bill_svc_from', { price: fmt(s.eur === undefined ? B.itemPrice(s, currency) : (currency === 'IDR' ? s.idr : s.eur), currency) }) : fmt(currency === 'IDR' ? s.idr : s.eur, currency))}</span>
      </li>`).join('')}</ul>
      <p class="bl-meta">${safe(t('bill_ex_annual_free'))}</p>
      <p class="bl-meta">${safe(t('bill_ex_pro_free'))}</p>
      <div class="bl-ex-actions">
        <button type="button" class="btn small" onclick="openExpertFlow()">${safe(t('ex_book_cta'))}</button>
        <button type="button" class="btn small outline" onclick="go('experts')">${safe(t('ex_meet_team'))}</button>
      </div>
      <p class="bl-note">${safe(t('bill_ex_not_legal'))} ${safe(t('bill_ex_share'))}</p>
    </section>`;
  }

  function purchasesHtml() {
    const s = sub();
    const rows = [];
    if (s && s.provider === 'chamber') rows.push({ id: '', label: `${t('plan_' + s.plan)} · ${t('bill_ch_member')}`, date: s.startedAt, text: t('bill_paid_by_chamber') });
    else if (s && s.receiptId) rows.push({ id: s.receiptId, label: `${t('plan_' + s.plan)} · ${periodLabel(s.plan, s.period)}`, amount: s.amount, currency: s.currency, date: s.startedAt });
    purchases().slice().reverse().forEach(p => {
      const ex = p.kind === 'expert' && window.TBExperts ? window.TBExperts.expert(p.expertId) : null;
      const label = p.kind === 'workshop' ? t('bill_ws_' + p.itemId) : `${t('bill_ex_' + p.itemId)}${ex ? ' · ' + ex.name : ''}`;
      rows.push({ id: p.receiptId, label, amount: p.free ? 0 : p.amount, currency: p.currency, date: p.date, free: p.free, text: ex && p.free ? t('ex_paid_free') : '' });
    });
    return `<section class="bl-sec" aria-labelledby="blMyTitle">
      <h2 id="blMyTitle">${safe(t('bill_my_title'))}</h2>
      ${rows.length ? `<ul class="bl-receipts">${rows.map(r => `<li><span class="bl-mono">${safe(r.id || '—')}</span> <span>${safe(r.label)}</span> <span class="bl-meta">${safe(fmtDay(r.date))} · ${safe(r.text || (r.free ? t('bill_free_seat_used') : fmt(r.amount, r.currency)))}</span></li>`).join('')}</ul>`
        : `<p class="muted">${safe(t('bill_my_empty'))}</p>`}
    </section>`;
  }

  /* ——— Group D: chambers and hotels ——— */

  function usedCodes() {
    if (!Array.isArray(state.memberCodesUsed)) state.memberCodesUsed = [];
    state.memberCodesUsed = state.memberCodesUsed.filter(x => typeof x === 'string').slice(-20);
    return state.memberCodesUsed;
  }

  function chamberHtml(currency) {
    const C = B.CHAMBER;
    const s = sub();
    const active = s && s.provider === 'chamber' && B.subscriptionActive(s, todayIso()) && currentPlan() === 'annual';
    const msg = ui.codeMsg ? `<p class="bl-warn" id="blChMsg" role="alert">${safe(ui.codeMsg === 'bill_ch_has_plan' && s ? t(ui.codeMsg, { plan: t('plan_' + s.plan), date: fmtDay(s.expiresAt) }) : t(ui.codeMsg))}</p>` : '';
    return `<section class="bl-sec bl-chamber" aria-labelledby="blChTitle">
      <h2 id="blChTitle">${safe(t('bill_ch_title'))}</h2>
      <p>${safe(t('bill_ch_lead', { chamber: t('bill_ch_name'), plan: t('plan_annual') }))}</p>
      <p class="bl-price"><strong>${safe(fmt(B.itemPrice(C, currency), currency))}</strong> <span>${safe(t('bill_ch_price', { seats: C.seats, each: fmt(B.chamberPerMember(currency), currency) }))}</span></p>
      <p class="bl-meta">${safe(t('bill_ch_status'))} ${safe(t('bill_ch_fictional'))}</p>
      ${active ? `<p class="bl-ch-ok">${tbIcon('check', 15)} ${safe(t('bill_ch_active', { plan: t('plan_annual'), date: fmtDay(s.expiresAt) }))}</p>`
        : `<form class="bl-ch-form" onsubmit="redeemMemberCodeUi(event)">
        <label for="blChCode">${safe(t('bill_ch_code_label'))}</label>
        <div class="bl-ch-row">
          <input id="blChCode" class="field" maxlength="40" autocomplete="off" spellcheck="false" aria-describedby="blChHint${ui.codeMsg ? ' blChMsg' : ''}"${ui.codeMsg ? ' aria-invalid="true"' : ''}>
          <button type="submit" class="btn small">${safe(t('bill_ch_redeem'))}</button>
        </div>
        <p id="blChHint" class="bl-meta">${safe(t('bill_ch_code_hint', { code: B.DEMO_MEMBER_CODES[0] }))}</p>
        ${msg}
      </form>`}
      <button type="button" class="btn small outline" id="blChViewBtn" aria-expanded="${ui.chamberView}" aria-controls="blChView" onclick="toggleChamberView()">${safe(t(ui.chamberView ? 'bill_ch_view_close' : 'bill_ch_view_open'))}</button>
      ${ui.chamberView ? chamberViewHtml() : ''}
    </section>`;
  }

  /** This browser's case only: direction and a count of open readiness gaps. No names. */
  function ownCaseLine() {
    const c = ac();
    if (!c || !TB || !c.originCountry) return t('bill_ch_real_none');
    const dir = c.originCountry === 'Indonesia' ? 'id_de' : 'de_id';
    const ids = Object.keys(c.partnerReadiness || {});
    // readinessGaps migrates the answers it reads; count on a copy so the Plans page never changes the case.
    const copy = ids.length ? JSON.parse(JSON.stringify(c)) : c;
    const gaps = TB.readinessGaps ? ids.reduce((n, id) => n + TB.readinessGaps(copy, id).length, 0) : 0;
    return t(gaps === 1 ? 'bill_ch_real_line_one' : 'bill_ch_real_line', { direction: t('bill_ch_dir_' + dir), count: gaps });
  }

  function chamberViewHtml() {
    const S = B.CHAMBER_SAMPLE;
    const free = B.CHAMBER.seats - S.seatsUsed;
    const sample = `<span class="bl-sample">${safe(t('bill_ch_sample'))}</span>`;
    return `<div class="bl-chview" id="blChView" role="region" aria-labelledby="blChViewTitle">
      <h3 id="blChViewTitle">${safe(t('bill_ch_view_title'))}</h3>
      <p class="muted">${safe(t('bill_ch_view_lead'))}</p>
      <dl class="bl-chview-grid">
        <div><dt>${safe(t('bill_ch_seats'))} ${sample}</dt><dd>${safe(t('bill_ch_seats_val', { used: S.seatsUsed, free }))}</dd></div>
        <div><dt>${safe(t('bill_ch_dir'))} ${sample}</dt><dd>${safe(t('bill_ch_dir_de_id'))}: ${S.cases.de_id}<br>${safe(t('bill_ch_dir_id_de'))}: ${S.cases.id_de}</dd></div>
      </dl>
      <h4>${safe(t('bill_ch_gaps'))} ${sample}</h4>
      <ol class="bl-chview-gaps">${S.gaps.map(g => `<li><span>${safe(t('bill_ch_gap_' + g.id))}</span> <span class="bl-meta">${safe(t('bill_ch_gap_count', { count: g.count }))}</span></li>`).join('')}</ol>
      <p class="bl-ch-real"><strong>${safe(t('bill_ch_real'))}:</strong> ${safe(ownCaseLine())}</p>
    </div>`;
  }

  function hotelsHtml() {
    const pct = Math.round(B.HOTEL_REFERRAL.rate * 100);
    const rate = lang() === 'de' ? `${pct}\u00a0%` : `${pct}%`;
    return `<section class="bl-sec" aria-labelledby="blHtTitle">
      <h2 id="blHtTitle">${safe(t('bill_ht_title'))}</h2>
      <p>${safe(t('bill_ht_lead', { rate }))}</p>
      <p class="bl-meta">${safe(t('bill_ht_note'))}</p>
    </section>`;
  }

  window.redeemMemberCodeUi = function (e) {
    if (e) e.preventDefault();
    const input = byId('blChCode');
    const res = B.redeemMemberCode(input ? input.value : '', todayIso(), usedCodes(), B.currencyForProvider(provider()), state.subscription);
    if (!res.ok) {
      ui.codeMsg = { used: 'bill_ch_used', has_plan: 'bill_ch_has_plan' }[res.reason] || 'bill_ch_invalid';
      window.renderPlans();
      const again = byId('blChCode');
      if (again) { again.value = input ? input.value : ''; again.focus(); }
      return;
    }
    ui.codeMsg = '';
    usedCodes().push(res.code);
    state.subscription = res.sub;
    state.demoPlan = 'annual';
    save();
    toast(t('bill_ch_active', { plan: t('plan_annual'), date: fmtDay(res.sub.expiresAt) }));
    window.render();
    const btn = byId('blChViewBtn');
    if (btn) btn.focus();
  };

  window.toggleChamberView = function () {
    ui.chamberView = !ui.chamberView;
    window.renderPlans();
    const btn = byId('blChViewBtn');
    if (btn) btn.focus();
  };

  window.renderPlans = function () {
    const host = byId('plansWorkspace');
    if (!host) return;
    if (byId('plansPageTitle')) byId('plansPageTitle').textContent = t('title_plans');
    if (byId('plansPageLead')) byId('plansPageLead').textContent = t('bill_lead');
    const currency = pageCurrency();
    host.innerHTML = `
      <div class="bl-top">
        <p class="bl-demo" role="note">${tbIcon('shield-check', 15)} ${safe(t('bill_demo_note'))}</p>
        <div class="bl-seg" role="group" aria-label="${safe(t('bill_currency'))}">
          <button type="button" aria-pressed="${currency === 'EUR'}" onclick="setBillCurrency('EUR')">€ EUR</button>
          <button type="button" aria-pressed="${currency === 'IDR'}" onclick="setBillCurrency('IDR')">Rp IDR</button>
        </div>
      </div>
      <div class="bl-plans">${B.PLAN_ORDER.map(p => planCard(p, currency)).join('')}</div>
      <p class="bl-note">${safe(t('bill_tax_note'))} ${safe(t('bill_pay_with', { provider: t('bill_prov_' + B.providerForCurrency(currency)) }))}
        <button type="button" class="lx-linkbtn" onclick="openPlanSwitcher()">${safe(t('bill_switch_instant'))}</button></p>
      ${compareHtml()}
      ${workshopsHtml()}
      ${expertHtml()}
      ${chamberHtml(currency)}
      ${hotelsHtml()}
      ${purchasesHtml()}`;
  };

  window.openPlans = function (highlight) {
    ui.highlight = B.PLANS[highlight] ? highlight : null;
    if (currentPage !== 'plans') go('plans');
    else window.renderPlans();
    const target = ui.highlight && document.querySelector(`#blPlan_${ui.highlight}`);
    if (target) target.scrollIntoView({ block: 'center' });
  };

  window.setBillCurrency = function (c) {
    if (c !== 'EUR' && c !== 'IDR') return;
    ui.currency = c;
    if (co.method && !B.methodsForCurrency(c).includes(co.method)) {
      co.method = '';
      co.failed = false;
    }
    if (byId('plansWorkspace')) window.renderPlans();
    if (co.item) paintCheckout();
  };

  window.setBillPeriod = function (p) {
    if (p !== 'monthly' && p !== 'yearly') return;
    ui.period = p;
    window.renderPlans();
  };

  window.billCompareToggled = function (open) {
    ui.more = !!open;
  };

  /* ——— Checkout (demo) ——— */

  function itemFor(kind, id, extra) {
    if (kind === 'plan' && B.PLANS[id] && id !== 'free') return { kind, id, period: id === 'intel' ? ui.period : '' };
    if (kind === 'workshop' && B.workshop(id)) return { kind, id };
    // Expert bookings come from the booking panel (experts.js), which hands over the whitelisted booking.
    if (kind === 'expert' && B.expertPackage(id) && extra && extra.booking) return { kind, id, booking: extra.booking, flow: true };
    return null;
  }

  function itemTitle(item) {
    if (item.kind === 'plan') return `${t('plan_' + item.id)} · ${periodLabel(item.id, item.period)}`;
    if (item.kind === 'workshop') return `${t('bill_ws_' + item.id)} · ${fmtDay(B.workshop(item.id).date)}`;
    return typeof window.tbExpertItemTitle === 'function' ? window.tbExpertItemTitle(item.id, item.booking) : t('bill_ex_' + item.id);
  }

  function amountFor(item) {
    const currency = pageCurrency();
    if (item.kind === 'plan') return Object.assign({ currency }, B.checkoutAmount(item.id, item.period, currency, state.subscription, todayIso()));
    const src = item.kind === 'workshop' ? B.workshop(item.id) : B.expertPackage(item.id);
    const base = B.itemPrice(src, currency);
    return { currency, base, credit: 0, total: base };
  }

  /** Only one plan is active at a time; Pass → Annual/Pro is the credited upgrade, anything else replaces. */
  function replaceWarning(item) {
    const now = currentPlan();
    if (item.kind !== 'plan' || now === 'free' || now === item.id) return '';
    if (now === 'pass' && (item.id === 'annual' || item.id === 'pro')) return '';
    return `<p class="bl-warn" role="note">${tbIcon('lightbulb', 15)} ${safe(t('bill_co_replace', { plan: t('plan_' + now) }))}</p>`;
  }

  /** Soft upgrade modal when a Partner Workspace feature needs a higher plan. */
  window.openUpgradeModal = function (feature, suggested) {
    const plan = currentPlan();
    const target = B.PLANS[suggested] ? suggested : (B.suggestedUpgrade ? B.suggestedUpgrade(plan, feature) : 'annual');
    const back = byId('checkoutback');
    const box = byId('checkoutBody');
    if (!back || !box) {
      if (typeof openPlans === 'function') openPlans(target);
      return;
    }
    box.innerHTML = `<div class="bl-upgrade" role="dialog" aria-labelledby="blUpTitle">
      <h2 id="blUpTitle">${safe(t('bill_upgrade_title'))}</h2>
      <p>${safe(t('bill_upgrade_body', { feature: t('bill_up_' + (feature || 'workspace')), plan: t('plan_' + target) }))}</p>
      <p class="sw-demo-note">${safe(t('bill_upgrade_demo'))}</p>
      <div class="ops-actions">
        <button type="button" class="btn outline" onclick="closeCheckout()">${safe(t('bill_upgrade_later'))}</button>
        <button type="button" class="btn outline" onclick="closeCheckout();setDemoPlan('${target}')">${safe(t('bill_upgrade_try', { plan: t('plan_' + target) }))}</button>
        <button type="button" class="btn" onclick="closeCheckout();openCheckout('plan','${target}')">${safe(t('bill_upgrade_buy'))}</button>
      </div>
    </div>`;
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
    const title = byId('checkoutTitle');
    if (title) title.textContent = t('bill_upgrade_title');
  };

  window.planAllowsFeature = function (feature) {
    const plan = currentPlan();
    const v = B.planFeature ? B.planFeature(plan, feature) : true;
    return v === true || v === 'preview' || v === 'limited';
  };

  function stepsHtml() {
    return `<ol class="bl-steps" aria-label="${safe(t('bill_co_progress'))}">${[1, 2, 3].map(n => `<li class="${co.step === n ? 'is-on' : co.step > n ? 'is-done' : ''}"${co.step === n ? ' aria-current="step"' : ''}>${safe(t('bill_co_s' + n))}</li>`).join('')}</ol>`;
  }

  const MARK_WORD = { paypal: 'PayPal', visa: 'Visa', mastercard: 'Mastercard', gopay: 'GoPay', ovo: 'OVO' };

  function currencySwitchHtml() {
    const currency = pageCurrency();
    return `<div class="bl-seg bl-seg-co" role="group" aria-label="${safe(t('bill_currency'))}">
      <button type="button" aria-pressed="${currency === 'EUR'}" onclick="setBillCurrency('EUR')">€ EUR</button>
      <button type="button" aria-pressed="${currency === 'IDR'}" onclick="setBillCurrency('IDR')">Rp IDR</button>
    </div>`;
  }

  function marksHtml(method) {
    const marks = B.METHOD_MARKS[method] || [method];
    return `<span class="bl-marks" aria-hidden="true">${marks.map(mark => `<span class="bl-mark bl-mark-${mark}">${safe(MARK_WORD[mark] || mark)}</span>`).join('')}</span>`;
  }

  function payGuideHtml(currency) {
    if (currency === 'IDR') {
      return `<div class="bl-guide-wrap"><p class="bl-guide-label">${safe(t('bill_co_guide_label'))}</p><ol class="bl-guide">${[1, 2, 3].map(n => `<li>${safe(t('bill_co_id_' + n))}</li>`).join('')}</ol><p class="bl-secure">${safe(t('bill_co_secure'))}</p><p class="bl-src">${safe(t('bill_co_src_id'))}</p></div>`;
    }
    const src = B.PAYMENT_SOURCE_DE;
    return `<div class="bl-guide-wrap"><p class="bl-guide">${safe(t('bill_co_hint_de'))}</p><p class="bl-secure">${safe(t('bill_co_secure'))}</p><p class="bl-src">${safe(t('bill_co_src_de'))} <a href="${src.url}" target="_blank" rel="noopener noreferrer">${safe(t('bill_co_src_link'))}</a></p></div>`;
  }

  function paintCheckout() {
    const box = byId('checkoutBody');
    if (!box || !co.item) return;
    const item = co.item;
    const a = amountFor(item);
    const prov = B.providerForCurrency(a.currency);
    const methods = B.methodsForCurrency(a.currency);
    box.classList.toggle('is-pay-id', a.currency === 'IDR');
    box.classList.toggle('is-pay-de', a.currency !== 'IDR');
    let body = '';
    if (co.step === 1) {
      body = `${currencySwitchHtml()}<dl class="bl-sum">
          <div><dt>${safe(t('bill_co_item'))}</dt><dd>${safe(itemTitle(item))}</dd></div>
          <div><dt>${safe(t('bill_co_price'))}</dt><dd>${safe(fmt(a.base, a.currency))}</dd></div>
          ${a.credit ? `<div><dt>${safe(t('bill_co_credit'))}</dt><dd>− ${safe(fmt(a.credit, a.currency))}</dd></div>` : ''}
          <div class="is-total"><dt>${safe(t('bill_co_total'))}</dt><dd>${safe(fmt(a.total, a.currency))}</dd></div>
        </dl>
        ${replaceWarning(item)}
        <p class="bl-note">${safe(t('bill_tax_note'))}</p>
        <div class="modalfooter"><button type="button" class="btn outline" onclick="closeCheckout()">${safe(t('bill_co_cancel'))}</button>
          <button type="button" class="btn" id="coPrimary" onclick="checkoutStep(2)">${safe(t('bill_co_next'))}</button></div>`;
    } else if (co.step === 2) {
      body = `${currencySwitchHtml()}<fieldset class="bl-methods"><legend>${safe(t('bill_co_method'))}</legend>
          ${methods.map(m => `<label class="bl-method"><input type="radio" name="coMethod" value="${m}"${co.method === m ? ' checked' : ''} onchange="checkoutMethod('${m}')"> ${marksHtml(m)}<span class="sr-only">${safe(t('bill_m_' + m))}</span></label>`).join('')}
        </fieldset>
        ${payGuideHtml(a.currency)}
        <div class="bl-demo-box" role="note"><strong>${safe(t('bill_co_demo_title'))}</strong> ${safe(t('bill_co_demo_box', { provider: t('bill_prov_' + prov) }))}</div>
        ${co.failed ? `<p class="bl-error" role="alert">${safe(t('bill_co_failed'))}</p>` : ''}
        <div class="modalfooter bl-sim">
          <button type="button" class="btn outline" onclick="checkoutStep(1)">${safe(t('bill_co_back'))}</button>
          <button type="button" class="btn outline" onclick="checkoutSimulate(false)" ${co.method ? '' : 'disabled'}>${safe(t('bill_co_fail_btn'))}</button>
          <button type="button" class="btn" id="coPrimary" onclick="checkoutSimulate(true)" ${co.method ? '' : 'disabled'}>${safe(t('bill_co_ok_btn', { amount: fmt(a.total, a.currency) }))}</button>
        </div>`;
    } else {
      const d = co.done || {};
      body = `<div class="bl-receipt" role="status">
          <span class="bl-receipt-ic" aria-hidden="true">${tbIcon('check', 26)}</span>
          <p class="bl-mono">${safe(t('bill_co_receipt_no', { id: d.receiptId || '' }))}</p>
          <p><strong>${safe(d.line || '')}</strong></p>
          <p>${safe(t('bill_co_paid', { amount: fmt(d.amount, d.currency) }))} · ${safe(t('bill_m_' + co.method))}</p>
          <p class="bl-note">${safe(t('bill_co_demo_title'))} ${safe(t('bill_co_no_charge'))}</p>
        </div>
        <div class="modalfooter"><button type="button" class="btn" id="coPrimary" onclick="closeCheckout()">${safe(t('bill_co_close'))}</button></div>`;
    }
    byId('checkoutTitle').textContent = t('bill_co_title');
    box.innerHTML = stepsHtml() + body;
    const first = co.step === 2 ? (box.querySelector('input[name="coMethod"]:checked') || box.querySelector('input[name="coMethod"]')) : byId('coPrimary');
    if (first) first.focus();
  }

  window.openCheckout = function (kind, id, extra) {
    if (!ID_RE.test(String(kind)) || !ID_RE.test(String(id))) return;
    const item = itemFor(kind, id, extra);
    const back = byId('checkoutback');
    if (!item || !back) return;
    co.returnFocus = document.activeElement;
    co.returnKey = `${kind}:${id}`;
    co.item = item;
    co.step = 1;
    co.method = '';
    co.failed = false;
    co.done = null;
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
    paintCheckout();
  };

  window.closeCheckout = function () {
    const back = byId('checkoutback');
    if (back) {
      back.classList.remove('show');
      back.setAttribute('aria-hidden', 'true');
    }
    const wasDone = co.step === 3;
    const flow = co.item && co.item.flow;
    co.item = null;
    // Cancelled expert payment: back to the booking panel, which keeps its own focus.
    if (flow && typeof window.tbExpertCheckoutClosed === 'function') { window.tbExpertCheckoutClosed(); return; }
    if (wasDone && typeof window.render === 'function') window.render();
    restoreFocus();
  };

  /** After a purchase the page is redrawn: find the opener again, else the page heading. */
  function restoreFocus() {
    if (co.returnFocus && document.body.contains(co.returnFocus)) { co.returnFocus.focus(); return; }
    const again = co.returnKey && document.querySelector(`[data-co="${co.returnKey}"]`);
    if (again) { again.focus(); return; }
    const head = currentPage === 'plans' ? byId('plansPageTitle') : document.querySelector('.page.active h1, .page.active h2');
    if (head) {
      if (!head.hasAttribute('tabindex')) head.setAttribute('tabindex', '-1');
      head.focus();
    }
  }

  window.checkoutStep = function (n) {
    if (!co.item || ![1, 2].includes(n)) return;
    co.step = n;
    co.failed = false;
    paintCheckout();
  };

  window.checkoutMethod = function (m) {
    if (!B.methodsForCurrency(pageCurrency()).includes(m)) return;
    co.method = m;
    co.failed = false;
    paintCheckout();
  };

  function nextSeq() {
    state.receiptSeq = (Number(state.receiptSeq) || 0) + 1;
    return state.receiptSeq;
  }

  function nextReceipt(today) {
    return B.receiptId(nextSeq(), today);
  }

  window.checkoutSimulate = function (ok) {
    if (!co.item || !co.method || co.step !== 2) return;
    if (!ok) {
      co.failed = true;
      paintCheckout();
      return;
    }
    const item = co.item;
    const today = todayIso();
    const a = amountFor(item);
    if (!B.methodsForCurrency(a.currency).includes(co.method)) return;
    const prov = B.providerForCurrency(a.currency);
    let line = '';
    if (item.kind === 'plan') {
      state.subscription = B.activate(item.id, item.period, prov, co.method, today, nextSeq(), state.subscription);
      state.demoPlan = item.id;
      co.done = { receiptId: state.subscription.receiptId, amount: state.subscription.amount, currency: state.subscription.currency };
      line = t('bill_co_plan_active', { plan: t('plan_' + item.id), date: fmtDay(state.subscription.expiresAt) });
    } else {
      const rid = nextReceipt(today);
      const base = { kind: item.kind, itemId: item.id, receiptId: rid, date: today, amount: a.total, currency: a.currency, free: false };
      const p = item.kind === 'expert' && window.TBExperts ? window.TBExperts.toPurchase(base, item.booking) : base;
      if (!p) return;
      purchases().push(p);
      if (item.flow && typeof window.tbExpertBooked === 'function') {
        save();
        const back = byId('checkoutback');
        if (back) { back.classList.remove('show'); back.setAttribute('aria-hidden', 'true'); }
        co.item = null;
        window.tbExpertBooked(p, co.method);
        return;
      }
      co.done = { receiptId: rid, amount: a.total, currency: a.currency };
      line = t('bill_co_ws_done', { title: t('bill_ws_' + item.id), date: fmtDay(B.workshop(item.id).date) });
    }
    co.done.line = line;
    co.step = 3;
    save();
    paintCheckout();
  };

  /* ——— Workshops and Expert Support ——— */

  window.bookWorkshop = function (id) {
    const w = B.workshop(id);
    if (!w) return;
    const plan = currentPlan();
    if (B.freeSeatsLeft(plan, state.subscription, purchases(), todayIso()) <= 0) { window.openCheckout('workshop', id); return; }
    const today = todayIso();
    purchases().push({ kind: 'workshop', itemId: id, receiptId: nextReceipt(today), date: today, amount: 0, currency: itemCurrency(), free: true });
    save();
    toast(t('bill_co_ws_done', { title: t('bill_ws_' + id), date: fmtDay(w.date) }));
    if (currentPage === 'plans') window.renderPlans();
    if (currentPage === 'learn' && typeof window.renderLearn === 'function') window.renderLearn();
  };

  /** For experts.js: prices in the company's currency, the Annual free session and demo receipts. */
  window.TBBillUi = {
    fmt, fmtDay, currency: itemCurrency, purchases, save, currentPlan,
    freeExpertLeft: () => B.freeExpertLeft(currentPlan(), state.subscription, purchases(), todayIso()),
    nextReceipt: () => nextReceipt(todayIso())
  };

  /** "Go deeper: live workshop" card at the end of the matching video. */
  window.tbWorkshopCard = function (lessonId) {
    const w = B.WORKSHOPS.find(x => x.lessonId === lessonId);
    if (!w || w.date < todayIso()) return '';
    const booked = purchases().some(p => p.kind === 'workshop' && p.itemId === w.id);
    const seats = B.freeSeatsLeft(currentPlan(), state.subscription, purchases(), todayIso());
    const currency = B.currencyForProvider(provider());
    const action = booked
      ? `<span class="bl-booked">${tbIcon('check', 14)} ${safe(t('bill_ws_booked'))}</span>`
      : seats > 0
        ? `<button type="button" class="btn small" onclick="bookWorkshop('${w.id}')">${safe(t('bill_ws_free_seat', { n: seats }))}</button>`
        : `<button type="button" class="btn small outline" data-co="workshop:${w.id}" onclick="openCheckout('workshop','${w.id}')">${safe(t('bill_ws_book', { price: fmt(B.itemPrice(w, currency), currency) }))}</button>`;
    return `<div class="bl-deeper">
      <span class="bl-deeper-label">${safe(t('bill_ws_go_deeper'))}</span>
      <strong>${safe(t('bill_ws_' + w.id))}</strong>
      <span class="bl-meta">${safe(fmtDay(w.date))} · ${safe(t('bill_ws_planned'))} · ${safe(t('bill_ws_online'))}</span>
      ${action}
    </div>`;
  };

  /* ——— Upsell to Partnership Annual ——— */

  function upsellHtml() {
    const reason = B.upsellReason(currentPlan(), ac(), state.subscription, todayIso());
    if (!reason) return '';
    const currency = B.currencyForProvider(provider());
    const a = B.checkoutAmount('annual', '', currency, state.subscription, todayIso());
    const s = sub();
    const title = reason === 'first_order' ? t('bill_up_first_title') : t('bill_up_end_title', { date: fmtDay(s && s.expiresAt) });
    const body = reason === 'first_order' ? t('bill_up_first_body') : t('bill_up_end_body');
    const price = a.credit ? t('bill_up_credit', { price: fmt(a.total, currency) }) : t('bill_up_price', { price: fmt(a.base, currency) });
    return `<div class="bl-upsell" data-bl-upsell="1" role="note">
      <div class="bl-upsell-text"><strong>${safe(title)}</strong><span>${safe(body)}</span><span class="bl-upsell-price">${safe(price)}</span></div>
      <button type="button" class="btn" data-co="plan:annual" onclick="openCheckout('plan','annual')">${safe(t('bill_up_btn'))}</button>
    </div>`;
  }

  function placeUpsell(host, where) {
    if (!host) return;
    const old = host.querySelector(':scope > [data-bl-upsell]');
    const html = upsellHtml();
    if (old) old.remove();
    if (html) host.insertAdjacentHTML(where, html);
  }

  /** One plan message in the Partner Workspace, on Overview only: the other tabs are for work. */
  function placeRunUpsell(ws) {
    if (!ws || window.getRunTab() !== 'overview') return;
    placeUpsell(ws, 'afterbegin');
    const banner = ws.querySelector('[data-bl-upsell] ~ .prun-plan-banner');
    if (banner) banner.remove();
  }

  function maybeToastUpsell() {
    const reason = B.upsellReason(currentPlan(), ac(), state.subscription, todayIso());
    if (reason !== 'first_order') return;
    if (!state.upsellShown || typeof state.upsellShown !== 'object') state.upsellShown = {};
    if (state.upsellShown.first_order) return;
    state.upsellShown.first_order = todayIso();
    save();
    toast(t('bill_up_toast'));
  }

  function injectUpsell() {
    const dash = byId('dashboard');
    const stats = dash && dash.querySelector(':scope > .stats');
    if (stats) {
      const old = dash.querySelector(':scope > [data-bl-upsell]');
      if (old) old.remove();
      const html = upsellHtml();
      if (html) stats.insertAdjacentHTML('afterend', html);
    }
    const ws = byId('partnershipWorkspace');
    if (currentPage === 'partnership' && !(ws && ws.querySelector('.prun-preview'))) placeRunUpsell(ws);
  }

  /* ——— Demo plan end ——— */

  function expireIfNeeded() {
    const s = sub();
    if (s && s.plan === currentPlan() && s.expiresAt && todayIso() > s.expiresAt) {
      state.demoPlan = 'free';
      save();
      return true;
    }
    return false;
  }

  /* ——— Wiring ——— */

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    if (currentPage !== 'plans') { ui.highlight = null; ui.codeMsg = ''; }
    if (currentPage === 'plans') window.renderPlans();
    injectUpsell();
    maybeToastUpsell();
  };

  const prevRun = window.renderPartnership;
  if (typeof prevRun === 'function') {
    window.renderPartnership = function () {
      const out = prevRun.apply(this, arguments);
      const ws = byId('partnershipWorkspace');
      if (ws && ws.querySelector('.prun-preview')) return out;
      placeRunUpsell(ws);
      maybeToastUpsell();
      return out;
    };
  }

  const prevSetPlan = window.setDemoPlan;
  if (typeof prevSetPlan === 'function') {
    window.setDemoPlan = function () {
      const out = prevSetPlan.apply(this, arguments);
      if (currentPage === 'plans') window.renderPlans();
      injectUpsell();
      return out;
    };
  }

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (byId('checkoutback') && byId('checkoutback').classList.contains('show')) window.closeCheckout();
  });

  // Trade preparation and readiness may have rendered before this file loaded: draw their expert lines now.
  if (expireIfNeeded() || ['trade', 'readiness'].includes(currentPage)) window.render();
  window.renderPlans();
  injectUpsell();
})();
