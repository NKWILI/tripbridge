/* PartPakt — Experts page and the expert booking panel (demo).
 * Need → matched expert and what they will explain → time → payment (billing.js checkout) → booked.
 * Every expert is fictional; payment is simulated; bookings are stored in state.purchases (kind 'expert')
 * with whitelisted fields only (TBExperts.normalizeBooking) — no free text, nothing about the user.
 */
(function () {
  if (!window.TBExperts || !window.TBBilling) return;
  const X = window.TBExperts;
  const B = window.TBBilling;
  const TB = window.TBCase || null;
  const DEMO_LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);
  const RECEIPT_RE = /^DEMO-\d{4}-\d{4}$/;

  const flow = { step: 1, need: 'customs_code', productId: '', situation: 'exploring', lang: '', expertId: '', format: '', slot: '', showAlt: false, booking: null, returnFocus: null };
  const filters = { need: '', lang: '' };

  /* ——— Helpers ——— */

  function U() {
    return window.TBBillUi || null;
  }

  function ac() {
    return typeof window.activeCase === 'function' ? window.activeCase() : null;
  }

  /** The sales or sourcing route already picked in Market Intelligence, as its card title; '' when none. */
  function pickedRoute() {
    const c = ac();
    const id = c && c.entryStrategy;
    if (!id || !/^[a-z_]{2,40}$/.test(id)) return '';
    const key = 'mi_strat_' + id + '_title';
    const label = t(key);
    return label && label !== key ? label : '';
  }

  function lang() {
    return ['en', 'de', 'id'].includes(state.lang) ? state.lang : 'en';
  }

  function loc() {
    return lang() === 'de' ? 'de-DE' : lang() === 'id' ? 'id-ID' : 'en-GB';
  }

  function todayIso() {
    return B.isoDay(new Date());
  }

  function dir() {
    const c = ac();
    if (c && (c.originCountry === 'Indonesia' || c.originCountry === 'Germany')) return X.directionFor(c.originCountry);
    return state.role === 'indonesian' ? 'id_de' : 'de_id';
  }

  function money(amount) {
    const u = U();
    return u ? u.fmt(amount, u.currency()) : String(amount);
  }

  function price(format) {
    const u = U();
    return B.itemPrice(B.expertPackage(format), u ? u.currency() : 'EUR');
  }

  function productOptions() {
    const c = ac();
    const list = c && TB && TB.caseProductEntries ? TB.caseProductEntries(c) : [];
    const out = list.filter(p => p && p.id && p.id !== 'custom' && p.id !== 'legacy')
      .map(p => ({ id: p.id, label: typeof productLabelL === 'function' ? productLabelL(p.id, p.label) : (p.label || p.id) }));
    return out.length ? out : [{ id: 'general', label: t('ex_your_product') }];
  }

  function productName(id) {
    const p = productOptions().find(x => x.id === id);
    return p ? p.label : t('ex_your_product');
  }

  function dayLabel(iso) {
    const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(loc(), { timeZone: 'Europe/Berlin', weekday: 'short', day: 'numeric', month: 'short' });
  }

  function timeIn(iso, tz) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(loc(), { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
  }

  /** "09:00 Berlin · 15:00 Jakarta" — converted by the browser, so summer time is handled. */
  function bothZones(iso) {
    return t('ex_tz_line', { berlin: timeIn(iso, 'Europe/Berlin'), jakarta: timeIn(iso, 'Asia/Jakarta') });
  }

  function whenText(format, slot) {
    if (!slot) return '';
    if (X.isWritten(format) || slot.length === 10) return t('ex_written_due', { date: dayLabel(slot) });
    return `${dayLabel(slot)}, ${bothZones(slot)}`;
  }

  /** Illustrated portrait (Notionists by Zoish, CC0 1.0) of a fictional person. Decorative: the name is next to it. */
  function avatar(e, size) {
    const px = size === 'lg' ? 64 : 48;
    return `<img class="ex-av tone-${e.tone}${size === 'lg' ? ' is-lg' : ''}" src="assets/experts/${e.id}.svg" alt="" width="${px}" height="${px}" loading="lazy" decoding="async">`;
  }

  function freeFor(format) {
    const u = U();
    return !!u && B.ANNUAL_FREE_EXPERT.formats.includes(format) && u.freeExpertLeft() > 0;
  }

  function bookings() {
    const u = U();
    const list = u ? u.purchases() : (state.purchases || []);
    return list.filter(p => p && p.kind === 'expert' && X.expert(p.expertId) && X.need(p.need)
      && RECEIPT_RE.test(String(p.receiptId)) && B.expertPackage(p.itemId));
  }

  function money2(amount, currency) {
    const u = U();
    return u ? u.fmt(amount, currency === 'IDR' ? 'IDR' : 'EUR') : String(amount);
  }

  function bookingDir(p) {
    return X.DIRECTIONS.includes(p.dir) ? p.dir : dir();
  }

  function progress(p) {
    return X.bookingProgress(p.itemId, p.slot, Date.now(), p.demoDone);
  }

  /* ——— "Ask an expert" on journey steps ——— */

  function minPrice(needId) {
    const n = X.need(needId);
    return n ? Math.min(...n.formats.map(price)) : 0;
  }

  function askButton(needId) {
    if (!X.need(needId)) return '';
    return `<button type="button" class="bl-ask" onclick="openExpertFlow({need:'${needId}'})">${tbIcon('partners', 14)} ${safe(t('ex_ask_from', { price: money(minPrice(needId)) }))}</button>`;
  }

  /** One visible line per step. Shows the upcoming booking for this need instead, when there is one. */
  window.tbExpertLine = function (needId, leadKey) {
    if (!X.need(needId)) return '';
    const next = bookings().find(p => p.need === needId && bookingDir(p) === dir() && progress(p) < 4);
    if (next) {
      const e = X.expert(next.expertId);
      return `<p class="bl-ask-line is-booked">${tbIcon('calendar', 14)} <span>${safe(t('ex_line_booked', { name: e.name, when: whenText(next.itemId, next.slot) }))}</span>
        <button type="button" class="lx-linkbtn" onclick="go('experts')">${safe(t('ex_my_bookings'))}</button></p>`;
    }
    return `<p class="bl-ask-line"><span>${safe(t(leadKey))}</span> ${askButton(needId)}</p>`;
  };

  /** Trade preparation rows: customs code and origin → customs code; everything else → import rules. */
  window.tbRequirementExpertLink = function (reqId) {
    if (!/^[a-z0-9_]{2,40}$/.test(String(reqId))) return '';
    return askButton(/btki|cn_taric|gsp_rex|hs_/.test(reqId) ? 'customs_code' : 'import_rules');
  };

  /** Checkout line for an expert booking (billing.js). */
  window.tbExpertItemTitle = function (format, booking) {
    const e = booking && X.expert(booking.expertId);
    return [t('bill_ex_' + format), e ? e.name : '', booking ? whenText(format, booking.slot) : ''].filter(Boolean).join(' · ');
  };

  /* ——— Booking panel ——— */

  function ensurePanel() {
    let back = byId('exback');
    if (back) return back;
    back = document.createElement('div');
    back.className = 'modalback ex-back';
    back.id = 'exback';
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = '<div class="modal ex-modal" role="dialog" aria-modal="true" aria-labelledby="exTitle"><div id="exBody"></div></div>';
    document.body.appendChild(back);
    return back;
  }

  function showPanel(on) {
    const back = ensurePanel();
    back.classList.toggle('show', on);
    back.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  function stepsBar() {
    return `<ol class="bl-steps ex-steps" aria-label="${safe(t('ex_progress'))}">${[1, 2, 3, 4, 5].map(n =>
      `<li class="${flow.step === n ? 'is-on' : flow.step > n ? 'is-done' : ''}"${flow.step === n ? ' aria-current="step"' : ''}>${safe(t('ex_step_' + n))}</li>`).join('')}</ol>`;
  }

  function matched() {
    const list = X.matchExperts(flow.need, dir(), flow.lang);
    if (!list.some(e => e.id === flow.expertId)) flow.expertId = list.length ? list[0].id : '';
    return list;
  }

  function expertHead(e) {
    return `<div class="ex-head">${avatar(e, 'lg')}
      <div><strong class="ex-name">${safe(e.name)}</strong> <span class="ex-fict">${safe(t('ex_fictional'))}</span>
        <p class="ex-spec">${safe(t('ex_spec_' + e.id))}</p>
        <p class="bl-meta">${safe(e.langs.map(l => t('bill_lang_' + l)).join(', '))} · ${safe(t('ex_years', { n: e.years }))} · ★ ${safe(e.rating.toLocaleString(loc()))} ${safe(t('ex_demo'))}</p>
      </div></div>`;
  }

  function step1() {
    const products = productOptions();
    if (!products.some(p => p.id === flow.productId)) flow.productId = products[0].id;
    return `<h2 id="exTitle" tabindex="-1">${safe(t('ex_s1_title'))}</h2>
      <fieldset class="ex-needs"><legend class="ex-sr">${safe(t('ex_s1_title'))}</legend>
        ${X.NEEDS.map(n => `<label class="ex-need${flow.need === n.id ? ' is-on' : ''}"><input type="radio" name="exNeed" value="${n.id}"${flow.need === n.id ? ' checked' : ''} onchange="exSet('need',this.value)">
          <span><strong>${safe(t('ex_need_' + n.id))}</strong><small>${safe(t('ex_need_' + n.id + '_hint'))}</small></span></label>`).join('')}
      </fieldset>
      <div class="ex-row">
        <label>${safe(t('ex_product'))}<select class="field" onchange="exSet('productId',this.value)">${products.map(p => `<option value="${safe(p.id)}"${p.id === flow.productId ? ' selected' : ''}>${safe(p.label)}</option>`).join('')}</select></label>
        <label>${safe(t('ex_situation'))}<select class="field" onchange="exSet('situation',this.value)">${X.SITUATIONS.map(s => `<option value="${s}"${s === flow.situation ? ' selected' : ''}>${safe(t('ex_sit_' + s))}</option>`).join('')}</select></label>
        <label>${safe(t('bill_ex_lang'))}<select class="field" onchange="exSet('lang',this.value)">${X.LANGS.map(l => `<option value="${l}"${l === flow.lang ? ' selected' : ''}>${safe(t('bill_lang_' + l))}</option>`).join('')}</select></label>
      </div>
      <div class="modalfooter"><button type="button" class="btn outline" onclick="closeExpertFlow()">${safe(t('bill_co_cancel'))}</button>
        <button type="button" class="btn" onclick="exGo(2)">${safe(t('ex_find'))}</button></div>`;
  }

  function step2() {
    const list = matched();
    const e = X.expert(flow.expertId);
    if (!e) return `<h2 id="exTitle" tabindex="-1">${safe(t('ex_s2_title'))}</h2><p class="muted">${safe(t('ex_none'))}</p>
      <div class="modalfooter"><button type="button" class="btn outline" onclick="exGo(1)">${safe(t('bill_co_back'))}</button></div>`;
    const n = X.need(flow.need);
    if (!n.formats.includes(flow.format)) flow.format = n.formats[0];
    const others = list.filter(x => x.id !== e.id).slice(0, 2);
    const product = productName(flow.productId);
    const route = t('bill_ch_dir_' + dir());
    return `<h2 id="exTitle" tabindex="-1">${safe(t('ex_s2_title'))}</h2>
      <div class="ex-card is-main">${expertHead(e)}
        <p class="ex-bio">${safe(t('ex_bio_' + e.id))}</p>
        <h3>${safe(t('ex_will_explain', { name: e.name.split(' ')[0], product, route }))}</h3>
        <ul class="ex-agenda">${X.agendaKeys(flow.need, dir()).map(k => `<li>${safe(t(k, { product }))}</li>`).join('')}</ul>
        <p class="ex-small"><strong>${safe(t('ex_you_get'))}</strong> ${safe(t(X.isWritten(flow.format) ? 'ex_you_get_written' : 'ex_you_get_body'))}</p>
        <p class="ex-small"><strong>${safe(t('ex_prepare'))}</strong> ${safe(t('ex_prep_' + flow.need))}</p>
        ${flow.need === 'sales_route' && pickedRoute() ? `<p class="ex-small"><strong>${safe(t('ex_route_picked'))}</strong> ${safe(pickedRoute())}</p>` : ''}
        <fieldset class="ex-formats"><legend>${safe(t('ex_format'))}</legend>
          ${n.formats.map(f => `<label class="bl-method"><input type="radio" name="exFormat" value="${f}"${f === flow.format ? ' checked' : ''} onchange="exSet('format',this.value)">
            <span>${safe(t('bill_ex_' + f))} · ${freeFor(f) ? safe(t('ex_free_annual', { price: money(0) })) : safe(money(price(f)))}</span></label>`).join('')}
        </fieldset>
      </div>
      ${others.length ? `<button type="button" class="lx-linkbtn" id="exAltBtn" aria-expanded="${flow.showAlt}" onclick="exToggleAlt()">${safe(t('ex_others', { n: others.length }))}</button>` : ''}
      ${flow.showAlt ? `<ul class="ex-alts">${others.map(o => `<li class="ex-card">${expertHead(o)}
        <button type="button" class="btn small outline" onclick="exChoose('${o.id}')">${safe(t('ex_choose', { name: o.name.split(' ')[0] }))}</button></li>`).join('')}</ul>` : ''}
      <div class="modalfooter"><button type="button" class="btn outline" onclick="exGo(1)">${safe(t('bill_co_back'))}</button>
        <button type="button" class="btn" onclick="exGo(3)">${safe(t(X.isWritten(flow.format) ? 'ex_to_due' : 'ex_to_time'))}</button></div>`;
  }

  function step3() {
    const e = X.expert(flow.expertId);
    const free = freeFor(flow.format);
    const cta = free ? t('ex_book_free') : t('ex_to_pay', { price: money(price(flow.format)) });
    let body;
    if (X.isWritten(flow.format)) {
      flow.slot = X.writtenDue(todayIso());
      body = `<p class="ex-due">${tbIcon('calendar', 16)} ${safe(t('ex_written_due', { date: dayLabel(flow.slot) }))}</p>`;
    } else {
      const slots = X.slotsFor(e.id, todayIso());
      if (!slots.includes(flow.slot)) flow.slot = slots[0] || '';
      const days = [];
      slots.forEach(s => {
        const d = s.slice(0, 10);
        const g = days.find(x => x.d === d);
        if (g) g.s.push(s); else days.push({ d, s: [s] });
      });
      body = `<p class="muted">${safe(t('ex_s3_lead', { name: e.name }))}</p>
        <div class="ex-slots">${days.map(g => `<fieldset class="ex-day"><legend>${safe(dayLabel(g.d))}</legend>
          ${g.s.map(s => `<label class="ex-slot"><input type="radio" name="exSlot" value="${s}"${s === flow.slot ? ' checked' : ''} onchange="exSet('slot',this.value)"> <span>${safe(bothZones(s))}</span></label>`).join('')}
        </fieldset>`).join('')}</div>`;
    }
    return `<h2 id="exTitle" tabindex="-1">${safe(t(X.isWritten(flow.format) ? 'ex_s3_title_written' : 'ex_s3_title'))}</h2>
      ${body}
      ${free ? `<p class="bl-meta">${safe(t('ex_free_note'))}</p>` : `<p class="bl-meta">${safe(t('ex_held_note'))}</p>`}
      <div class="modalfooter"><button type="button" class="btn outline" onclick="exGo(2)">${safe(t('bill_co_back'))}</button>
        <button type="button" class="btn" id="exContinue" onclick="exContinue()">${safe(cta)}</button></div>`;
  }

  function timeline(p) {
    const done = progress(p);
    const keys = ['ex_st_booked', 'ex_st_confirmed', X.isWritten(p.itemId) ? 'ex_st_written' : 'ex_st_session', 'ex_st_summary'];
    return `<ol class="ex-timeline" aria-label="${safe(t('ex_status'))}">${keys.map((k, i) =>
      `<li class="${i < done ? 'is-done' : ''}">${i < done ? tbIcon('check', 12) : ''}<span>${safe(t(k))}</span></li>`).join('')}</ol>`;
  }

  function step5() {
    const p = flow.booking;
    const e = p && X.expert(p.expertId);
    if (!e) return '';
    const isCall = !X.isWritten(p.itemId);
    return `<div class="ex-done">
        <span class="bl-receipt-ic" aria-hidden="true">${tbIcon('check', 26)}</span>
        <h2 id="exTitle" tabindex="-1">${safe(t('ex_s5_title', { name: e.name }))}</h2>
        <p><strong>${safe(t('bill_ex_' + p.itemId))}</strong> · ${safe(whenText(p.itemId, p.slot))}</p>
        <p class="bl-mono">${safe(t('bill_co_receipt_no', { id: p.receiptId }))}</p>
        <p class="bl-meta">${safe(p.free ? t('ex_paid_free') : t('ex_paid', { amount: money2(p.amount, p.currency) }))}</p>
        ${timeline(p)}
        <p class="ex-small"><strong>${safe(t('ex_prepare'))}</strong> ${safe(t('ex_prep_' + p.need))}</p>
        <p class="bl-note">${safe(t('bill_co_demo_title'))} ${safe(t('bill_co_no_charge'))}</p>
      </div>
      <div class="modalfooter">
        ${isCall ? `<button type="button" class="btn outline" onclick="exCalendar('${p.receiptId}')">${safe(t('ex_add_calendar'))}</button>` : ''}
        <button type="button" class="btn outline" onclick="closeExpertFlow();go('experts')">${safe(t('ex_my_bookings'))}</button>
        <button type="button" class="btn" onclick="closeExpertFlow()">${safe(t('bill_co_close'))}</button></div>`;
  }

  function paint(focusHeading) {
    const body = byId('exBody');
    if (!body) return;
    const html = flow.step === 1 ? step1() : flow.step === 2 ? step2() : flow.step === 3 ? step3() : step5();
    body.innerHTML = (flow.step === 5 ? '' : `<p class="ex-kicker">${safe(t('ex_panel_title'))}</p>`) + stepsBar() + html;
    if (focusHeading) {
      const h = byId('exTitle');
      if (h) h.focus();
    }
  }

  /** opts: { need, expertId } — from a journey step, the Experts page or Plans. */
  window.openExpertFlow = function (opts) {
    const o = opts || {};
    const e = X.expert(o.expertId);
    flow.need = X.need(o.need) ? o.need : e ? (e.needs.find(n => X.matchExperts(n, dir(), '').some(x => x.id === e.id)) || e.needs[0]) : (X.need(flow.need) ? flow.need : 'customs_code');
    flow.lang = e && e.langs.includes(lang()) ? lang() : e ? e.langs[0] : lang();
    flow.expertId = e ? e.id : '';
    const products = productOptions();
    if (!products.some(p => p.id === flow.productId)) flow.productId = products[0].id;
    flow.format = '';
    flow.slot = '';
    flow.showAlt = false;
    flow.booking = null;
    flow.step = e ? 2 : 1;
    flow.returnFocus = document.activeElement;
    showPanel(true);
    paint(true);
  };

  window.closeExpertFlow = function () {
    showPanel(false);
    const back = flow.returnFocus;
    flow.returnFocus = null;
    if (flow.step === 5) {
      flow.step = 1;
      if (typeof window.render === 'function') window.render();
    }
    // A booking redraws the page and replaces the opener: fall back to the booked line or the page heading.
    const target = (back && document.body.contains(back) && back)
      || document.querySelector('.page.active .bl-ask-line.is-booked button')
      || document.querySelector('.page.active h1');
    if (!target) return;
    if (!target.matches('button, a, input, select, textarea') && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  };

  window.exSet = function (field, value) {
    const v = String(value);
    if (field === 'need' && X.need(v)) { flow.need = v; flow.expertId = ''; flow.format = ''; }
    else if (field === 'productId' && productOptions().some(p => p.id === v)) flow.productId = v;
    else if (field === 'situation' && X.SITUATIONS.includes(v)) flow.situation = v;
    else if (field === 'lang' && X.LANGS.includes(v)) { flow.lang = v; flow.expertId = ''; }
    else if (field === 'format' && X.need(flow.need) && X.need(flow.need).formats.includes(v)) {
      flow.format = v;
      flow.slot = '';
      paint(false);
      const r = document.querySelector('#exBody input[name="exFormat"]:checked');
      if (r) r.focus();
    }
    else if (field === 'slot' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/.test(v)) flow.slot = v;
    if (field === 'need') document.querySelectorAll('#exBody .ex-need').forEach(l => l.classList.toggle('is-on', l.querySelector('input').value === v));
  };

  window.exGo = function (n) {
    if (![1, 2, 3].includes(n)) return;
    if (n >= 2 && !X.need(flow.need)) return;
    flow.step = n;
    paint(true);
  };

  window.exToggleAlt = function () {
    flow.showAlt = !flow.showAlt;
    paint(false);
    const btn = byId('exAltBtn');
    if (btn) btn.focus();
  };

  window.exChoose = function (id) {
    if (!X.matchExperts(flow.need, dir(), flow.lang).some(e => e.id === id)) return;
    flow.expertId = id;
    flow.showAlt = false;
    flow.slot = '';
    paint(true);
  };

  window.exContinue = function () {
    const booking = X.normalizeBooking({
      expertId: flow.expertId, need: flow.need, dir: dir(), productId: flow.productId, situation: flow.situation, lang: flow.lang, slot: flow.slot
    });
    if (!booking || !booking.slot || !X.need(flow.need).formats.includes(flow.format)) return;
    const u = U();
    if (!u) return;
    if (freeFor(flow.format)) {
      const p = X.toPurchase({ kind: 'expert', itemId: flow.format, receiptId: u.nextReceipt(), date: todayIso(), amount: 0, currency: u.currency(), free: true }, booking);
      u.purchases().push(p);
      u.save();
      window.tbExpertBooked(p);
      return;
    }
    flow.step = 4;
    showPanel(false);
    window.openCheckout('expert', flow.format, { booking });
  };

  /** billing.js: payment cancelled → back to the time step. */
  window.tbExpertCheckoutClosed = function () {
    flow.step = 3;
    showPanel(true);
    paint(false);
    const btn = byId('exContinue');
    if (btn) btn.focus();
  };

  /** billing.js (or the free Annual session): booked → confirmation. */
  window.tbExpertBooked = function (p) {
    flow.booking = p;
    flow.step = 5;
    showPanel(true);
    paint(true);
  };

  /* ——— Calendar file (built in the browser, nothing is sent) ——— */

  function icsText(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  /** RFC 5545: lines longer than 75 octets continue on the next line after a space. 60 characters stays under 75 octets for these texts. */
  function icsFold(line) {
    const parts = [];
    for (let i = 0; i < line.length; i += 60) parts.push(line.slice(i, i + 60));
    return parts.join('\r\n ');
  }

  function icsTime(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  window.exCalendar = function (receiptId) {
    if (!RECEIPT_RE.test(String(receiptId))) return;
    const p = bookings().find(x => x.receiptId === receiptId);
    if (!p || X.isWritten(p.itemId)) return;
    const e = X.expert(p.expertId);
    const start = Date.parse(p.slot);
    const end = X.bookingEnd(p.itemId, p.slot);
    if (!Number.isFinite(start)) return;
    const product = productName(p.productId);
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PartPakt//Expert session demo//EN', 'BEGIN:VEVENT',
      `UID:${p.receiptId}@partpakt.demo`, `DTSTAMP:${icsTime(Date.now())}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`,
      `SUMMARY:${icsText(t('ex_ics_summary', { name: e.name }))}`,
      `DESCRIPTION:${icsText(X.agendaKeys(p.need, bookingDir(p)).map(k => '- ' + t(k, { product })).join('\n') + '\n' + t('ex_fictional'))}`,
      'END:VEVENT', 'END:VCALENDAR'
    ];
    const url = URL.createObjectURL(new Blob([lines.map(icsFold).join('\r\n')], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'partpakt-expert-session.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ——— Experts page ——— */

  function bookingHtml(p) {
    const e = X.expert(p.expertId);
    const done = progress(p) >= 4;
    const product = productName(p.productId);
    const stars = [1, 2, 3, 4, 5].map(n => `<button type="button" class="ex-star${p.rating >= n ? ' is-on' : ''}" data-ex-focus="rate-${p.receiptId}-${n}" aria-pressed="${p.rating === n}" aria-label="${safe(t('ex_rate_n', { n }))}" onclick="exRate('${p.receiptId}',${n})">★</button>`).join('');
    return `<li class="ex-booking">
      <div class="ex-head">${avatar(e)}
        <div><strong>${safe(e.name)}</strong> <span class="ex-fict">${safe(t('ex_fictional'))}</span>
          <p class="bl-meta">${safe(t('bill_ex_' + p.itemId))} · ${safe(t('ex_need_' + p.need))} · ${safe(whenText(p.itemId, p.slot))}</p></div></div>
      ${timeline(p)}
      ${done ? `<details class="ex-summary"><summary>${safe(t('ex_summary_title'))}</summary>
          <ul class="ex-agenda">${X.agendaKeys(p.need, bookingDir(p)).map(k => `<li>${safe(t(k, { product }))}</li>`).join('')}</ul>
          <p class="bl-meta">${safe(t('ex_summary_note'))}</p></details>
        <div class="ex-rate" role="group" aria-label="${safe(t('ex_rate'))}"><span>${safe(t('ex_rate'))}</span>${stars}</div>`
        : `<div class="ex-booking-actions">
          ${X.isWritten(p.itemId) ? '' : `<button type="button" class="btn small outline" onclick="exCalendar('${p.receiptId}')">${safe(t('ex_add_calendar'))}</button>`}
          ${DEMO_LOCAL ? `<button type="button" class="btn small outline" data-ex-focus="skip-${p.receiptId}" onclick="exSkip('${p.receiptId}')">${safe(t('ex_skip_demo'))}</button>` : ''}
        </div>`}
    </li>`;
  }

  function cardHtml(e) {
    const covers = e.dirs.includes(dir());
    return `<article class="ex-card ex-team-card">
      ${expertHead(e)}
      <p class="ex-bio">${safe(t('ex_bio_' + e.id))}</p>
      <ul class="ex-chips">${e.needs.map(n => `<li>${safe(t('ex_need_' + n))}</li>`).join('')}</ul>
      ${covers ? `<button type="button" class="btn small" onclick="openExpertFlow({expertId:'${e.id}'})">${safe(t('ex_book_name', { name: e.name.split(' ')[0] }))}</button>`
        : `<p class="bl-meta">${safe(t('ex_other_route', { route: t('bill_ch_dir_' + e.dirs[0]) }))}</p>`}
    </article>`;
  }

  window.renderExperts = function () {
    const host = byId('expertsWorkspace');
    if (!host) return;
    if (byId('expertsPageTitle')) byId('expertsPageTitle').textContent = t('title_experts');
    if (byId('expertsPageLead')) byId('expertsPageLead').textContent = t('ex_page_lead');
    const list = X.EXPERTS.filter(e => (!filters.need || e.needs.includes(filters.need)) && (!filters.lang || e.langs.includes(filters.lang)));
    const mine = bookings().slice().reverse();
    const u = U();
    host.innerHTML = `
      <p class="bl-demo" role="note">${tbIcon('shield-check', 15)} ${safe(t('ex_page_note'))}</p>
      ${mine.length ? `<section class="bl-sec" aria-labelledby="exMineTitle"><h2 id="exMineTitle">${safe(t('ex_my_bookings'))}</h2>
        <ul class="ex-bookings">${mine.map(bookingHtml).join('')}</ul></section>` : ''}
      <section class="bl-sec" aria-labelledby="exTeamTitle">
        <div class="ex-team-head"><h2 id="exTeamTitle">${safe(t('ex_team_title'))}</h2>
          <button type="button" class="btn small" onclick="openExpertFlow()">${safe(t('ex_book_cta'))}</button></div>
        <div class="ex-filters">
          <label>${safe(t('ex_filter_need'))}<select class="field" onchange="exFilter('need',this.value)"><option value="">${safe(t('ex_all'))}</option>${X.NEEDS.map(n => `<option value="${n.id}"${filters.need === n.id ? ' selected' : ''}>${safe(t('ex_need_' + n.id))}</option>`).join('')}</select></label>
          <label>${safe(t('bill_ex_lang'))}<select class="field" onchange="exFilter('lang',this.value)"><option value="">${safe(t('ex_all'))}</option>${X.LANGS.map(l => `<option value="${l}"${filters.lang === l ? ' selected' : ''}>${safe(t('bill_lang_' + l))}</option>`).join('')}</select></label>
        </div>
        <p class="ex-count" role="status">${safe(t('ex_count', { n: list.length }))}</p>
        <div class="ex-grid">${list.map(cardHtml).join('')}</div>
      </section>
      <section class="bl-sec" aria-labelledby="exHowTitle">
        <h2 id="exHowTitle">${safe(t('ex_how_title'))}</h2>
        <ol class="ex-how">${[1, 2, 3, 4].map(n => `<li>${safe(t('ex_how_' + n))}</li>`).join('')}</ol>
        <ul class="bl-list">${B.EXPERT_PACKAGES.map(p => `<li class="bl-item"><div class="bl-item-text"><strong>${safe(t('bill_ex_' + p.id))}</strong>
          <span class="bl-meta">${safe(t('bill_ex_' + p.id + '_desc'))}</span></div><span class="bl-ex-price">${safe(money(B.itemPrice(p, u ? u.currency() : 'EUR')))}</span></li>`).join('')}</ul>
        <p class="bl-meta">${safe(t('bill_ex_annual_free'))} ${safe(t('ex_held_note'))}</p>
        <p class="bl-note">${safe(t('bill_ex_not_legal'))}</p>
        <p class="bl-meta ex-credit">${safe(t('ex_portrait_credit'))} <a href="https://www.dicebear.com/styles/notionists/" target="_blank" rel="noopener noreferrer">DiceBear ↗</a></p>
      </section>`;
  };

  window.exFilter = function (field, value) {
    if (field === 'need') filters.need = X.need(value) ? value : '';
    if (field === 'lang') filters.lang = X.LANGS.includes(value) ? value : '';
    window.renderExperts();
  };

  /** Changes one booking, redraws the page and puts focus back on the matching control (or the booking list). */
  function withBooking(receiptId, fn, focusKey) {
    if (!RECEIPT_RE.test(String(receiptId))) return;
    const p = bookings().find(x => x.receiptId === receiptId);
    if (!p) return;
    fn(p);
    if (U()) U().save();
    window.renderExperts();
    const el = document.querySelector(`[data-ex-focus="${focusKey}"]`) || byId('exMineTitle');
    if (!el) return;
    if (el.tagName === 'H2' && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus();
  }

  window.exRate = function (receiptId, n) {
    const v = Number(n);
    if (!(v >= 1 && v <= 5)) return;
    withBooking(receiptId, p => { p.rating = v; toast(t('ex_rated')); }, `rate-${receiptId}-${v}`);
  };

  window.exSkip = function (receiptId) {
    if (!DEMO_LOCAL) return;
    withBooking(receiptId, p => { p.demoDone = true; }, `rate-${receiptId}-1`);
  };

  /* ——— Wiring ——— */

  function meetingsLine() {
    const head = document.querySelector('#meetings .pagehead');
    if (!head) return;
    const old = head.parentNode.querySelector(':scope > .ex-step-line');
    if (old) old.remove();
    head.insertAdjacentHTML('afterend', `<div class="ex-step-line">${window.tbExpertLine('meetings', 'ex_lead_meetings')}</div>`);
  }

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    if (currentPage === 'experts') window.renderExperts();
    if (currentPage === 'meetings') meetingsLine();
  };

  // Keep Tab inside the open panel (it is an aria-modal dialog).
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const back = byId('exback');
    if (!back || !back.classList.contains('show')) return;
    const items = [...back.querySelectorAll('button:not([disabled]), input:not([disabled]), select, [href], [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const inside = back.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
  });

  // Capture phase: runs before billing.js closes the checkout, so Esc in the checkout only closes the checkout.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const back = byId('exback');
    const checkout = byId('checkoutback');
    if (back && back.classList.contains('show') && !(checkout && checkout.classList.contains('show'))) window.closeExpertFlow();
  }, true);

  if (['experts', 'meetings', 'trade', 'readiness', 'partnership'].includes(currentPage)) window.render();
})();
