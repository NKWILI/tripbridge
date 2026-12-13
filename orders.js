/* PartPakt — Orders & quality → Orders: one place per order.
 * An order has eight steps. Each step shows its papers and the app warns when one is missing; the user can
 * always continue. Which paper belongs to which step is decided in case-engine.js (orderPapers, orderCheck):
 * company, product and agreement papers come from the one document list (doc-list.js), the others from the
 * order's own shipment. Nothing is bought, sent or tracked by the app. */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  /** Items that are a check or an answer, not a paper somebody can send. */
  const CHECK_ITEMS = ['btki', 'cn', 'lartas', 'sni', 'origin_eu', 'origin_id'];
  const LAST = TB.PO_STAGES.length - 1;

  let openId = '';
  let viewStage = null; // null = the step the order is in
  let warned = false;
  let idleOpen = false; // "only needed in some cases" stays open while the user works in it
  let createOpen = false;
  let issueOpen = false;

  const guided = () => !!(window.TBPresentation && window.TBPresentation.isGuided());
  const today = () => window.TBDocList.today();
  const ic = (name, size) => (typeof window.tbIcon === 'function' ? window.tbIcon(name, size) : '');
  const stageName = i => t('ops_stage_' + TB.PO_STAGES[i]);
  const actorId = (c, partnerId) => (TB.actingMember(c, partnerId) || {}).id || '';
  const locale = () => ({ de: 'de-DE', id: 'id-ID' })[state.lang] || 'en-GB';

  function fmtDay(iso) {
    return iso ? new Date(iso + 'T00:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  }

  function money(amount, currency) {
    if (currency === 'IDR') return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
    return '€' + amount.toLocaleString(locale(), { maximumFractionDigits: 2 });
  }

  const entryName = p => (p.custom ? (p.customLabel || p.label) : productLabelL(p.id, p.label));

  function productName(c, o) {
    if (TB.PO_PRODUCTS.includes(o.productId)) return t('ops_product_' + o.productId);
    const entry = TB.caseProductEntries(c).find(p => p.id === o.productId && !p.custom);
    return entry ? entryName(entry) : o.productName;
  }

  function current() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    const partnerId = c ? window.TBPartnerSpace.partnerId(c) : null;
    return c && partnerId != null && TB.isRunUnlocked(c, partnerId) ? { c, partnerId } : null;
  }

  /** Draws again and puts a keyboard user back on the same control. */
  function redraw(focusId) {
    const keep = focusId || (document.activeElement && document.activeElement.id);
    window.renderPartnership();
    const el = keep && document.getElementById(keep);
    if (el) el.focus({ preventScroll: true });
  }

  function change(fn, focusId) {
    const now = current();
    if (!now || fn(now.c, now.partnerId) === false) return false;
    touchCase(now.c);
    persist();
    redraw(focusId);
    return true;
  }

  function log(c, partnerId, action, targetName) {
    TB.appendRunActivity(c, partnerId, { memberId: actorId(c, partnerId), action, targetName, visibility: 'shared' });
  }

  /* ——— Papers ——— */

  const paperLabel = p => (p.kind === 'goods' ? t('od_goods_q') : t(p.def.labelKey));
  const domId = key => 'odPaper-' + key.replace(':', '-');

  function taskButton(c, partnerId, o, p) {
    const task = o.paperTasks[p.key] && TB.findBoardTask(c, partnerId, o.paperTasks[p.key]);
    if (task && task.status !== 'done') {
      return `<button type="button" class="btn small outline" onclick="openPartnerTab('tasks','board')">${safe(t('od_task_open'))}</button>`;
    }
    return `<button type="button" class="btn small" onclick="orderPaperTask('${o.id}','${p.key}')">${safe(t('ops_create_task'))}</button>`;
  }

  function paperRow(c, partnerId, o, p) {
    if (p.kind === 'doc') {
      // The same row as in the document list; a paper of the partner already has "Ask partner" there.
      const needsTask = ['missing', 'expired'].includes(p.state) && p.owner !== 'partner';
      return window.TBDocList.rowHtml(p.def, needsTask ? taskButton(c, partnerId, o, p) : '');
    }
    const label = paperLabel(p);
    const src = p.def.source && p.def.source.url
      ? `<span class="prun-item-src">${safe(t('prun_source'))}: <a href="${safe(p.def.source.url)}" target="_blank" rel="noopener">${safe(p.def.source.name)} ↗</a></span>` : '';
    const note = p.def.noteKey ? `<p class="prun-item-note">${safe(t(p.def.noteKey))}</p>` : '';
    const body = guided() || !note ? note + src : `<details class="prun-item-more"><summary>${safe(t('prun_why'))}</summary>${note}${src}</details>`;
    if (p.state === 'info') {
      return `<li class="dl-row is-idle"><div class="dl-text"><strong>${safe(label)}</strong>${body}</div>
        <div class="dl-controls"><span class="dl-pill">${safe(t('prun_info_only'))}</span></div></li>`;
    }
    const question = p.def.kind === 'question';
    const options = (question ? TB.SHIPMENT_QUESTION_ANSWERS : TB.SHIPMENT_ITEM_STATUSES)
      .map(v => `<option value="${v}"${v === p.value ? ' selected' : ''}>${safe(
        v === 'open' && p.state === 'asked' ? t('dl_st_asked') : t((question ? 'prun_ans_' : 'prun_item_status_') + v))}</option>`).join('');
    const act = p.state !== 'missing' ? ''
      : p.owner === 'partner' ? `<button type="button" class="btn small" onclick="askOrderPaper('${o.id}','${p.key}')">${safe(t('dl_ask'))}</button>`
        : taskButton(c, partnerId, o, p);
    return `<li class="dl-row is-${p.state === 'ok' ? 'received' : p.state}">
      <div class="dl-text"><strong>${safe(label)}</strong>
        <span class="dl-meta">${safe(t('prun_doc_owner_' + p.owner))}</span>${body}</div>
      <div class="dl-controls">${act}
        <label class="dl-status"><span class="sr-only">${safe(t('dl_status_of', { doc: label }))}</span>
          <select class="field" id="${domId(p.key)}" onchange="setOrderPaperStatus('${o.id}','${p.key}',this.value)">${options}</select></label>
      </div></li>`;
  }

  /** After delivery: were the goods complete and undamaged? */
  function goodsHtml(o) {
    const btn = (v, label, action) => `<button type="button" class="btn small${o.goodsCheck === v ? '' : ' outline'}" id="odGoods-${v}" aria-pressed="${o.goodsCheck === v}" onclick="${action}">${safe(label)}</button>`;
    return `<div class="od-goods">
      <strong>${safe(t('od_goods_q'))}</strong>
      <p class="muted">${safe(t('od_goods_note'))}</p>
      <div class="ops-actions">${btn('ok', t('od_goods_ok'), `setOrderPaperStatus('${o.id}','goods','ok')`)}${btn('problem', t('od_goods_problem'), `openOrderIssue('${o.id}')`)}</div>
    </div>`;
  }

  /* ——— One order ——— */

  function timelineHtml(o, check, shown) {
    const gaps = [...check.now, ...check.earlier];
    return `<ol class="od-steps" aria-label="${safe(t('od_steps'))}">${TB.PO_STAGES.map((id, i) => {
      const n = gaps.filter(p => p.stage === i).length;
      const where = i < o.stage ? 'done' : i === o.stage ? 'now' : 'later';
      const note = n ? t('od_missing_n', { n }) : t('od_step_' + where);
      const ticked = i < o.stage || (i === LAST && o.stage === LAST);
      return `<li class="is-${where}${n ? ' has-gap' : ''}"><button type="button" id="odStep-${i}" class="${i === shown ? 'is-shown' : ''}"${i === o.stage ? ' aria-current="step"' : ''} onclick="showOrderStep(${i})">
        <span class="od-dot" aria-hidden="true">${n ? '!' : ticked ? ic('check', 13) || '✓' : i + 1}</span>
        <span class="od-step-text"><strong>${safe(stageName(i))}</strong><small>${safe(note)}</small></span></button></li>`;
    }).join('')}</ol>`;
  }

  function dateField(o, sh, field, labelKey) {
    return `<div class="prun-sh-fields"><label class="prun-inline"><span>${safe(t(labelKey))}</span>
      <input type="date" class="field" id="odDate-${field}" value="${safe(sh ? sh[field] : '')}" onchange="setOrderDate('${o.id}','${field}',this.value)"></label></div>`;
  }

  function stepHtml(c, partnerId, o, check, shown) {
    const papers = check.papers.filter(p => p.stage === shown && p.kind !== 'goods');
    const needed = papers.filter(p => p.state !== 'idle');
    const idle = papers.filter(p => p.state === 'idle');
    const sh = TB.orderShipment(TB.partnerRunFor(c, partnerId), o.id);
    const id = TB.PO_STAGES[shown];
    const list = rows => `<ul class="dl-list">${rows.map(p => paperRow(c, partnerId, o, p)).join('')}</ul>`;
    const dates = id === 'ready' ? dateField(o, sh, 'shipDate', 'prun_sh_ship_date')
      : id === 'customs' ? dateField(o, sh, 'clearanceDate', 'prun_sh_clearance_date')
        + (TB.importDestinationForCase(c) === 'Germany' ? `<p class="muted prun-sh-hint">${safe(t('prun_sh_clearance_hint'))}</p>` : '') : '';
    const body = check.archived ? `<p class="muted">${safe(t('od_archived'))}</p>`
      : `${dates}${needed.length ? list(needed) : ''}
        ${idle.length ? `<details class="od-idle"${needed.length && !idleOpen ? '' : ' open'} ontoggle="keepOrderExtras(this.open)"><summary>${safe(t('od_idle', { n: idle.length }))}</summary>${list(idle)}</details>` : ''}
        ${shown === LAST && o.stage === LAST ? goodsHtml(o) : ''}`;
    return `<section class="card od-step" aria-labelledby="odStepTitle">
      <p class="sw-kicker">${safe(t('od_step_of', { n: shown + 1, total: LAST + 1 }))} · ${safe(t('od_step_' + (shown < o.stage ? 'done' : shown === o.stage ? 'now' : 'later')))}</p>
      <h3 id="odStepTitle" tabindex="-1">${safe(stageName(shown))}</h3>
      <p class="muted">${safe(t('od_lead_' + id))}</p>
      ${body}
      ${shown === o.stage ? nextHtml(o, check)
        : `<div class="od-next"><button type="button" class="btn outline" onclick="showOrderStep(${o.stage})">${safe(t('od_back_to_now', { stage: stageName(o.stage) }))}</button></div>`}
    </section>`;
  }

  function warningHtml(o, gaps) {
    const more = gaps.length > 6 ? `<li>${safe(t('od_more', { n: gaps.length - 6 }))}</li>` : '';
    return `<div class="od-warn" id="odWarn" role="alert" tabindex="-1">
      <strong>${safe(t('od_warn_title', { n: gaps.length }))}</strong>
      <ul>${gaps.slice(0, 6).map(p => `<li>${safe(paperLabel(p))}</li>`).join('')}${more}</ul>
      <p>${safe(t('od_warn_text'))}</p>
      <div class="ops-actions"><button type="button" class="btn" onclick="cancelOrderNext()">${safe(t('od_stay'))}</button>
        <button type="button" class="btn outline" onclick="advanceOrder('${o.id}',true)">${safe(t('od_anyway'))}</button></div>
    </div>`;
  }

  function nextHtml(o, check) {
    const gaps = [...check.now, ...check.earlier];
    const earlier = check.earlier.length
      ? `<div class="od-earlier"><strong>${safe(t('od_earlier'))}</strong><ul>${check.earlier.map(p =>
        `<li><button type="button" class="ch-linkish" onclick="showOrderStep(${p.stage})">${safe(paperLabel(p))}</button> <span class="muted">${safe(stageName(p.stage))}</span></li>`).join('')}</ul></div>` : '';
    if (o.stage === LAST) return earlier;
    if (warned && gaps.length) return earlier + warningHtml(o, gaps);
    return `${earlier}<div class="od-next">
      <p class="${gaps.length ? 'is-gap' : 'is-ok'}">${safe(gaps.length ? t('od_missing_n', { n: gaps.length }) : t('od_nothing_missing'))}</p>
      <button type="button" class="btn${gaps.length ? ' outline' : ''}" id="odNext" onclick="advanceOrder('${o.id}')">${safe(t('od_next', { stage: stageName(o.stage + 1) }))}</button>
    </div>`;
  }

  function historyText(h) {
    if (!h.step) return h.text;
    const text = h.step === 'created' ? t('od_hist_created') : t('ops_stage_' + h.step);
    return h.missing ? `${text} (${t('od_missing_n', { n: h.missing })})` : text;
  }

  function moreHtml(c, partnerId, o) {
    const tasks = o.taskIds.map(id => TB.findBoardTask(c, partnerId, id)).filter(Boolean);
    const issues = TB.orderIssuesFor(c, partnerId, o.id);
    const list = (rows, empty) => (rows.length ? `<ul class="ops-compact">${rows.map(r => `<li>${safe(r)}</li>`).join('')}</ul>` : `<p class="muted">${safe(t(empty))}</p>`);
    return `<section class="card od-more">
      <h3>${safe(t('ops_related_tasks'))}</h3>
      ${list(tasks.map(x => `${x.title} · ${t('sw_board_status_' + x.status)}`), 'ops_no_tasks')}
      ${tasks.length ? `<button type="button" class="btn small outline" onclick="openPartnerTab('tasks','board')">${safe(t('ps_open_tab', { tab: t('ps_tab_tasks') }))}</button>` : ''}
      <h3>${safe(t('ops_issues'))}</h3>
      ${list(issues.map(i => `${i.type ? t('ops_issue_type_' + i.type) + ': ' : ''}${i.problem} · ${t('prun_q_status_' + i.status)}`), 'ops_no_issues')}
      ${issues.length ? `<button type="button" class="btn small outline" onclick="openPartnerTab('orders','quality')">${safe(t('ps_open_tab', { tab: t('ps_sub_quality') }))}</button>` : ''}
      <button type="button" class="btn small outline" onclick="openOrderIssue('${o.id}')">${safe(t('ops_report_issue'))}</button>
      <details class="od-idle"><summary>${safe(t('ops_history'))}</summary>
        ${list(o.history.slice().reverse().map(h => `${fmtDay(String(h.at).slice(0, 10))}: ${historyText(h)}`), 'ops_no_tasks')}</details>
    </section>`;
  }

  function detailHtml(c, partnerId) {
    const o = TB.findPurchaseOrder(c, partnerId, openId);
    const check = TB.orderCheck(c, partnerId, openId, today());
    const run = TB.partnerRunFor(c, partnerId);
    const sh = TB.orderShipment(run, o.id);
    const owner = run.members.find(m => m.id === o.ownerId);
    const shown = viewStage == null ? o.stage : viewStage;
    const fact = (key, value) => `<div><dt>${safe(t(key))}</dt><dd>${safe(value)}</dd></div>`;
    return `<div class="od-detail" id="odDetail">
      <button type="button" class="btn small outline" id="odBack" onclick="closeOrder()">← ${safe(t('od_back'))}</button>
      <section class="card od-head" aria-labelledby="odTitle">
        <h2 id="odTitle">${safe(o.ref)} · ${safe(productName(c, o))}</h2>
        <dl class="od-facts">
          ${fact('ops_po_qty', o.quantity.toLocaleString(locale()))}
          ${o.unitPrice ? fact('ops_col_value', money(o.quantity * o.unitPrice, o.currency)) : ''}
          ${fact('ops_po_delivery', fmtDay(o.expectedDelivery))}
          ${owner ? fact('ops_po_owner', owner.name) : ''}
          ${sh ? fact('od_shipment', sh.ref) : ''}
        </dl>
        ${o.notes ? `<p class="muted">${safe(o.notes)}</p>` : ''}
        ${timelineHtml(o, check, shown)}
      </section>
      ${stepHtml(c, partnerId, o, check, shown)}
      ${moreHtml(c, partnerId, o)}
      <p class="prun-disclaimer">${safe(t('prun_sh_disclaimer'))}</p>
    </div>`;
  }

  /* ——— All orders ——— */

  function itemHtml(c, partnerId, o) {
    const check = TB.orderCheck(c, partnerId, o.id, today());
    const n = check.now.length + check.earlier.length;
    const papers = check.archived ? '' : `<small class="${n ? 'is-gap' : 'is-ok'}">${safe(n ? t('od_missing_n', { n }) : t('od_nothing_missing'))}</small>`;
    return `<li><button type="button" class="od-item" id="odOpen-${o.id}" onclick="openOrder('${o.id}')">
      <span class="od-item-main"><strong>${safe(o.ref)} · ${safe(productName(c, o))}</strong>
        <small>${safe(t('od_item_line', { n: o.quantity.toLocaleString(locale()), date: fmtDay(o.expectedDelivery) }))}</small></span>
      <span class="od-item-state">${papers}<span class="ops-pill is-${o.status}">${safe(stageName(o.stage))}</span></span>
    </button></li>`;
  }

  function listHtml(c, partnerId, looseShipments) {
    const B = window.TBBilling;
    const allowed = !B || !B.planFeature || B.planFeature(TB.normalizeDemoPlan(state.demoPlan), 'orders') === true;
    const orders = TB.purchaseOrdersFor(c, partnerId);
    const run = TB.partnerRunFor(c, partnerId);
    // Delivered but not checked yet stays with the open ones.
    const open = orders.filter(o => o.stage < LAST || (!o.goodsCheck && TB.orderShipment(run, o.id)));
    const done = orders.filter(o => !open.includes(o));
    const list = rows => `<ul class="od-list">${rows.map(o => itemHtml(c, partnerId, o)).join('')}</ul>`;
    const upgrade = `openUpgradeModal('orders','annual')`;
    return `<div class="ops-toolbar">
        <div><h2>${safe(t('ops_orders_title'))}</h2>
          <p class="muted">${safe(t(guided() ? 'ops_orders_lead_guided' : 'ops_orders_lead'))}</p></div>
        <div class="ops-toolbar-actions">
          <button type="button" class="btn" id="odCreate" onclick="${allowed ? 'openOrderCreate()' : upgrade}">${safe(t('ops_po_create'))}</button>
        </div>
      </div>
      ${allowed ? '' : `<div class="prun-plan-banner" role="note"><p><strong>${safe(t('bill_upgrade_title'))}</strong> ${safe(t('bill_up_orders_note'))}</p>
        <button type="button" class="btn small" onclick="${upgrade}">${safe(t('plan_try_annual'))}</button></div>`}
      ${open.length ? list(open) : `<section class="card od-empty"><p>${safe(t(orders.length ? 'od_none_open' : 'od_none'))}</p></section>`}
      ${done.length ? `<details class="od-idle"><summary>${safe(t('od_done', { n: done.length }))}</summary>${list(done)}</details>` : ''}
      ${looseShipments || ''}
      <p class="sw-demo-note">${safe(t('ops_po_demo'))}</p>
      ${typeof window.tbLessonChip === 'function' ? `<div class="lx-chip-row">${window.tbLessonChip('p1')}</div>` : ''}
      ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('first_shipment', 'ex_lead_shipment') : ''}`;
  }

  /* ——— Dialogs ——— */

  function dialog(id, title, close, body) {
    return `<div class="modalback show" onclick="if(event.target===this)${close}()">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="${id}" onkeydown="if(event.key==='Escape')${close}()">
        <h2 id="${id}">${safe(title)}</h2>${body}</div></div>`;
  }

  const fieldHtml = (key, input) => `<label class="prun-q-field"><span>${safe(t(key))}</span>${input}</label>`;

  function ownerSelect(c, partnerId, id) {
    const me = actorId(c, partnerId);
    return `<select id="${id}" class="field">${TB.partnerRunFor(c, partnerId).members.map(m =>
      `<option value="${safe(m.id)}"${m.id === me ? ' selected' : ''}>${safe(m.name)}</option>`).join('')}</select>`;
  }

  const dialogButtons = (close, submit, key) => `<div class="ops-actions">
    <button type="button" class="btn outline" onclick="${close}()">${safe(t('ops_cancel'))}</button>
    <button type="button" class="btn" onclick="${submit}()">${safe(t(key))}</button></div>`;

  function createHtml(c, partnerId) {
    const products = TB.caseProductEntries(c);
    return dialog('odCreateTitle', t('ops_po_create_title'), 'closeOrderCreate', `
      ${fieldHtml('ops_po_product', products.length
        ? `<select id="odProduct" class="field">${products.map((p, i) => `<option value="${i}">${safe(entryName(p))}</option>`).join('')}</select>`
        : '<input id="odProduct" class="field" maxlength="80">')}
      ${fieldHtml('ops_po_qty', '<input id="odQty" class="field" type="number" min="1" max="100000" inputmode="numeric">')}
      ${fieldHtml('ops_po_unit', '<input id="odUnit" class="field" type="number" min="0" step="0.01" inputmode="decimal">')}
      ${fieldHtml('ops_po_delivery', '<input id="odDue" class="field" type="date">')}
      ${fieldHtml('ops_po_owner', ownerSelect(c, partnerId, 'odOwner'))}
      ${fieldHtml('ops_po_notes', '<textarea id="odNotes" class="field" rows="2" maxlength="500"></textarea>')}
      <p class="dv-error" id="odCreateError" role="alert"></p>
      ${dialogButtons('closeOrderCreate', 'submitOrder', 'ops_po_submit')}`);
  }

  function issueHtml(c, partnerId) {
    const opt = (list, label, on) => list.map(v => `<option value="${v}"${v === on ? ' selected' : ''}>${safe(t(label + v))}</option>`).join('');
    return dialog('odIssueTitle', t('ops_issue_title'), 'closeOrderIssue', `
      <p class="muted">${safe(t('ops_issue_demo'))}</p>
      ${fieldHtml('ops_issue_type', `<select id="odIssueType" class="field">${opt(TB.ORDER_ISSUE_TYPES, 'ops_issue_type_')}</select>`)}
      ${fieldHtml('ops_issue_qty', '<input id="odIssueQty" class="field" type="number" min="0" inputmode="numeric">')}
      ${fieldHtml('ops_issue_priority', `<select id="odIssuePrio" class="field">${opt(TB.ORDER_ISSUE_PRIORITIES, 'sw_board_prio_', 'high')}</select>`)}
      ${fieldHtml('ops_po_owner', ownerSelect(c, partnerId, 'odIssueOwner'))}
      ${fieldHtml('ops_issue_desc', '<textarea id="odIssueDesc" class="field" rows="3" maxlength="500"></textarea>')}
      <p class="dv-error" id="odIssueError" role="alert"></p>
      ${dialogButtons('closeOrderIssue', 'submitOrderIssue', 'ops_issue_submit')}`);
  }

  function html(c, partnerId, looseShipments) {
    if (openId && !TB.findPurchaseOrder(c, partnerId, openId)) openId = '';
    return `<div class="ops-orders">${openId ? detailHtml(c, partnerId) : listHtml(c, partnerId, looseShipments)}
      ${createOpen ? createHtml(c, partnerId) : ''}${issueOpen && openId ? issueHtml(c, partnerId) : ''}</div>`;
  }

  /* ——— Actions ——— */

  const val = id => ((document.getElementById(id) || {}).value || '').trim();

  function show(id) {
    openId = id;
    viewStage = null;
    warned = false;
    idleOpen = false;
  }

  function scrollToDetail() {
    // go() scrolls to the top first.
    setTimeout(() => { const el = document.getElementById('odDetail'); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
  }

  window.openOrder = function (id) {
    show(id);
    if (window.currentPage !== 'partnership' || window.getRunTab() !== 'shipments') window.openPartnerTab('orders', 'orders');
    redraw('odBack');
    scrollToDetail();
  };

  window.closeOrder = function () {
    const was = openId;
    show('');
    redraw('odOpen-' + was);
  };

  window.showOrderStep = function (i) {
    viewStage = i;
    warned = false;
    idleOpen = false;
    redraw('odStep-' + i);
  };

  window.keepOrderExtras = function (open) { idleOpen = open; };

  window.cancelOrderNext = function () {
    warned = false;
    redraw('odNext');
  };

  window.advanceOrder = function (id, anyway) {
    const now = current();
    if (!now) return;
    const check = TB.orderCheck(now.c, now.partnerId, id, today());
    const missing = check.now.length + check.earlier.length;
    if (missing && !anyway) {
      warned = true;
      redraw('odWarn');
      return;
    }
    change((c, partnerId) => {
      const order = TB.advancePurchaseOrder(c, partnerId, id, actorId(c, partnerId), { anyway: !!anyway, today: today() });
      if (!order) return false;
      const stage = TB.PO_STAGES[order.stage];
      log(c, partnerId, missing ? 'order_anyway' : 'order_advanced', [order.ref, stage, missing].join('|'));
      if (stage === 'transit' && order.expectedDelivery) {
        TB.addMeetingNote(c, partnerId, { date: today(), agreed: t('ops_cal_transit', { ref: order.ref }), next: t('ops_cal_transit_next'), owner: 'both', due: order.expectedDelivery, visibility: 'shared' });
      }
      show(id);
      toast(t('ops_advance_toast', { stage: stageName(order.stage) }));
      return true;
    }, 'odStepTitle');
  };

  window.setOrderPaperStatus = function (id, key, value) {
    change((c, partnerId) => {
      if (!TB.setOrderPaper(c, partnerId, id, key, value)) return false;
      toast(t('dl_toast_saved'));
      return true;
    });
  };

  window.setOrderDate = function (id, field, value) {
    change((c, partnerId) => {
      const sh = TB.ensureShipmentForOrder(c, partnerId, id);
      return !!sh && !!TB.updateRunShipment(c, partnerId, sh.id, field, value);
    });
  };

  const paperOf = (c, partnerId, id, key) => TB.orderCheck(c, partnerId, id, today()).papers.find(p => p.key === key);

  window.orderPaperTask = function (id, key) {
    change((c, partnerId) => {
      const o = TB.findPurchaseOrder(c, partnerId, id);
      const p = o && paperOf(c, partnerId, id, key);
      if (!p) return false;
      const task = TB.addOrderTask(c, partnerId, id, key, {
        title: `${o.ref}: ${paperLabel(p)}`,
        description: t('od_task_desc', { ref: o.ref, stage: stageName(p.stage) }),
        category: p.kind === 'doc' ? 'compliance' : 'logistics',
        status: 'todo',
        priority: 'high',
        assigneeIds: o.ownerId ? [o.ownerId] : [],
        createdBy: actorId(c, partnerId),
        visibility: 'shared'
      });
      if (!task) return false;
      log(c, partnerId, 'task_created', task.title);
      toast(t('ops_task_toast'));
      return true;
    });
  };

  /** Opens the request for this paper in Documents → Requests. "Received" there ticks it in the order. */
  window.askOrderPaper = function (id, key) {
    const now = current();
    const o = now && TB.findPurchaseOrder(now.c, now.partnerId, id);
    const p = o && paperOf(now.c, now.partnerId, id, key);
    if (!p || p.kind !== 'ship') return;
    const item = key.slice(5);
    const sh = TB.ensureShipmentForOrder(now.c, now.partnerId, id);
    const doc = paperLabel(p);
    window.requestPartnerDoc(now.partnerId, `ship:${sh.id}:${item}`, {
      title: `${o.ref}: ${doc}`,
      ask: t(CHECK_ITEMS.includes(item) ? 'od_ask_check' : 'od_ask_paper', { ref: o.ref, doc })
    });
  };

  window.openOrderCreate = function () { createOpen = true; redraw('odProduct'); };
  window.closeOrderCreate = function () { createOpen = false; redraw('odCreate'); };

  window.submitOrder = function () {
    const now = current();
    if (!now) return;
    const products = TB.caseProductEntries(now.c);
    const entry = products.length ? products[Number(val('odProduct'))] : null;
    const name = entry ? entryName(entry) : val('odProduct');
    const quantity = Number(val('odQty'));
    if (!name || !(quantity >= 1)) {
      document.getElementById('odCreateError').textContent = t('od_create_error');
      document.getElementById(name ? 'odQty' : 'odProduct').focus();
      return;
    }
    const made = change((c, partnerId) => {
      const order = TB.addPurchaseOrder(c, partnerId, {
        productId: entry && /^[a-z0-9_-]{2,40}$/i.test(entry.id || '') ? entry.id : 'other',
        productName: name,
        family: entry ? entry.family : '',
        quantity,
        unitPrice: Number(val('odUnit')) || 0,
        expectedDelivery: val('odDue'),
        ownerId: val('odOwner'),
        notes: val('odNotes'),
        status: 'awaiting_confirmation',
        stage: 0,
        currency: 'EUR'
      });
      if (!order) { toast(t('od_max')); return false; }
      log(c, partnerId, 'order_created', order.ref);
      createOpen = false;
      show(order.id);
      toast(t('ops_po_toast'));
      return true;
    }, 'odBack');
    if (made) scrollToDetail();
  };

  window.openOrderIssue = function (id) { openId = id; issueOpen = true; redraw('odIssueType'); };
  window.closeOrderIssue = function () { issueOpen = false; redraw('odBack'); };

  window.submitOrderIssue = function () {
    const description = val('odIssueDesc');
    if (!description) {
      document.getElementById('odIssueError').textContent = t('od_issue_error');
      document.getElementById('odIssueDesc').focus();
      return;
    }
    change((c, partnerId) => {
      const order = TB.findPurchaseOrder(c, partnerId, openId);
      if (!order) return false;
      const ownerId = val('odIssueOwner');
      const sh = TB.orderShipment(TB.partnerRunFor(c, partnerId), openId);
      const issue = TB.addQualityEntry(c, partnerId, {
        type: val('odIssueType'), orderId: openId, shipmentRef: sh ? sh.ref : '', quantity: Number(val('odIssueQty')) || 0, problem: description
      });
      const type = t('ops_issue_type_' + issue.type);
      const task = TB.addOrderTask(c, partnerId, openId, '', {
        title: `${order.ref}: ${type}`, description, category: 'logistics', status: 'todo', priority: val('odIssuePrio'),
        assigneeIds: ownerId ? [ownerId] : [], createdBy: actorId(c, partnerId), visibility: 'shared'
      });
      if (task) TB.updateQualityEntry(c, partnerId, issue.id, 'taskId', task.id);
      TB.addChannelMessage(c, partnerId, {
        channelId: 'logistics', memberId: actorId(c, partnerId), lang: state.lang, at: new Date().toISOString(),
        text: t('ops_channel_issue', { desc: `${order.ref}: ${description.slice(0, 120)}` })
      });
      log(c, partnerId, 'order_issue', `${order.ref}: ${type}`);
      if (order.stage === LAST) TB.setOrderPaper(c, partnerId, openId, 'goods', 'problem');
      issueOpen = false;
      toast(t('ops_issue_toast'));
      return true;
    }, 'odBack');
  };

  window.TBOrders = { html };
})();
