/* PartPakt — the one document list of the Partner Workspace (Documents tab).
 * Shows every paper of the partnership with its one status. The status and the links to Readiness,
 * Trade Preparation, requests and files are kept in case-engine.js (documentList, syncDocuments). */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  const ICONS = { company: 'setup', product: 'shield-check', agreement: 'partnership', shipment: 'trade', travel: 'itinerary' };

  const ac = () => (typeof ensureCase === 'function' ? ensureCase() : null);
  const guided = () => !!(window.TBPresentation && window.TBPresentation.isGuided());
  const ic = (name, size) => (typeof window.tbIcon === 'function' ? window.tbIcon(name, size) : '');
  const currentId = c => window.TBPartnerSpace.partnerId(c);

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** Own papers are "ready", shared ones "agreed", the partner's "received". */
  function statusText(def, status) {
    if (status === 'missing' || status === 'received') return t(`dl_st_${status}_${def.owner}`);
    return t('dl_st_' + status);
  }

  /* ——— One row ——— */

  /** action: one more button, used by the orders (orders.js). */
  function rowHtml(def, action = '') {
    const id = def.id;
    const options = TB.documentStatusOptions(def);
    const expiry = ['soon', 'expired'].includes(def.expiry) ? def.expiry : '';
    const idle = def.conditional && def.status === 'missing';
    const noteId = 'dlNote-' + id;
    const source = def.source && def.source.url
      ? `<span class="prun-item-src">${safe(t('prun_source'))}: <a href="${safe(def.source.url)}" target="_blank" rel="noopener">${safe(def.source.name)} ↗</a></span>` : '';
    const note = `<p class="prun-item-note" id="${noteId}">${safe(t(def.noteKey))}</p>${source}`;
    const ask = def.owner === 'partner' && ['missing', 'stated'].includes(def.status)
      ? `<button type="button" class="btn small${idle ? ' outline' : ''}" onclick="askPartnerDocument('${id}')">${safe(t('dl_ask'))}</button>` : '';
    return `<li class="dl-row is-${idle ? 'idle' : def.status}${expiry ? ' is-' + expiry : ''}" data-doc="${id}">
      <div class="dl-text">
        <strong>${safe(t(def.labelKey))}</strong>
        <span class="dl-meta">${safe(t(def.owner === 'both' ? 'dl_owner_both' : 'prun_doc_owner_' + def.owner))}${def.conditional ? ` · ${safe(t('dl_if_needed'))}` : ''}${expiry ? ` · <b>${safe(t('prun_doc_status_' + expiry))}</b>` : ''}</span>
        ${guided() ? note : `<details class="prun-item-more"><summary>${safe(t('prun_why'))}</summary>${note}</details>`}
      </div>
      <div class="dl-controls">
        ${ask}${action}
        ${def.dated && def.status === 'received' ? `<label class="prun-inline"><span>${safe(t(def.registration ? 'prun_doc_recheck' : 'prun_doc_expiry'))}</span>
          <input type="date" class="field" id="dlDate-${id}" value="${safe(def.date)}" onchange="setListDocumentDate('${id}',this.value)"></label>` : ''}
        ${options.length ? `<label class="dl-status"><span class="sr-only">${safe(t('dl_status_of', { doc: t(def.labelKey) }))}</span>
          <select class="field" id="dlStatus-${id}" onchange="setListDocumentStatus('${id}',this.value)">${options.map(s =>
            `<option value="${s}"${s === def.status ? ' selected' : ''}>${safe(statusText(def, s))}</option>`).join('')}</select></label>`
          : `<span class="dl-pill">${safe(statusText(def, def.status))}</span>
          <button type="button" class="btn small outline" onclick="openPartnerTab('agreement')">${safe(t('ps_open_tab', { tab: t('ps_tab_agreement') }))}</button>`}
      </div>
    </li>`;
  }

  function groupHtml(id, body, count) {
    return `<section class="card dl-group" aria-labelledby="dlGroup-${id}">
      <div class="dl-group-head"><span class="dl-group-ic" aria-hidden="true">${ic(ICONS[id], 18)}</span>
        <h2 id="dlGroup-${id}">${safe(t('dl_group_' + id))}</h2>${count ? `<span class="dl-count">${safe(count)}</span>` : ''}</div>
      ${guided() ? `<p class="muted dl-group-lead">${safe(t('dl_group_lead_' + id))}</p>` : ''}
      ${body}
    </section>`;
  }

  /* ——— Papers that are not part of the status list ——— */

  /** One set per order; kept with the order under Orders & quality. */
  function shipmentHtml(c, partnerId) {
    if (!TB.isRunUnlocked(c, partnerId)) return groupHtml('shipment', `<p class="muted">${safe(t('dl_ship_later'))}</p>`);
    const shipments = TB.partnerRunFor(c, partnerId).shipments;
    const rows = shipments.map(sh => {
      const open = TB.shipmentOpenNow(c, partnerId, sh);
      const order = sh.orderId && TB.findPurchaseOrder(c, partnerId, sh.orderId);
      return `<li class="dl-row is-${open ? 'missing' : 'received'}"><div class="dl-text"><strong>${safe(order ? `${order.ref} · ${sh.ref}` : sh.ref)}</strong>
          ${order ? `<span class="dl-meta">${safe(t('ops_stage_' + TB.PO_STAGES[order.stage]))}</span>` : ''}</div>
        <div class="dl-controls"><span class="dl-pill">${safe(open ? t('prun_sh_open', { count: open }) : t('od_nothing_missing'))}</span>
          ${order ? `<button type="button" class="btn small outline" onclick="openOrder('${order.id}')">${safe(t('od_open'))}</button>` : ''}</div></li>`;
    }).join('');
    return groupHtml('shipment', `${rows ? `<ul class="dl-list">${rows}</ul>` : `<p class="muted">${safe(t('dl_ship_none'))}</p>`}
      <button type="button" class="btn small outline" onclick="openPartnerTab('orders','orders')">${safe(t('ps_open_tab', { tab: t('ps_tab_orders') }))}</button>`);
  }

  /** Passport and visa of the own team: only an end date, never shown to the partner. */
  function travelHtml(c, partnerId) {
    const docs = ((c.partnerRun[partnerId] || {}).documents) || {};
    const rows = TB.runDocumentCatalog(c, today()).filter(d => d.personal).map(d => {
      const doc = docs[d.id] || {};
      const state = TB.runDocumentStatus(doc, today());
      // Never "valid": entry rules ask for a minimum remaining validity per trip.
      const key = state === 'valid' ? 'check' : state;
      return `<li class="dl-row is-idle${state === 'soon' || state === 'expired' ? ' is-' + state : ''}"><div class="dl-text"><strong>${safe(t(d.labelKey))}</strong>
          <span class="dl-meta">${safe(t('prun_doc_status_' + key))}</span><p class="prun-item-note">${safe(t(d.noteKey))}</p>
          ${d.source ? `<span class="prun-item-src">${safe(t('prun_source'))}: <a href="${safe(d.source.url)}" target="_blank" rel="noopener">${safe(d.source.name)} ↗</a></span>` : ''}</div>
        <div class="dl-controls"><label class="prun-inline"><span>${safe(t('prun_doc_expiry'))}</span>
          <input type="date" class="field" id="dlDate-${d.id}" value="${safe(doc.expiry || '')}" onchange="setListDocumentDate('${d.id}',this.value)"></label></div></li>`;
    }).join('');
    return `<details class="card dl-travel"><summary>${ic(ICONS.travel, 18)}<span>${safe(t('dl_group_travel'))}</span><small>${safe(t('dl_travel_private'))}</small></summary><ul class="dl-list">${rows}</ul></details>`;
  }

  function html(c, partnerId) {
    const list = TB.documentList(c, partnerId, today());
    if (!list.length) return `<section class="card"><p class="muted">${safe(t('prun_sh_no_direction'))}</p></section>`;
    const all = TB.documentCounts(list);
    return `<section class="card dl-head">
        <h2>${safe(t('dl_title'))}</h2>
        <p class="dl-sum"><strong>${safe(t('dl_count', { done: all.done, total: all.total }))}</strong>${all.asked ? ` · ${safe(t('dl_waiting', { n: all.asked }))}` : ''}</p>
        <div class="dl-bar" aria-hidden="true"><span style="width:${all.total ? Math.round(all.done / all.total * 100) : 0}%"></span></div>
        <p class="muted">${safe(t(guided() ? 'dl_lead_guided' : 'dl_lead'))}</p>
      </section>
      ${TB.DOC_LIST_GROUPS.map(g => {
        // Papers that are only needed sometimes come last, so the needed ones are read first.
        const rows = list.filter(d => d.group === g).sort((a, b) => (a.conditional && a.status === 'missing') - (b.conditional && b.status === 'missing'));
        const n = TB.documentCounts(rows);
        return groupHtml(g, `<ul class="dl-list">${rows.map(d => rowHtml(d)).join('')}</ul>`, t('dl_count', { done: n.done, total: n.total }));
      }).join('')}
      ${shipmentHtml(c, partnerId)}
      ${travelHtml(c, partnerId)}`;
  }

  /* ——— Actions ——— */

  function change(id, fn) {
    const c = ac();
    const partnerId = c && currentId(c);
    if (partnerId == null || !fn(c, partnerId)) return;
    touchCase(c);
    persist();
    const focused = document.activeElement && document.activeElement.id;
    window.renderPartnership();
    const el = focused && document.getElementById(focused);
    if (el) el.focus({ preventScroll: true });
  }

  window.setListDocumentStatus = function (id, status) {
    change(id, (c, partnerId) => {
      if (!TB.setDocumentStatus(c, partnerId, id, status)) return false;
      toast(t('dl_toast_saved'));
      return true;
    });
  };

  window.setListDocumentDate = function (id, value) {
    change(id, (c, partnerId) => TB.setRunDocument(c, partnerId, id, 'expiry', value));
  };

  /** Opens the request for this paper, ready to send. */
  window.askPartnerDocument = function (id) {
    const c = ac();
    const partnerId = c && currentId(c);
    const def = partnerId == null ? null : TB.documentDefs(c, today()).find(d => d.id === id);
    if (!def || def.owner !== 'partner') return;
    const name = t(def.labelKey);
    window.requestPartnerDoc(partnerId, def.ready || 'doc:' + id, def.ready ? null : { title: name, ask: t('dl_ask_text', { doc: name }) });
  };

  /** Small link for Readiness (kind 'ready') and Trade Preparation (kind 'prep'): the status of the same paper in the list. */
  function chipHtml(c, partnerId, kind, itemId) {
    if (!c || partnerId == null) return '';
    const has = d => (kind === 'ready' ? d.ready === itemId : d.prep.includes(itemId));
    const def = TB.documentList(c, partnerId, today()).find(has);
    if (!def) return '';
    return `<button type="button" class="dl-chip is-${def.status}" onclick="openListDocument(${Number(partnerId)},'${def.id}')">${ic('clipboard-list', 14)}<span>${safe(t('dl_chip', { status: statusText(def, def.status) }))}</span></button>`;
  }

  window.openListDocument = function (partnerId, id) {
    const c = ac();
    if (currentId(c) !== Number(partnerId)) window.choosePartner(partnerId);
    window.openPartnerTab('documents', 'list');
    const row = document.querySelector(`#partnershipWorkspace [data-doc="${id}"]`);
    if (!row) return;
    // go() scrolls to the top first.
    setTimeout(() => row.scrollIntoView({ block: 'center' }), 60);
    const field = row.querySelector('select,button');
    if (field) field.focus({ preventScroll: true });
  };

  window.TBDocList = { html, rowHtml, chipHtml, today };
})();
