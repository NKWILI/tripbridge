/* TripBridge — Run the partnership (journey step 9) and the demo plan badge.
 * Opens once Follow-up records a signed agreement or an active partnership.
 * Milestones, a health check and one checklist per shipment. Payments are demo only.
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  let runPartnerId = null;
  let openShipmentId = null;

  const PLAN_KEYS = { free: 'plan_free', pass: 'plan_pass', annual: 'plan_annual', intel: 'plan_intel' };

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

  function resolveCompany(id) {
    return (window.companies || []).find(x => Number(x.id) === Number(id)) || null;
  }

  function partnerName(co) {
    return co ? String(co.name || '').replace(' (FICTIONAL)', '') : '';
  }

  function fmtDay(iso) {
    if (!iso) return '';
    const loc = state.lang === 'de' ? 'de-DE' : state.lang === 'id' ? 'id-ID' : 'en-GB';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /* ——— Demo plan ——— */

  function currentPlan() {
    state.demoPlan = TB.normalizeDemoPlan(state.demoPlan);
    return state.demoPlan;
  }

  function renderPlanBadge() {
    const btn = byId('planBadge');
    if (!btn) return;
    const label = `${t(PLAN_KEYS[currentPlan()])} · ${t('plan_demo')}`;
    btn.textContent = label;
    btn.title = t('plan_switch_title');
    btn.setAttribute('aria-label', `${t('plan_switch_title')}: ${label}`);
  }

  window.openPlanSwitcher = function () {
    const back = byId('planback');
    if (!back) return;
    const plan = currentPlan();
    byId('planTitle').textContent = t('plan_switch_title');
    byId('planLead').textContent = t('plan_switch_lead');
    byId('planList').innerHTML = TB.DEMO_PLANS.map(p => `
      <button type="button" class="prun-plan${p === plan ? ' is-on' : ''}" aria-pressed="${p === plan}" onclick="setDemoPlan('${p}')">
        <strong>${safe(t(PLAN_KEYS[p]))}</strong>
        <span>${safe(t(PLAN_KEYS[p] + '_desc'))}</span>
      </button>`).join('');
    byId('planClose').textContent = t('plan_close');
    back.classList.add('show');
    const on = back.querySelector('.prun-plan.is-on');
    if (on) on.focus();
  };

  window.closePlanSwitcher = function () {
    const back = byId('planback');
    if (back) back.classList.remove('show');
    const btn = byId('planBadge');
    if (btn) btn.focus();
  };

  window.setDemoPlan = function (plan) {
    state.demoPlan = TB.normalizeDemoPlan(plan);
    persist();
    renderPlanBadge();
    window.closePlanSwitcher();
    toast(t('toast_plan_set', { plan: t(PLAN_KEYS[state.demoPlan]) }));
    if (currentPage === 'partnership') window.renderPartnership();
  };

  /** Soft paywall: never blocks, explains which plan includes the feature. */
  function planBannerHtml() {
    if (TB.planIncludesRun(currentPlan())) return '';
    return `<div class="prun-plan-banner" role="note">
      <p><strong>${safe(t('plan_banner_title'))}</strong> ${safe(t('plan_banner_body'))}</p>
      <button type="button" class="btn small" onclick="setDemoPlan('annual')">${safe(t('plan_try_annual'))}</button>
    </div>`;
  }

  /* ——— Page ——— */

  function segHtml(options, value, onclickFor, ariaLabel) {
    return `<div class="tp-seg prun-seg" role="group" aria-label="${safe(ariaLabel)}">${options.map(o =>
      `<button type="button" class="tp-seg-btn${o.value === value ? ' on' : ''}" aria-pressed="${o.value === value}" onclick="${onclickFor(o.value)}">${safe(o.label)}</button>`
    ).join('')}</div>`;
  }

  function emptyHtml(c) {
    return `<div class="empty pr-empty">
      <strong class="prun-empty-title">${safe(t('prun_locked_title'))}</strong>
      ${safe(t('prun_locked_body'))}<br>
      <button class="btn" style="margin-top:14px" onclick="go('followup')">${safe(t('prun_go_followup'))}</button>
    </div>`;
  }

  function headHtml(c, ids, partner) {
    const switcher = ids.length > 1
      ? `<label class="prun-switch"><span>${safe(t('prun_partner'))}</span>
          <select class="field" onchange="setRunPartner(this.value)">${ids.map(id => {
            const co = resolveCompany(id);
            return `<option value="${id}"${Number(id) === Number(runPartnerId) ? ' selected' : ''}>${safe(partnerName(co) || String(id))}</option>`;
          }).join('')}</select></label>`
      : '';
    return `<div class="case-strip"><div>
        <strong>${safe(c.companyName || t('mi_your_company'))} → ${safe(partnerName(partner))}</strong>
        <div class="muted">${safe(partner ? partner.country : '')} · ${safe(t('fu_status'))}: ${safe(t('fu_pipe_' + ((c.partnerFollowUp[runPartnerId] || {}).partnershipStatus || 'agreement_signed')))}</div>
      </div>${switcher}</div>`;
  }

  function reasonText(r) {
    const vars = { ...r.vars };
    if (vars.milestone) vars.milestone = t('prun_ms_' + vars.milestone);
    if (vars.date) vars.date = fmtDay(vars.date);
    return t(r.key, vars);
  }

  function healthHtml(c, partnerId) {
    const h = TB.partnershipHealth(c, partnerId, state.meetings || [], todayIso());
    const ok = h.status === 'on_track';
    const icon = typeof tbIcon === 'function' ? tbIcon(ok ? 'check' : 'lightbulb', 18) : '';
    return `<section class="card prun-health ${ok ? 'is-ok' : 'is-attention'}" aria-labelledby="prunHealthTitle">
      <div class="prun-health-head">
        <h2 id="prunHealthTitle">${safe(t('prun_health_title'))}</h2>
        <span class="prun-health-status">${icon}${safe(t(ok ? 'prun_health_ok' : 'prun_health_attention'))}</span>
      </div>
      ${ok ? `<p class="muted">${safe(t('prun_health_ok_body'))}</p>`
        : `<ul class="prun-reasons">${h.reasons.map(r => `<li>${safe(reasonText(r))}</li>`).join('')}</ul>`}
      <div class="prun-contact">
        <span class="muted">${safe(h.lastContact ? t('prun_last_contact', { date: fmtDay(h.lastContact) }) : t('prun_no_contact_yet'))}</span>
        <button type="button" class="btn small outline" onclick="logRunContactToday()">${safe(t('prun_log_contact'))}</button>
      </div>
    </section>`;
  }

  function milestonesHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const statusOpts = TB.RUN_MILESTONE_STATUSES.map(v => ({ value: v, label: t('prun_ms_status_' + v) }));
    const g = guided();
    return `<section class="card prun-ms" aria-labelledby="prunMsTitle">
      <h2 id="prunMsTitle">${safe(t('prun_ms_title'))}</h2>
      <p class="muted">${safe(t(g ? 'prun_ms_lead_guided' : 'prun_ms_lead'))}</p>
      <ol class="prun-ms-list">${TB.RUN_MILESTONES.map((id, i) => {
        const m = run.milestones[id];
        const name = t('prun_ms_' + id);
        return `<li class="prun-ms-item is-${m.status}">
          <div class="prun-ms-main">
            <span class="prun-ms-num" aria-hidden="true">${m.status === 'done' && typeof tbIcon === 'function' ? tbIcon('check', 14) : i + 1}</span>
            <div>
              <strong>${safe(name)}</strong>
              ${g ? `<p class="prun-ms-help">${safe(t('prun_ms_help_' + id))}</p>` : ''}
            </div>
          </div>
          <div class="prun-ms-controls">
            ${segHtml(statusOpts, m.status, v => `setRunMilestoneField('${id}','status','${v}')`, name)}
            <label class="prun-inline"><span>${safe(t('prun_ms_date'))}</span>
              <input type="date" class="field" value="${safe(m.date)}" onchange="setRunMilestoneField('${id}','date',this.value)"></label>
            <label class="prun-inline prun-note"><span>${safe(t('prun_ms_note'))}</span>
              <input type="text" class="field" maxlength="500" value="${safe(m.note)}" onchange="setRunMilestoneField('${id}','note',this.value)"></label>
          </div>
        </li>`;
      }).join('')}</ol>
    </section>`;
  }

  function sourceLink(src) {
    if (!src || !src.url) return '';
    return `<a href="${safe(src.url)}" target="_blank" rel="noopener noreferrer">${safe(src.name)} ↗</a>`;
  }

  function itemHtml(c, sh, def) {
    const g = guided();
    if (def.kind === 'info') {
      return `<li class="prun-item is-info">
      <div class="prun-item-text">
        <strong>${safe(t(def.labelKey))}</strong>
        <p class="prun-item-note">${safe(t(def.noteKey))}</p>
        <span class="prun-item-src">${safe(t('prun_source'))}: ${sourceLink(def.source)}</span>
      </div>
      <span class="prun-info-tag">${safe(t('prun_info_only'))}</span>
    </li>`;
    }
    const value = sh.items[def.key] || (def.kind === 'question' ? 'unsure' : 'open');
    const opts = def.kind === 'question'
      ? TB.SHIPMENT_QUESTION_ANSWERS.map(v => ({ value: v, label: t('prun_ans_' + v) }))
      : TB.SHIPMENT_ITEM_STATUSES.map(v => ({ value: v, label: t('prun_item_status_' + v) }));
    const label = t(def.labelKey);
    const note = def.noteKey ? t(def.noteKey) : '';
    const noteHtml = !note ? ''
      : g ? `<p class="prun-item-note">${safe(note)}</p>`
        : `<details class="prun-item-more"><summary>${safe(t('prun_why'))}</summary><p class="prun-item-note">${safe(note)}</p></details>`;
    const isDone = def.kind === 'question' ? value !== 'unsure' : value !== 'open';
    return `<li class="prun-item${isDone ? ' is-done' : ''}">
      <div class="prun-item-text">
        <strong>${safe(label)}</strong>
        ${noteHtml}
        <span class="prun-item-src">${safe(t('prun_source'))}: ${sourceLink(def.source)}</span>
      </div>
      ${segHtml(opts, value, v => `setShipmentItemValue('${sh.id}','${def.key}','${v}')`, label)}
    </li>`;
  }

  function shipmentHtml(c, partnerId, sh) {
    const defs = TB.shipmentChecklist(c, sh);
    const open = TB.shipmentOpenItems(c, sh).length;
    const isOpen = openShipmentId === sh.id;
    const summary = open ? t('prun_sh_open', { count: open }) : t('prun_sh_ready');
    return `<li class="prun-sh${open ? '' : ' is-ready'}">
      <button type="button" class="prun-sh-head" aria-expanded="${isOpen}" onclick="toggleShipment('${sh.id}')">
        <strong>${safe(sh.ref)}</strong>
        <span class="muted">${safe(sh.shipDate ? t('prun_sh_ships', { date: fmtDay(sh.shipDate) }) : t('prun_sh_no_date'))}</span>
        <span class="prun-sh-count">${safe(summary)}</span>
      </button>
      ${isOpen ? `<div class="prun-sh-body">
        <div class="prun-sh-fields">
          <label class="prun-inline"><span>${safe(t('prun_sh_ref'))}</span>
            <input type="text" class="field" maxlength="60" value="${safe(sh.ref)}" onchange="updateShipmentField('${sh.id}','ref',this.value)"></label>
          <label class="prun-inline"><span>${safe(t('prun_sh_ship_date'))}</span>
            <input type="date" class="field" value="${safe(sh.shipDate)}" onchange="updateShipmentField('${sh.id}','shipDate',this.value)"></label>
          <label class="prun-inline"><span>${safe(t('prun_sh_clearance_date'))}</span>
            <input type="date" class="field" value="${safe(sh.clearanceDate)}" onchange="updateShipmentField('${sh.id}','clearanceDate',this.value)"></label>
        </div>
        ${TB.importDestinationForCase(c) === 'Germany' ? `<p class="muted prun-sh-hint">${safe(t('prun_sh_clearance_hint'))}</p>` : ''}
        ${defs.length ? `<ul class="prun-items">${defs.map(d => itemHtml(c, sh, d)).join('')}</ul>`
          : `<p class="muted">${safe(t('prun_sh_no_direction'))}</p>`}
        <p class="prun-disclaimer">${safe(t('prun_sh_disclaimer'))}</p>
        <button type="button" class="btn small outline prun-remove" onclick="removeShipment('${sh.id}')">${safe(t('prun_sh_remove'))}</button>
      </div>` : ''}
    </li>`;
  }

  function shipmentsHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const dest = TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const leadKey = dest === 'Indonesia' ? 'prun_sh_lead_to_id' : dest === 'Germany' ? 'prun_sh_lead_to_de' : 'prun_sh_lead';
    return `<section class="card prun-shipments" aria-labelledby="prunShTitle">
      <div class="prun-sec-head">
        <h2 id="prunShTitle">${safe(t('prun_sh_title'))}</h2>
        <button type="button" class="btn small" onclick="addShipment()">${safe(t('prun_sh_add'))}</button>
      </div>
      <p class="muted">${safe(t(leadKey))}</p>
      ${run.shipments.length
        ? `<ul class="prun-sh-list">${run.shipments.map(sh => shipmentHtml(c, partnerId, sh)).join('')}</ul>`
        : `<p class="prun-sh-empty">${safe(t('prun_sh_empty'))}</p>`}
    </section>`;
  }

  function glossaryHtml(c) {
    if (!guided()) return '';
    const dest = TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const terms = dest === 'Indonesia' ? ['btki', 'nib', 'lartas', 'sni', 'cepa']
      : dest === 'Germany' ? ['cn', 'eori', 'gsp', 'rex', 'mfn', 'cepa'] : [];
    if (!terms.length) return '';
    return `<section class="card prun-glossary" aria-labelledby="prunGlossTitle">
      <h2 id="prunGlossTitle">${safe(t('prun_gloss_title'))}</h2>
      <dl>${terms.map(k => `<dt>${safe(t('prun_gloss_' + k + '_t'))}</dt><dd>${safe(t('prun_gloss_' + k + '_d'))}</dd>`).join('')}</dl>
    </section>`;
  }

  window.renderPartnership = function () {
    const node = byId('partnershipWorkspace');
    if (!node) return;
    const c = ac();
    if (byId('prunPageTitle')) byId('prunPageTitle').textContent = t('title_partnership');
    if (byId('prunPageLead')) byId('prunPageLead').textContent = t('prun_lead');
    const strip = byId('prunCaseStrip');
    const ids = c ? TB.runPartnerIds(c) : [];
    if (!ids.length) {
      if (strip) strip.innerHTML = '';
      node.innerHTML = emptyHtml(c);
      return;
    }
    if (runPartnerId == null || !ids.includes(Number(runPartnerId))) runPartnerId = ids[0];
    const partner = resolveCompany(runPartnerId);
    if (strip) strip.innerHTML = headHtml(c, ids, partner);
    node.innerHTML = planBannerHtml()
      + healthHtml(c, runPartnerId)
      + milestonesHtml(c, runPartnerId)
      + shipmentsHtml(c, runPartnerId)
      + glossaryHtml(c);
  };

  /* ——— Actions ——— */

  /** Runs fn(c) on the active case and partner; fn returns false to skip saving. */
  function withRun(fn) {
    const c = ac();
    if (!c || runPartnerId == null) return;
    if (fn(c) === false) return;
    save(c);
    window.renderPartnership();
  }

  window.setRunPartner = function (id) {
    runPartnerId = Number(id);
    openShipmentId = null;
    window.renderPartnership();
  };

  window.setRunMilestoneField = function (milestoneId, field, value) {
    withRun(c => {
      if (!TB.setRunMilestone(c, runPartnerId, milestoneId, field, value)) return false;
      if (field === 'status') toast(t('toast_prun_ms', { milestone: t('prun_ms_' + milestoneId), status: t('prun_ms_status_' + value) }));
    });
    if (typeof renderJourneyGuide === 'function') renderJourneyGuide();
  };

  window.logRunContactToday = function () {
    withRun(c => {
      TB.logRunContact(c, runPartnerId, todayIso());
      toast(t('toast_prun_contact'));
    });
  };

  window.addShipment = function () {
    withRun(c => {
      const sh = TB.addRunShipment(c, runPartnerId, {});
      openShipmentId = sh.id;
      toast(t('toast_prun_sh_added', { ref: sh.ref }));
    });
  };

  window.toggleShipment = function (id) {
    openShipmentId = openShipmentId === id ? null : id;
    window.renderPartnership();
  };

  window.updateShipmentField = function (id, field, value) {
    withRun(c => !!TB.updateRunShipment(c, runPartnerId, id, field, value));
  };

  window.setShipmentItemValue = function (id, key, value) {
    withRun(c => !!TB.setShipmentItem(c, runPartnerId, id, key, value));
  };

  window.removeShipment = function (id) {
    if (!confirm(t('prun_sh_remove_confirm'))) return;
    withRun(c => {
      TB.removeRunShipment(c, runPartnerId, id);
      if (openShipmentId === id) openShipmentId = null;
    });
  };

  /* ——— Wiring: render with the rest of the app ——— */

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    renderPlanBadge();
    if (currentPage === 'partnership') window.renderPartnership();
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && byId('planback') && byId('planback').classList.contains('show')) window.closePlanSwitcher();
  });

  renderPlanBadge();
})();
