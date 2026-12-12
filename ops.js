/* PartPakt — Shared Workspace Business Operations (Package 5).
 * Document library, purchase orders / shipment timeline, agreements & demo signatures.
 * Reuses board tasks, channels, experts, quality and protected documents — no cloud backend.
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;

  let libFilter = 'all';
  let libQuery = '';
  let libView = 'list';
  let libDetailId = '';
  let libUploadOpen = false;
  let orderDetailId = '';
  let orderCreateOpen = false;
  let issueOpen = false;
  let agrDetailId = '';

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function save(c) {
    if (c && typeof touchCase === 'function') touchCase(c);
    if (typeof persist === 'function') persist();
  }

  function guided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function monogram(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function memberById(run, id) {
    return (run.members || []).find(m => m.id === id) || null;
  }

  function fmtDay(iso) {
    if (!iso) return '—';
    const loc = (window.state && state.lang === 'de') ? 'de-DE' : (window.state && state.lang === 'id') ? 'id-ID' : 'en-GB';
    const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function fmtBytes(n) {
    const gb = n / (1024 * 1024 * 1024);
    if (gb >= 0.1) return gb.toFixed(1) + ' GB';
    const mb = n / (1024 * 1024);
    return mb.toFixed(1) + ' MB';
  }

  function money(order) {
    const total = (order.quantity || 0) * (order.unitPrice || 0);
    if (order.currency === 'IDR') return 'Rp ' + Math.round(total).toLocaleString('id-ID');
    return '€' + total.toLocaleString('en-GB', { maximumFractionDigits: 0 });
  }

  function productLabel(id) {
    return t('ops_product_' + id);
  }

  function withOps(fn) {
    const c = ac();
    if (!c) return;
    const pid = typeof window.getRunPartnerId === 'function' ? window.getRunPartnerId() : null;
    const ids = TB.runPartnerIds(c);
    if (!ids.length) return;
    const partnerId = pid != null && ids.includes(Number(pid)) ? Number(pid) : ids[0];
    if (fn(c, partnerId) === false) return;
    save(c);
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  }

  /* ——— Documents library ——— */

  function filterDocs(c, partnerId) {
    const actor = TB.actingMember(c, partnerId);
    let list = TB.libraryDocsVisible(c, partnerId, actor);
    const q = libQuery.trim().toLowerCase();
    if (q) list = list.filter(d => d.title.toLowerCase().includes(q));
    if (libFilter === 'recent') {
      list = list.slice().sort((a, b) => String(b.modifiedAt).localeCompare(String(a.modifiedAt))).slice(0, 12);
    } else if (libFilter === 'shared_with_me') {
      list = list.filter(d => d.visibility === 'shared' && d.memberId !== (actor && actor.id));
    } else if (libFilter === 'awaiting_review') {
      list = list.filter(d => d.status === 'under_review' || d.status === 'awaiting_expert');
    } else if (TB.LIBRARY_FOLDERS.includes(libFilter)) {
      list = list.filter(d => d.folder === libFilter);
    }
    return list;
  }

  function librarySidebar() {
    const filters = [
      ['all', 'ops_lib_all'], ['recent', 'ops_lib_recent'], ['shared_with_me', 'ops_lib_shared'], ['awaiting_review', 'ops_lib_awaiting'],
      ...TB.LIBRARY_FOLDERS.map(f => [f, 'ops_folder_' + f])
    ];
    return `<aside class="ops-rail" aria-label="${safe(t('ops_lib_rail'))}">
      ${filters.map(([id, key]) => `<button type="button" class="ops-rail-btn${libFilter === id ? ' is-on' : ''}" onclick="opsSetLibFilter('${id}')">${safe(t(key))}</button>`).join('')}
    </aside>`;
  }

  function libraryListHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const docs = filterDocs(c, partnerId);
    if (!docs.length) return `<p class="muted">${safe(t('ops_lib_empty'))}</p>`;
    if (libView === 'grid') {
      return `<ul class="ops-doc-grid">${docs.map(d => {
        const who = memberById(run, d.memberId);
        return `<li class="ops-doc-card" onclick="opsOpenLibraryDoc('${d.id}')">
          <strong>${safe(d.title)}</strong>
          <span class="ops-pill is-${d.status}">${safe(t('ops_doc_status_' + d.status))}</span>
          <span class="muted">${safe(who ? who.name : t('sw_someone'))} · ${safe(t('ops_vis_' + d.visibility))}</span>
        </li>`;
      }).join('')}</ul>`;
    }
    return `<table class="ops-table"><thead><tr>
      <th>${safe(t('ops_col_doc'))}</th><th>${safe(t('ops_col_by'))}</th>
      <th>${safe(t('ops_col_status'))}</th><th>${safe(t('ops_col_vis'))}</th><th>${safe(t('ops_col_modified'))}</th>
    </tr></thead><tbody>${docs.map(d => {
      const who = memberById(run, d.memberId);
      return `<tr class="ops-row" onclick="opsOpenLibraryDoc('${d.id}')">
        <td><strong>${safe(d.title)}</strong><span class="muted"> · ${safe(t('ops_folder_' + d.folder))}</span></td>
        <td>${safe(who ? who.name : '—')}</td>
        <td><span class="ops-pill is-${d.status}">${safe(t('ops_doc_status_' + d.status))}</span></td>
        <td>${safe(t('ops_vis_' + d.visibility))}</td>
        <td>${safe(fmtDay(String(d.modifiedAt).slice(0, 10)))}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function libraryDetailHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const d = TB.findLibraryDoc(c, partnerId, libDetailId);
    if (!d) return '';
    const who = memberById(run, d.memberId);
    const rev = memberById(run, d.reviewerId);
    return `<div class="ops-detail card">
      <div class="prun-sec-head">
        <h3>${safe(d.title)}</h3>
        <button type="button" class="btn small outline" onclick="opsCloseLibraryDoc()">${safe(t('ops_close'))}</button>
      </div>
      <p class="sw-demo-note">${safe(t('ops_lib_demo'))}</p>
      <div class="ops-meta">
        <span class="ops-pill is-${d.status}">${safe(t('ops_doc_status_' + d.status))}</span>
        <span>${safe(t('ops_vis_' + d.visibility))}</span>
        <span>${safe(who ? who.name : '—')}</span>
        ${rev ? `<span>${safe(t('ops_reviewer'))}: ${safe(rev.name)}</span>` : ''}
      </div>
      <h4>${safe(t('ops_versions'))}</h4>
      <ul class="ops-compact">${(d.versions || []).map(v =>
        `<li>${safe(v.label)} · ${safe(fmtDay(String(v.at).slice(0, 10)))} · ${safe((memberById(run, v.by) || {}).name || v.by || '—')}</li>`
      ).join('') || `<li class="muted">${safe(t('ops_versions_empty'))}</li>`}</ul>
      <h4>${safe(t('ops_ai_title'))}</h4>
      <p class="sw-demo-note">${safe(t('ops_ai_demo'))}</p>
      <p>${safe(d.aiSummary || t('ops_ai_none'))}</p>
      ${(d.aiIssues || []).length ? `<ul class="ops-compact">${d.aiIssues.map(i => `<li>${safe(i)}</li>`).join('')}</ul>` : ''}
      <div class="ops-actions">
        <button type="button" class="btn small outline" onclick="opsShareLibraryDoc('${d.id}')">${safe(t('ops_share'))}</button>
        <button type="button" class="btn small outline" onclick="opsRequestReview('${d.id}')">${safe(t('ops_request_review'))}</button>
        <button type="button" class="btn small outline" onclick="opsApproveLibraryDoc('${d.id}')">${safe(t('ops_approve_doc'))}</button>
        <button type="button" class="btn small outline" onclick="opsTaskFromLibraryDoc('${d.id}')">${safe(t('ops_create_task'))}</button>
        <button type="button" class="btn small outline" onclick="opsExpertFromLibraryDoc('${d.id}')">${safe(t('ops_expert_review'))}</button>
        <button type="button" class="btn small outline" onclick="opsPostLibraryDoc('${d.id}')">${safe(t('ops_share_channel'))}</button>
        <button type="button" class="btn small" onclick="opsPreviewLibraryDoc('${d.id}')">${safe(t('ops_preview'))}</button>
      </div>
    </div>`;
  }

  function uploadModalHtml(c, partnerId) {
    if (!libUploadOpen) return '';
    const run = TB.partnerRunFor(c, partnerId);
    return `<div class="modalback show" onclick="if(event.target===this)opsCloseUpload()">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="opsUpTitle">
        <h2 id="opsUpTitle">${safe(t('ops_upload_title'))}</h2>
        <p class="sw-demo-note">${safe(t('ops_upload_demo'))}</p>
        <label class="prun-q-field"><span>${safe(t('ops_upload_name'))}</span>
          <input id="opsUpTitleIn" class="field" maxlength="120" value="Brake Pad Certificate Sample.pdf"></label>
        <label class="prun-q-field"><span>${safe(t('ops_col_folder'))}</span>
          <select id="opsUpFolder" class="field">${TB.LIBRARY_FOLDERS.map(f =>
            `<option value="${f}">${safe(t('ops_folder_' + f))}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_col_vis'))}</span>
          <select id="opsUpVis" class="field">
            <option value="shared">${safe(t('ops_vis_shared'))}</option>
            <option value="private">${safe(t('ops_vis_private'))}</option>
          </select></label>
        <div class="ops-actions">
          <button type="button" class="btn outline" onclick="opsCloseUpload()">${safe(t('ops_cancel'))}</button>
          <button type="button" class="btn" onclick="opsSubmitUpload()">${safe(t('ops_upload_submit'))}</button>
        </div>
      </div>
    </div>`;
  }

  function currentDemoPlan() {
    return (window.TBCase && TB.normalizeDemoPlan)
      ? TB.normalizeDemoPlan(window.state && state.demoPlan)
      : 'annual';
  }

  function planStorageQuota() {
    const B = window.TBBilling;
    if (B && B.planStorageBytes) {
      const bytes = B.planStorageBytes(currentDemoPlan());
      if (bytes > 0) return bytes;
      if (currentDemoPlan() === 'pass') return Math.round(1 * 1024 * 1024 * 1024);
    }
    return TB.LIBRARY_QUOTA_BYTES;
  }

  function documentsPanel(c, partnerId, partner) {
    TB.ensureDemoOps(c, partnerId);
    const used = TB.libraryStorageUsed(c, partnerId);
    const quota = planStorageQuota();
    const displayUsed = Math.max(used, Math.min(quota * 0.24, quota));
    return `<div class="ops-docs">
      <div class="ops-toolbar">
        <div>
          <h2>${safe(t('ops_lib_title'))}</h2>
          <p class="muted">${safe(t(guided() ? 'ops_lib_lead_guided' : 'ops_lib_lead'))}</p>
          <p class="ops-quota">${safe(t('ops_storage', { used: fmtBytes(displayUsed), total: fmtBytes(quota || TB.LIBRARY_QUOTA_BYTES) }))}</p>
        </div>
        <div class="ops-toolbar-actions">
          <input id="opsLibSearch" class="field" type="search" placeholder="${safe(t('ops_search'))}" value="${safe(libQuery)}" oninput="opsSetLibQuery(this.value)">
          <button type="button" class="btn small outline" onclick="opsSetLibView('${libView === 'list' ? 'grid' : 'list'}')">${safe(t(libView === 'list' ? 'ops_view_grid' : 'ops_view_list'))}</button>
          <button type="button" class="btn small" onclick="opsOpenUpload()">${safe(t('ops_upload'))}</button>
        </div>
      </div>
      <p class="sw-demo-note">${safe(t('ops_lib_demo'))}</p>
      <div class="ops-lib-layout">
        ${librarySidebar()}
        <div class="ops-lib-main">
          ${libraryListHtml(c, partnerId)}
          ${libDetailId ? libraryDetailHtml(c, partnerId) : ''}
        </div>
      </div>
      ${uploadModalHtml(c, partnerId)}
    </div>`;
  }

  /* ——— Orders ——— */

  function ordersDashboard(c, partnerId) {
    const s = TB.orderStats(c, partnerId);
    const keys = ['active', 'awaiting_confirmation', 'in_preparation', 'in_transit', 'delivered', 'outstanding_issues'];
    return `<ul class="ops-stats">${keys.map(k =>
      `<li><strong>${s[k]}</strong><span>${safe(t('ops_stat_' + k))}</span></li>`
    ).join('')}</ul>`;
  }

  function orderCreateModal(c, partnerId) {
    if (!orderCreateOpen) return '';
    const run = TB.partnerRunFor(c, partnerId);
    return `<div class="modalback show" onclick="if(event.target===this)opsCloseOrderCreate()">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="opsPoTitle">
        <h2 id="opsPoTitle">${safe(t('ops_po_create_title'))}</h2>
        <p class="sw-demo-note">${safe(t('ops_po_demo'))}</p>
        <label class="prun-q-field"><span>${safe(t('ops_po_product'))}</span>
          <select id="opsPoProduct" class="field">${TB.PO_PRODUCTS.map(p =>
            `<option value="${p}">${safe(productLabel(p))}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_qty'))}</span>
          <input id="opsPoQty" class="field" type="number" min="1" value="500"></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_unit'))}</span>
          <input id="opsPoUnit" class="field" type="number" min="0" step="0.1" value="15"></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_delivery'))}</span>
          <input id="opsPoDue" class="field" type="date"></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_owner'))}</span>
          <select id="opsPoOwner" class="field">${run.members.map(m =>
            `<option value="${m.id}"${m.id === 'tm-thomas' ? ' selected' : ''}>${safe(m.name)}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_notes'))}</span>
          <textarea id="opsPoNotes" class="field" rows="2">${safe(t('ops_po_notes_sample'))}</textarea></label>
        <div class="ops-actions">
          <button type="button" class="btn outline" onclick="opsCloseOrderCreate()">${safe(t('ops_cancel'))}</button>
          <button type="button" class="btn" onclick="opsSubmitOrder()">${safe(t('ops_po_submit'))}</button>
        </div>
      </div>
    </div>`;
  }

  function issueModal(c, partnerId) {
    if (!issueOpen) return '';
    const orders = TB.purchaseOrdersFor(c, partnerId);
    const run = TB.partnerRunFor(c, partnerId);
    return `<div class="modalback show" onclick="if(event.target===this)opsCloseIssue()">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="opsIsTitle">
        <h2 id="opsIsTitle">${safe(t('ops_issue_title'))}</h2>
        <p class="sw-demo-note">${safe(t('ops_issue_demo'))}</p>
        <label class="prun-q-field"><span>${safe(t('ops_issue_type'))}</span>
          <select id="opsIsType" class="field">${TB.ORDER_ISSUE_TYPES.map(ty =>
            `<option value="${ty}">${safe(t('ops_issue_type_' + ty))}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_issue_order'))}</span>
          <select id="opsIsOrder" class="field">${orders.map(o =>
            `<option value="${o.id}">${safe(o.ref)}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_issue_qty'))}</span>
          <input id="opsIsQty" class="field" type="number" min="0" value="15"></label>
        <label class="prun-q-field"><span>${safe(t('ops_issue_priority'))}</span>
          <select id="opsIsPrio" class="field">${TB.ORDER_ISSUE_PRIORITIES.map(p =>
            `<option value="${p}"${p === 'high' ? ' selected' : ''}>${safe(t('sw_board_prio_' + p))}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_po_owner'))}</span>
          <select id="opsIsOwner" class="field">${run.members.map(m =>
            `<option value="${m.id}"${m.id === 'tm-anna' ? ' selected' : ''}>${safe(m.name)}</option>`).join('')}</select></label>
        <label class="prun-q-field"><span>${safe(t('ops_issue_desc'))}</span>
          <textarea id="opsIsDesc" class="field" rows="3">${safe(t('ops_issue_sample'))}</textarea></label>
        <div class="ops-actions">
          <button type="button" class="btn outline" onclick="opsCloseIssue()">${safe(t('ops_cancel'))}</button>
          <button type="button" class="btn" onclick="opsSubmitIssue()">${safe(t('ops_issue_submit'))}</button>
        </div>
      </div>
    </div>`;
  }

  function orderDetailHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const o = TB.findPurchaseOrder(c, partnerId, orderDetailId);
    if (!o) return '';
    const owner = memberById(run, o.ownerId);
    const docs = (o.docIds || []).map(id => TB.findLibraryDoc(c, partnerId, id)).filter(Boolean);
    const issues = TB.orderIssuesFor(c, partnerId).filter(i => i.orderId === o.id);
    const tasks = (o.taskIds || []).map(id => TB.findBoardTask(c, partnerId, id)).filter(Boolean);
    const related = TB.boardTasksFor(c, partnerId).filter(tk =>
      /brake|import|shipment|packing|po-001|trial/i.test(tk.title + ' ' + (tk.description || ''))
    ).slice(0, 4);
    return `<section class="ops-detail card">
      <div class="prun-sec-head">
        <h3>${safe(o.ref)} · ${safe(productLabel(o.productId))}</h3>
        <button type="button" class="btn small outline" onclick="opsCloseOrder()">${safe(t('ops_close'))}</button>
      </div>
      <p class="sw-demo-note">${safe(t('ops_po_demo'))}</p>
      <div class="ops-meta">
        <span class="ops-pill is-${o.status}">${safe(t('ops_po_status_' + o.status))}</span>
        <span>${safe(o.quantity)} × ${safe(money({ ...o, quantity: 1 }))} = <strong>${safe(money(o))}</strong></span>
        <span>${safe(t('ops_po_delivery'))}: ${safe(fmtDay(o.expectedDelivery))}</span>
        <span>${safe(owner ? owner.name : '—')}</span>
      </div>
      ${o.notes ? `<p>${safe(o.notes)}</p>` : ''}
      <h4>${safe(t('ops_timeline'))}</h4>
      <ol class="ops-timeline">${TB.PO_STAGES.map((st, i) =>
        `<li class="${i < o.stage ? 'is-done' : i === o.stage ? 'is-now' : ''}">${safe(t('ops_stage_' + st))}</li>`
      ).join('')}</ol>
      <div class="ops-actions">
        <button type="button" class="btn" onclick="opsAdvanceOrder('${o.id}')"${o.stage >= TB.PO_STAGES.length - 1 ? ' disabled' : ''}>${safe(t('ops_simulate_next'))}</button>
        <button type="button" class="btn outline" onclick="opsTaskFromOrder('${o.id}')">${safe(t('ops_create_task'))}</button>
        <button type="button" class="btn outline" onclick="opsOpenIssue()">${safe(t('ops_report_issue'))}</button>
      </div>
      <h4>${safe(t('ops_related_docs'))}</h4>
      <ul class="ops-compact">${docs.map(d => `<li><button type="button" class="ch-linkish" onclick="setRunTab('documents');opsOpenLibraryDoc('${d.id}')">${safe(d.title)}</button></li>`).join('')
        || `<li class="muted">${safe(t('ops_no_docs'))}</li>`}</ul>
      <h4>${safe(t('ops_related_tasks'))}</h4>
      <ul class="ops-compact">${[...tasks, ...related].slice(0, 5).map(tk =>
        `<li>${safe(tk.title)} · ${safe(t('sw_board_status_' + tk.status))}</li>`
      ).join('') || `<li class="muted">${safe(t('ops_no_tasks'))}</li>`}</ul>
      <h4>${safe(t('ops_issues'))}</h4>
      <ul class="ops-compact">${issues.map(i =>
        `<li><strong>${safe(t('ops_issue_type_' + i.type))}</strong> — ${safe(i.description)}</li>`
      ).join('') || `<li class="muted">${safe(t('ops_no_issues'))}</li>`}</ul>
      <h4>${safe(t('ops_history'))}</h4>
      <ul class="ops-compact">${(o.history || []).slice().reverse().map(h =>
        `<li>${safe(fmtDay(String(h.at).slice(0, 10)))}: ${safe(h.text)}</li>`
      ).join('')}</ul>
    </section>`;
  }

  function ordersPanel(c, partnerId, partner, legacyHtml) {
    TB.ensureDemoOps(c, partnerId);
    const B = window.TBBilling;
    const allowed = !B || !B.planFeature || B.planFeature(currentDemoPlan(), 'orders') === true;
    const primary = TB.purchaseOrdersFor(c, partnerId).filter(o => /^po-demo-[1-4]$/.test(o.id) || !/^po-demo-/.test(o.id));
    const list = primary.length ? primary : TB.purchaseOrdersFor(c, partnerId).slice(0, 8);
    const gate = allowed ? '' : `<div class="prun-plan-banner" role="note">
      <p><strong>${safe(t('bill_upgrade_title'))}</strong> ${safe(t('bill_up_orders_note'))}</p>
      <button type="button" class="btn small" onclick="typeof openUpgradeModal==='function'&&openUpgradeModal('orders','annual')">${safe(t('plan_try_annual'))}</button>
    </div>`;
    return `<div class="ops-orders">
      <div class="ops-toolbar">
        <div>
          <h2>${safe(t('ops_orders_title'))}</h2>
          <p class="muted">${safe(t(guided() ? 'ops_orders_lead_guided' : 'ops_orders_lead'))}</p>
        </div>
        <div class="ops-toolbar-actions">
          <button type="button" class="btn outline" onclick="opsOpenIssue()">${safe(t('ops_report_issue'))}</button>
          <button type="button" class="btn" onclick="${allowed ? 'opsOpenOrderCreate()' : "openUpgradeModal('orders','annual')"}">${safe(t('ops_po_create'))}</button>
        </div>
      </div>
      ${gate}
      <p class="sw-demo-note">${safe(t('ops_po_demo'))}</p>
      ${ordersDashboard(c, partnerId)}
      <table class="ops-table"><thead><tr>
        <th>${safe(t('ops_col_order'))}</th><th>${safe(t('ops_po_product'))}</th>
        <th>${safe(t('ops_po_qty'))}</th><th>${safe(t('ops_col_value'))}</th><th>${safe(t('ops_col_status'))}</th>
      </tr></thead><tbody>${list.map(o =>
        `<tr class="ops-row" onclick="opsOpenOrder('${o.id}')">
          <td><strong>${safe(o.ref)}</strong></td>
          <td>${safe(productLabel(o.productId))}</td>
          <td>${safe(String(o.quantity))}</td>
          <td>${safe(money(o))}</td>
          <td><span class="ops-pill is-${o.status}">${safe(t('ops_po_status_' + o.status))}</span></td>
        </tr>`
      ).join('')}</tbody></table>
      ${orderDetailId ? orderDetailHtml(c, partnerId) : ''}
      ${typeof window.TBCultureTips !== 'undefined' && window.TBCultureTips.tipHtml
        ? window.TBCultureTips.tipHtml(c, partnerId, { limit: 1, titleKey: 'ci_tip_board' }) : ''}
      ${legacyHtml || ''}
      ${orderCreateModal(c, partnerId)}
      ${issueModal(c, partnerId)}
    </div>`;
  }

  /* ——— Agreements ——— */

  function agreementDetailHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const a = TB.findOpsAgreement(c, partnerId, agrDetailId);
    if (!a) return '';
    const actor = TB.actingMember(c, partnerId);
    const doc = a.docId ? TB.findLibraryDoc(c, partnerId, a.docId) : null;
    const canApprove = actor && actor.role === 'manager';
    const report = TB.demoExpertContractReport();
    return `<section class="ops-detail card">
      <div class="prun-sec-head">
        <h3>${safe(a.title)} · ${safe(a.version)}</h3>
        <button type="button" class="btn small outline" onclick="opsCloseAgreement()">${safe(t('ops_close'))}</button>
      </div>
      <p class="sw-demo-note">${safe(t('ops_agr_demo'))}</p>
      <span class="ops-pill is-${a.status}">${safe(t('ops_agr_status_' + a.status))}</span>
      <p>${safe(a.summary)}</p>
      <h4>${safe(t('ops_agr_commercial'))}</h4>
      <p>${safe(a.commercial || '—')}</p>
      ${doc ? `<p><button type="button" class="ch-linkish" onclick="setRunTab('documents');opsOpenLibraryDoc('${doc.id}')">${safe(doc.title)}</button></p>` : ''}
      <h4>${safe(t('ops_agr_diff'))}</h4>
      <ul class="ops-compact">${(a.diff || []).map(d =>
        `<li><strong>${safe(d.field)}</strong>: ${safe(d.from)} → ${safe(d.to)}</li>`
      ).join('') || `<li class="muted">${safe(t('ops_agr_diff_empty'))}</li>`}</ul>
      <h4>${safe(t('ops_agr_negotiation'))}</h4>
      <ul class="ops-compact">${(a.negotiation || []).map(n =>
        `<li>${safe(fmtDay(String(n.at).slice(0, 10)))}: ${safe(n.text)}</li>`
      ).join('')}</ul>
      <h4>${safe(t('ops_agr_expert'))}</h4>
      <p class="sw-demo-note">${safe(t('ops_agr_expert_demo'))}</p>
      <ul class="ops-compact">${(a.expertFindings || report.findings).map(f =>
        `<li><strong>${safe(f.topic)}</strong> — ${safe(f.finding)}</li>`
      ).join('')}</ul>
      <p>${safe(report.recommendation)}</p>
      <button type="button" class="btn small outline" onclick="opsTaskFromAgreement('${a.id}')">${safe(t('ops_create_task'))}</button>
      <button type="button" class="btn small outline" onclick="opsBookContractExpert()">${safe(t('ops_expert_review'))}</button>
      <h4>${safe(t('ops_agr_approvals'))}</h4>
      <p>${safe(t('ops_agr_us'))}: ${a.approvals.us ? '✓' : '—'} · ${safe(t('ops_agr_partner'))}: ${a.approvals.partner ? '✓' : '—'}</p>
      <div class="ops-actions">
        ${canApprove ? `<button type="button" class="btn" onclick="opsApproveAgreement('${a.id}')">${safe(t('ops_agr_approve'))}</button>` : `<p class="muted">${safe(t('ops_agr_switch_manager'))}</p>`}
        <button type="button" class="btn outline" onclick="opsSignAgreement('${a.id}')" ${!(a.approvals.us && a.approvals.partner) ? 'disabled' : ''}>${safe(t('ops_agr_sign'))}</button>
      </div>
      <p class="sw-demo-note">${safe(t('ops_agr_sign_demo'))}</p>
    </section>`;
  }

  function agreementsPanel(c, partnerId, partner) {
    TB.ensureDemoOps(c, partnerId);
    const list = TB.opsAgreementsFor(c, partnerId);
    return `<div class="ops-agreements">
      <div class="ops-toolbar">
        <div>
          <h2>${safe(t('ops_agr_title'))}</h2>
          <p class="muted">${safe(t(guided() ? 'ops_agr_lead_guided' : 'ops_agr_lead'))}</p>
        </div>
      </div>
      <p class="sw-demo-note">${safe(t('ops_agr_demo'))}</p>
      <ol class="ops-timeline ops-agr-flow">${['draft', 'partner_review', 'negotiation', 'expert_consultation', 'management_approval', 'signed', 'active'].map(st =>
        `<li>${safe(t('ops_agr_status_' + st))}</li>`
      ).join('')}</ol>
      <table class="ops-table"><thead><tr>
        <th>${safe(t('ops_col_agreement'))}</th><th>${safe(t('ops_col_version'))}</th><th>${safe(t('ops_col_status'))}</th>
      </tr></thead><tbody>${list.map(a =>
        `<tr class="ops-row" onclick="opsOpenAgreement('${a.id}')">
          <td><strong>${safe(a.title)}</strong></td>
          <td>${safe(a.version)}</td>
          <td><span class="ops-pill is-${a.status}">${safe(t('ops_agr_status_' + a.status))}</span></td>
        </tr>`
      ).join('')}</tbody></table>
      ${agrDetailId ? agreementDetailHtml(c, partnerId) : ''}
      ${typeof window.TBCultureTips !== 'undefined' && window.TBCultureTips.tipHtml
        ? window.TBCultureTips.tipHtml(c, partnerId, { limit: 1, titleKey: 'ci_tip_title' }) : ''}
    </div>`;
  }

  /* ——— Window actions ——— */

  window.opsSetLibFilter = function (id) {
    libFilter = id;
    libDetailId = '';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsSetLibQuery = function (v) {
    libQuery = String(v || '');
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsSetLibView = function (v) {
    libView = v === 'grid' ? 'grid' : 'list';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsOpenLibraryDoc = function (id) {
    libDetailId = id;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseLibraryDoc = function () {
    libDetailId = '';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsOpenUpload = function () {
    libUploadOpen = true;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseUpload = function () {
    libUploadOpen = false;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsSubmitUpload = function () {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const title = (document.getElementById('opsUpTitleIn') || {}).value || 'Sample document.pdf';
      const folder = (document.getElementById('opsUpFolder') || {}).value || 'technical';
      const visibility = (document.getElementById('opsUpVis') || {}).value || 'shared';
      const ai = TB.demoLibraryAi(title);
      const doc = TB.addLibraryDoc(c, partnerId, {
        title: String(title).slice(0, 120),
        folder,
        visibility,
        status: 'available',
        memberId: actor ? actor.id : '',
        sample: true,
        format: 'pdf',
        size: 150000,
        aiSummary: ai.aiSummary,
        aiIssues: ai.aiIssues,
        versions: [{ id: 'lv-new', label: 'v1', at: new Date().toISOString(), by: actor ? actor.id : '' }]
      });
      if (!doc) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'library_uploaded',
        targetName: doc.title,
        visibility: 'shared'
      });
      libUploadOpen = false;
      libDetailId = doc.id;
      if (typeof toast === 'function') toast(t('ops_upload_toast'));
    });
  };
  window.opsShareLibraryDoc = function (id) {
    withOps((c, partnerId) => {
      const d = TB.findLibraryDoc(c, partnerId, id);
      if (!d) return false;
      TB.updateLibraryDoc(c, partnerId, id, { visibility: d.visibility === 'shared' ? 'private' : 'shared' });
      if (typeof toast === 'function') toast(t('ops_share_toast'));
    });
  };
  window.opsRequestReview = function (id) {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const other = TB.cultureComparePartner(c, partnerId, actor);
      TB.updateLibraryDoc(c, partnerId, id, {
        status: 'under_review',
        reviewerId: other ? other.id : 'tm-anna'
      });
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'library_reviewed',
        targetName: (TB.findLibraryDoc(c, partnerId, id) || {}).title || id,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ops_review_toast'));
    });
  };
  window.opsApproveLibraryDoc = function (id) {
    withOps((c, partnerId) => {
      TB.updateLibraryDoc(c, partnerId, id, { status: 'approved' });
      if (typeof toast === 'function') toast(t('ops_approve_toast'));
    });
  };
  window.opsTaskFromLibraryDoc = function (id) {
    withOps((c, partnerId) => {
      const d = TB.findLibraryDoc(c, partnerId, id);
      if (!d) return false;
      const actor = TB.actingMember(c, partnerId);
      const task = TB.addBoardTask(c, partnerId, {
        title: t('ops_task_from_doc', { name: d.title }),
        description: d.aiSummary || d.title,
        category: d.folder === 'contracts' ? 'commercial' : d.folder === 'certificates' ? 'compliance' : 'technical',
        status: 'todo',
        priority: 'high',
        assigneeIds: d.reviewerId ? [d.reviewerId] : (actor ? [actor.id] : []),
        createdBy: actor ? actor.id : '',
        visibility: 'shared',
        attachmentRefs: [{ label: d.title, status: 'available' }]
      });
      if (task) TB.appendRunActivity(c, partnerId, { memberId: actor ? actor.id : '', action: 'task_created', targetName: task.title, visibility: 'shared' });
      if (typeof toast === 'function') toast(t('ops_task_toast'));
    });
  };
  window.opsExpertFromLibraryDoc = function () {
    TB.updateLibraryDoc && withOps((c, partnerId) => {
      const d = TB.findLibraryDoc(c, partnerId, libDetailId);
      if (d) TB.updateLibraryDoc(c, partnerId, d.id, { status: 'awaiting_expert' });
    });
    if (typeof go === 'function') go('experts');
  };
  window.opsPostLibraryDoc = function (id) {
    withOps((c, partnerId) => {
      const d = TB.findLibraryDoc(c, partnerId, id);
      const actor = TB.actingMember(c, partnerId);
      if (!d) return false;
      TB.addChannelMessage(c, partnerId, {
        channelId: d.folder === 'orders' ? 'logistics' : d.folder === 'contracts' ? 'commercial' : 'technical',
        memberId: actor ? actor.id : '',
        text: t('ops_channel_doc', { name: d.title }),
        lang: 'en',
        docRef: d.title,
        at: new Date().toISOString()
      });
      if (typeof toast === 'function') toast(t('ops_channel_toast'));
    });
  };
  window.opsPreviewLibraryDoc = function (id) {
    withOps((c, partnerId) => {
      const d = TB.findLibraryDoc(c, partnerId, id);
      if (!d) return false;
      const blob = new Blob([
        d.title + '\n\n' + (d.aiSummary || '') + '\n\n' + t('ops_preview_demo')
      ], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (d.title || 'document').replace(/[^\w.\-]+/g, '_') + '.txt';
      a.click();
      URL.revokeObjectURL(a.href);
      return false;
    });
  };

  window.opsOpenOrder = function (id) {
    orderDetailId = id;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseOrder = function () {
    orderDetailId = '';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsOpenOrderCreate = function () {
    orderCreateOpen = true;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseOrderCreate = function () {
    orderCreateOpen = false;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsSubmitOrder = function () {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const productId = (document.getElementById('opsPoProduct') || {}).value || 'brake_pads';
      const quantity = Number((document.getElementById('opsPoQty') || {}).value || 500);
      const unitPrice = Number((document.getElementById('opsPoUnit') || {}).value || 15);
      const expectedDelivery = (document.getElementById('opsPoDue') || {}).value || '';
      const ownerId = (document.getElementById('opsPoOwner') || {}).value || (actor ? actor.id : '');
      const notes = (document.getElementById('opsPoNotes') || {}).value || '';
      const order = TB.addPurchaseOrder(c, partnerId, {
        productId, quantity, unitPrice, expectedDelivery, ownerId, notes,
        status: 'awaiting_confirmation', stage: 0, currency: 'EUR'
      });
      if (!order) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'order_created',
        targetName: order.ref,
        visibility: 'shared'
      });
      orderCreateOpen = false;
      orderDetailId = order.id;
      if (typeof toast === 'function') toast(t('ops_po_toast'));
    });
  };
  window.opsAdvanceOrder = function (id) {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const order = TB.advancePurchaseOrder(c, partnerId, id, actor ? actor.id : '');
      if (!order) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'order_advanced',
        targetName: order.ref + ' → ' + TB.PO_STAGES[order.stage],
        visibility: 'shared'
      });
      if (order.expectedDelivery && order.stage === 5) {
        TB.addMeetingNote(c, partnerId, {
          date: new Date().toISOString().slice(0, 10),
          agreed: t('ops_cal_transit', { ref: order.ref }),
          next: t('ops_cal_transit_next'),
          owner: 'both',
          due: order.expectedDelivery,
          visibility: 'shared'
        });
      }
      if (typeof toast === 'function') toast(t('ops_advance_toast', { stage: t('ops_stage_' + TB.PO_STAGES[order.stage]) }));
    });
  };
  window.opsTaskFromOrder = function (id) {
    withOps((c, partnerId) => {
      const o = TB.findPurchaseOrder(c, partnerId, id);
      const actor = TB.actingMember(c, partnerId);
      if (!o) return false;
      const task = TB.addBoardTask(c, partnerId, {
        title: t('ops_task_from_order', { ref: o.ref }),
        description: o.notes || productLabel(o.productId),
        category: 'logistics',
        status: 'todo',
        priority: 'high',
        assigneeIds: o.ownerId ? [o.ownerId] : [],
        deadline: o.expectedDelivery || '',
        createdBy: actor ? actor.id : '',
        visibility: 'shared'
      });
      if (task) {
        o.taskIds = [...(o.taskIds || []), task.id].slice(0, 12);
        TB.appendRunActivity(c, partnerId, { memberId: actor ? actor.id : '', action: 'task_created', targetName: task.title, visibility: 'shared' });
      }
      if (typeof toast === 'function') toast(t('ops_task_toast'));
    });
  };
  window.opsOpenIssue = function () {
    issueOpen = true;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseIssue = function () {
    issueOpen = false;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsSubmitIssue = function () {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const issue = TB.addOrderIssue(c, partnerId, {
        type: (document.getElementById('opsIsType') || {}).value || 'product_damage',
        orderId: (document.getElementById('opsIsOrder') || {}).value || orderDetailId,
        quantity: Number((document.getElementById('opsIsQty') || {}).value || 0),
        priority: (document.getElementById('opsIsPrio') || {}).value || 'high',
        ownerId: (document.getElementById('opsIsOwner') || {}).value || '',
        description: (document.getElementById('opsIsDesc') || {}).value || ''
      });
      if (!issue) return false;
      const task = TB.addBoardTask(c, partnerId, {
        title: t('ops_task_from_issue', { type: t('ops_issue_type_' + issue.type) }),
        description: issue.description,
        category: 'compliance',
        status: 'todo',
        priority: issue.priority,
        assigneeIds: issue.ownerId ? [issue.ownerId] : [],
        createdBy: actor ? actor.id : '',
        visibility: 'shared'
      });
      if (task) issue.taskId = task.id;
      TB.addChannelMessage(c, partnerId, {
        channelId: 'logistics',
        memberId: actor ? actor.id : '',
        text: t('ops_channel_issue', { desc: issue.description.slice(0, 120) }),
        lang: 'en',
        at: new Date().toISOString()
      });
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'order_issue',
        targetName: issue.type,
        visibility: 'shared'
      });
      issueOpen = false;
      if (typeof toast === 'function') toast(t('ops_issue_toast'));
    });
  };

  window.opsOpenAgreement = function (id) {
    agrDetailId = id;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsCloseAgreement = function () {
    agrDetailId = '';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };
  window.opsApproveAgreement = function (id) {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const agr = TB.approveOpsAgreement(c, partnerId, id, actor);
      if (!agr) {
        if (typeof toast === 'function') toast(t('ops_agr_approve_fail'));
        return false;
      }
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'agreement_approved',
        targetName: agr.title,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ops_agr_approve_toast'));
    });
  };
  window.opsSignAgreement = function (id) {
    withOps((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const agr = TB.signOpsAgreement(c, partnerId, id);
      if (!agr) {
        if (typeof toast === 'function') toast(t('ops_agr_sign_fail'));
        return false;
      }
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'agreement_signed',
        targetName: agr.title,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ops_agr_sign_toast'));
    });
  };
  window.opsTaskFromAgreement = function (id) {
    withOps((c, partnerId) => {
      const a = TB.findOpsAgreement(c, partnerId, id);
      const actor = TB.actingMember(c, partnerId);
      if (!a) return false;
      const task = TB.addBoardTask(c, partnerId, {
        title: TB.demoExpertContractReport().recommendation.slice(0, 120),
        description: a.title + ' · ' + a.version,
        category: 'commercial',
        status: 'todo',
        priority: 'high',
        assigneeIds: ['tm-markus'],
        createdBy: actor ? actor.id : '',
        visibility: 'shared'
      });
      if (task) TB.appendRunActivity(c, partnerId, { memberId: actor ? actor.id : '', action: 'task_created', targetName: task.title, visibility: 'shared' });
      if (typeof toast === 'function') toast(t('ops_task_toast'));
    });
  };
  window.opsBookContractExpert = function () {
    if (typeof go === 'function') go('experts');
  };

  window.TBOps = {
    documentsHtml: documentsPanel,
    ordersHtml(c, partnerId, partner, legacyShipmentsHtml) {
      return ordersPanel(c, partnerId, partner, legacyShipmentsHtml);
    },
    agreementsHtml: agreementsPanel,
    ensure(c, partnerId, atDay) {
      return TB.ensureDemoOps(c, partnerId, atDay);
    }
  };
})();
