/* PartPakt — Shared Workspace (journey step 9) and the demo plan badge.
 * Opens once Follow-up records a signed agreement or an active partnership.
 * Team, overview, shipments, documents and meeting notes. Payments are demo only.
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  let runPartnerId = null;
  let openShipmentId = null;
  /** Partner preview (demo): shows the shared part of the run in the partner's language and view. Never stored. */
  let partnerPreview = false;
  /** While the preview is built: the partner's view (true = guided), else null. */
  let previewGuided = null;
  /** Company owner's language and presentation, restored when leaving the workspace. */
  let ownerLang = null;
  let ownerPresentation = null;
  let inviteModalOpen = false;
  let lastAppliedActorId = null;

  const PLAN_KEYS = { free: 'plan_free', pass: 'plan_pass', annual: 'plan_annual', pro: 'plan_pro', intel: 'plan_intel' };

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
    if (previewGuided !== null) return previewGuided;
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
    const plan = currentPlan();
    const chamber = plan === 'annual' && state.subscription && state.subscription.provider === 'chamber';
    const label = `${t(PLAN_KEYS[plan])} · ${t(chamber ? 'plan_chamber_member' : 'plan_demo')}`;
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
    const target = currentPlan() === 'pass' ? 'annual' : 'pass';
    return `<div class="prun-plan-banner" role="note">
      <p><strong>${safe(t('plan_banner_title'))}</strong> ${safe(t(currentPlan() === 'pass' ? 'plan_banner_body_pass' : 'plan_banner_body'))}</p>
      <button type="button" class="btn small" onclick="typeof openUpgradeModal==='function'?openUpgradeModal('workspace','${target}'):(typeof openPlans==='function'?openPlans('${target}'):setDemoPlan('${target}'))">${safe(t(target === 'annual' ? 'plan_try_annual' : 'plan_try_pass'))}</button>
    </div>`;
  }

  /* ——— Page ——— */

  function segHtml(options, value, onclickFor, ariaLabel) {
    return `<div class="tp-seg prun-seg" role="group" aria-label="${safe(ariaLabel)}">${options.map(o =>
      `<button type="button" class="tp-seg-btn${o.value === value ? ' on' : ''}" aria-pressed="${o.value === value}" onclick="${onclickFor(o.value)}">${safe(o.label)}</button>`
    ).join('')}</div>`;
  }

  const DEMO_LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);

  function emptyHtml(c) {
    return `<div class="empty pr-empty">
      <strong class="prun-empty-title">${safe(t('prun_locked_title'))}</strong>
      ${safe(t('prun_locked_body'))}<br>
      <button class="btn" style="margin-top:14px" onclick="go('followup')">${safe(t('prun_go_followup'))}</button>
      ${DEMO_LOCAL ? `<p class="prun-demo-note">${safe(t('prun_demo_note'))}</p>
        <button type="button" class="btn small outline" onclick="loadDemoPartnership()">${safe(t('prun_demo_load'))}</button>` : ''}
    </div>`;
  }

  /** Local demo only: a fictional partner in the target country with filled-in partnership data. */
  window.loadDemoPartnership = function () {
    if (!DEMO_LOCAL) return;
    const c = ac();
    if (!c) return;
    const target = c.targetCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
    const partner = (window.companies || []).find(co => /FICTIONAL/.test(co.name) && co.country === target && Number(co.id) !== Number(c.selectedPartners[0] || -1))
      || (window.companies || []).find(co => /FICTIONAL/.test(co.name) && co.country === target);
    if (!partner) return;
    TB.seedDemoPartnership(c, partner.id, todayIso());
    runPartnerId = Number(partner.id);
    runTab = 'overview';
    save(c);
    toast(t('toast_prun_demo', { partner: partnerName(partner) }));
    window.renderPartnership();
    if (typeof renderJourneyGuide === 'function') renderJourneyGuide();
  };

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
    if (vars.doc) vars.doc = t('prun_doc_' + vars.doc);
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
      <p class="muted">${safe(t(leadKey))}</p> ${typeof window.tbLessonChip === 'function' ? `<div class="lx-chip-row">${window.tbLessonChip('p1')}</div>` : ''}
      ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('first_shipment', 'ex_lead_shipment') : ''}
      ${run.shipments.length
        ? `<ul class="prun-sh-list">${run.shipments.map(sh => shipmentHtml(c, partnerId, sh)).join('')}</ul>`
        : `<p class="prun-sh-empty">${safe(t('prun_sh_empty'))}</p>`}
    </section>`;
  }

  function glossaryHtml(c) {
    if (!guided()) return '';
    const dest = TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const terms = dest === 'Indonesia' ? ['btki', 'nib', 'lartas', 'sni', 'cepa', 'iatf']
      : dest === 'Germany' ? ['cn', 'eori', 'gsp', 'rex', 'mfn', 'cepa', 'iatf'] : [];
    if (!terms.length) return '';
    return `<section class="card prun-glossary" aria-labelledby="prunGlossTitle">
      <h2 id="prunGlossTitle">${safe(t('prun_gloss_title'))}</h2>
      <dl>${terms.map(k => `<dt>${safe(t('prun_gloss_' + k + '_t'))}</dt><dd>${safe(t('prun_gloss_' + k + '_d'))}</dd>`).join('')}</dl>
    </section>`;
  }

  /* ——— Shared Workspace navigation ——— */

  const WORKSPACE_NAV = [
    'overview', 'tasks', 'team', 'shipments', 'documents', 'meetings', 'agreements',
    'culture', 'comms', 'knowledge', 'reports', 'log', 'quality'
  ];
  const LATER_NAV = ['knowledge', 'reports'];
  let runTab = 'overview';
  let reminderPreviewOpen = false;

  function monogram(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function currentActor(c, partnerId) {
    return TB.actingMember(c, partnerId);
  }

  /** Landing example companies and seeded demo runs get the six fictional colleagues. */
  function isExampleDemoCase(c) {
    if (!c) return false;
    if (typeof TB.isBerlinBrakeTechDemoCase === 'function' && TB.isBerlinBrakeTechDemoCase(c)) return true;
    const name = String(c.companyName || '').trim();
    return /^PT Bandung Precision Components$/i.test(name) && /^Indonesia$/i.test(String(c.originCountry || ''));
  }

  function dayOffsetFn() {
    const day = todayIso();
    return n => {
      const d = new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000);
      return d.toISOString().slice(0, 10);
    };
  }

  function prepareWorkspaceTeam(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const hasDemoPeople = run.members.some(m => m.id === 'tm-markus');
    const seededRun = (run.shipments || []).some(s => s.ref === 'SH-001');
    if (!hasDemoPeople && (isExampleDemoCase(c) || seededRun)) {
      TB.seedDemoTeam(c, partnerId, dayOffsetFn());
      save(c);
      return;
    }
    TB.ensureWorkspaceTeam(c, partnerId, {
      companyName: c.companyName || t('mi_your_company'),
      partnerName: partnerName(partner),
      originCountry: c.originCountry,
      partnerCountry: partner ? partner.country : c.targetCountry
    });
    if (hasDemoPeople && !(run.boardTasks || []).some(task => /^bt-demo/.test(task.id))) {
      TB.seedDemoBoardTasks(c, partnerId, dayOffsetFn());
      save(c);
    }
    if (hasDemoPeople && TB.ensureDemoCulturalProfiles(c, partnerId)) save(c);
    if (hasDemoPeople && TB.ensureDemoChannels && TB.ensureDemoChannels(c, partnerId, dayOffsetFn())) save(c);
    if (hasDemoPeople && TB.ensureDemoOps && TB.ensureDemoOps(c, partnerId, dayOffsetFn())) save(c);
  }

  function workspaceNavHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const boardStats = TB.boardTaskStats(c, partnerId, todayIso());
    const counts = {
      tasks: boardStats.overdue || boardStats.inProgress + boardStats.review,
      shipments: run.shipments.reduce((n, sh) => n + TB.shipmentOpenItems(c, sh).length, 0),
      documents: TB.runDocumentCatalog(c, todayIso()).filter(d => TB.runDocumentNeedsAttention(run.documents[d.id] || {}, todayIso())).length,
      quality: run.quality.filter(q => q.status === 'open').length,
      meetings: TB.meetingNotesOverdue(run, todayIso()).length + TB.boardDeadlines(c, partnerId, currentActor(c, partnerId), todayIso()).filter(d => d.overdue).length
    };
    return `<nav class="sw-nav" aria-label="${safe(t('title_partnership'))}">${WORKSPACE_NAV.map(id => {
      const later = LATER_NAV.includes(id);
      const n = counts[id] || 0;
      return `<button type="button" class="sw-nav-btn${id === runTab ? ' is-on' : ''}${later ? ' is-later' : ''}" aria-current="${id === runTab ? 'page' : 'false'}" onclick="setRunTab('${id}')">
        <span>${safe(t('sw_nav_' + id))}</span>${n ? `<span class="prun-tab-count">${n}</span>` : ''}${later ? `<span class="sw-later-tag">${safe(t('sw_later'))}</span>` : ''}
      </button>`;
    }).join('')}</nav>`;
  }

  function actorBarHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = currentActor(c, partnerId);
    if (!actor) return '';
    const companyLabel = actor.companySide === 'partner'
      ? partnerName(partner)
      : (c.companyName || t('mi_your_company'));
    return `<div class="sw-actor" role="group" aria-label="${safe(t('sw_acting_as'))}">
      <div class="sw-actor-now">
        <span class="sw-mono" aria-hidden="true">${safe(monogram(actor.name))}</span>
        <div>
          <span class="sw-actor-label">${safe(t('sw_acting_as'))}</span>
          <strong>${safe(actor.name)}</strong>
          <span class="muted">${safe(companyLabel)} · ${safe(t('sw_role_' + actor.role))}</span>
        </div>
      </div>
      <label class="sw-actor-switch">
        <span class="sr-only">${safe(t('sw_switch_user'))}</span>
        <select class="field" onchange="setWorkspaceActor(this.value)">${run.members.map(m =>
          `<option value="${safe(m.id)}"${m.id === actor.id ? ' selected' : ''}>${safe(m.name)} — ${safe(m.companySide === 'partner' ? partnerName(partner) : (c.companyName || t('mi_your_company')))}</option>`
        ).join('')}</select>
      </label>
      <p class="sw-demo-note">${safe(t('sw_switch_demo'))}</p>
    </div>`;
  }

  function activityText(entry) {
    const name = entry.targetName || '';
    if (entry.action === 'invited') return t('sw_act_invited', { name });
    if (entry.action === 'joined') return t('sw_act_joined');
    if (entry.action === 'role_changed') return t('sw_act_role', { role: t('sw_role_' + (TB.RUN_MEMBER_ROLES.includes(name) ? name : 'member')) });
    if (entry.action === 'note_private') return t('sw_act_private');
    if (entry.action === 'milestone_confirmed') return t('sw_act_milestone', { milestone: t('prun_ms_' + (entry.targetName || 'trial_order')) });
    if (entry.action === 'task_created') return t('sw_act_task_created', { name });
    if (entry.action === 'task_assigned') return t('sw_act_task_assigned', { name });
    if (entry.action === 'task_moved') return t('sw_act_task_moved', { name });
    if (entry.action === 'task_approved') return t('sw_act_task_approved', { name });
    if (entry.action === 'subtask_done') return t('sw_act_subtask_done', { name });
    if (entry.action === 'profile_updated') return t('sw_act_profile_updated', { name });
    if (entry.action === 'conflict_logged') return t('sw_act_conflict_logged', { name });
    if (entry.action === 'channel_message') return t('sw_act_channel_message', { name });
    if (entry.action === 'message_task') return t('sw_act_message_task', { name });
    if (entry.action === 'library_uploaded') return t('sw_act_library_uploaded', { name });
    if (entry.action === 'library_reviewed') return t('sw_act_library_reviewed', { name });
    if (entry.action === 'order_created') return t('sw_act_order_created', { name });
    if (entry.action === 'order_advanced') return t('sw_act_order_advanced', { name });
    if (entry.action === 'order_issue') return t('sw_act_order_issue', { name });
    if (entry.action === 'agreement_approved') return t('sw_act_agreement_approved', { name });
    if (entry.action === 'agreement_signed') return t('sw_act_agreement_signed', { name });
    return entry.action;
  }

  function laterPanelHtml(id) {
    return `<section class="card sw-later" aria-labelledby="swLaterTitle">
      <h2 id="swLaterTitle">${safe(t('sw_nav_' + id))}</h2>
      <p class="muted">${safe(t('sw_later_body'))}</p>
      <p class="sw-demo-note">${safe(t('sw_later_demo'))}</p>
    </section>`;
  }

  function overviewHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = currentActor(c, partnerId);
    const status = (c.partnerFollowUp[partnerId] || {}).partnershipStatus || 'agreement_signed';
    const doneMs = TB.RUN_MILESTONES.filter(id => run.milestones[id].status === 'done').length;
    const alerts = TB.runAlerts(c, partnerId, state.meetings || [], todayIso()).slice(0, 4);
    const activity = TB.activityForMember(run, actor).slice(0, 6);
    const products = (c.caseProducts || []).map(p => p.label || p.id).filter(Boolean).join(', ') || (c.products || []).join(', ');
    const canInvite = TB.memberCanInvite(actor);
    return `<div class="sw-overview">
      <section class="card sw-identity">
        <p class="sw-kicker">${safe(t('sw_identity_kicker'))}</p>
        <h2>${safe(c.companyName || t('mi_your_company'))} ↔ ${safe(partnerName(partner))}</h2>
        <p class="muted">${safe(c.originCountry || '')} → ${safe(partner ? partner.country : c.targetCountry || '')}${products ? ' · ' + safe(products) : ''}</p>
        <span class="sw-status-badge">${safe(t('fu_pipe_' + status))}</span>
      </section>
      <div class="sw-overview-grid">
        ${healthHtml(c, partnerId)}
        <section class="card sw-progress" aria-labelledby="swProgTitle">
          <h2 id="swProgTitle">${safe(t('prun_ms_title'))}</h2>
          <p class="sw-progress-val"><strong>${doneMs}</strong> / ${TB.RUN_MILESTONES.length}</p>
          <p class="muted">${safe(t('sw_progress_lead'))}</p>
          <ol class="sw-ms-mini">${TB.RUN_MILESTONES.map(id => {
            const m = run.milestones[id];
            return `<li class="is-${m.status}"><span>${safe(t('prun_ms_' + id))}</span><span class="prun-pv-meta">${safe(t('prun_ms_status_' + m.status))}</span></li>`;
          }).join('')}</ol>
        </section>
        <section class="card sw-team-strip" aria-labelledby="swTeamStripTitle">
          <div class="prun-sec-head">
            <h2 id="swTeamStripTitle">${safe(t('sw_nav_team'))}</h2>
            ${canInvite ? `<button type="button" class="btn small" onclick="openInviteColleague()">${safe(t('sw_invite'))}</button>` : ''}
          </div>
          <ul class="sw-avatar-row">${run.members.map(m =>
            `<li class="${m.id === (actor && actor.id) ? 'is-acting' : ''}" title="${safe(m.name)}">
              <span class="sw-mono">${safe(monogram(m.name))}</span>
              <span class="sw-avatar-name">${safe(m.name.split(' ')[0])}</span>
            </li>`).join('')}</ul>
          <button type="button" class="btn small outline" onclick="setRunTab('team')">${safe(t('sw_view_team'))}</button>
        </section>
        <section class="card sw-upcoming" aria-labelledby="swUpTitle">
          <h2 id="swUpTitle">${safe(t('sw_upcoming'))}</h2>
          ${alerts.length
            ? `<ul class="prun-alert-list">${alerts.map(a => `<li class="prun-alert is-${a.kind}"><span>${safe(alertText(a))}</span></li>`).join('')}</ul>`
            : `<p class="muted">${safe(t('prun_alerts_none'))}</p>`}
        </section>
        ${typeof window.TBBoard !== 'undefined' && window.TBBoard.statsCardHtml
          ? window.TBBoard.statsCardHtml(c, partnerId)
          : ''}
        ${(() => {
          if (!TB.ensureDemoOps || !TB.orderStats) return '';
          TB.ensureDemoOps(c, partnerId, dayOffsetFn());
          const s = TB.orderStats(c, partnerId);
          return `<section class="card" aria-labelledby="swOpsTitle">
            <h2 id="swOpsTitle">${safe(t('ops_orders_title'))}</h2>
            <ul class="ops-stats">
              <li><strong>${s.active}</strong><span>${safe(t('ops_stat_active'))}</span></li>
              <li><strong>${s.in_transit}</strong><span>${safe(t('ops_stat_in_transit'))}</span></li>
              <li><strong>${s.outstanding_issues}</strong><span>${safe(t('ops_stat_outstanding_issues'))}</span></li>
            </ul>
            <button type="button" class="btn small outline" onclick="setRunTab('shipments')">${safe(t('sw_nav_shipments'))}</button>
            <button type="button" class="btn small outline" onclick="setRunTab('documents')">${safe(t('sw_nav_documents'))}</button>
            <button type="button" class="btn small outline" onclick="setRunTab('agreements')">${safe(t('sw_nav_agreements'))}</button>
          </section>`;
        })()}
      </div>
      <section class="card sw-activity" aria-labelledby="swActTitle">
        <h2 id="swActTitle">${safe(t('sw_activity_title'))}</h2>
        ${activity.length
          ? `<ul class="sw-activity-list">${activity.map(e => {
            const who = run.members.find(m => m.id === e.memberId);
            return `<li><span class="sw-mono small">${safe(monogram(who ? who.name : '?'))}</span>
              <div><strong>${safe(who ? who.name : t('sw_someone'))}</strong> ${safe(activityText(e))}
              <span class="muted">${safe(fmtDay(String(e.at).slice(0, 10)))}</span></div></li>`;
          }).join('')}</ul>`
          : `<p class="muted">${safe(t('sw_activity_empty'))}</p>`}
      </section>
      <div class="sw-quick">
        ${canInvite ? `<button type="button" class="btn" onclick="openInviteColleague()">${safe(t('sw_invite'))}</button>` : ''}
        <button type="button" class="btn outline" onclick="setRunTab('tasks')">${safe(t('sw_nav_tasks'))}</button>
        <button type="button" class="btn outline" onclick="setRunTab('meetings')">${safe(t('sw_nav_meetings'))}</button>
        <button type="button" class="btn outline" onclick="setRunTab('team')">${safe(t('sw_nav_team'))}</button>
      </div>
    </div>`;
  }

  function agreementsHtml(c, partnerId, partner) {
    if (window.TBOps && window.TBOps.agreementsHtml) {
      return window.TBOps.agreementsHtml(c, partnerId, partner) + milestonesHtml(c, partnerId);
    }
    const status = (c.partnerFollowUp[partnerId] || {}).partnershipStatus || 'agreement_signed';
    return `<section class="card" aria-labelledby="swAgrTitle">
      <h2 id="swAgrTitle">${safe(t('sw_nav_agreements'))}</h2>
      <p class="muted">${safe(t('sw_agreements_lead'))}</p>
      <p><span class="sw-status-badge">${safe(t('fu_pipe_' + status))}</span></p>
    </section>${milestonesHtml(c, partnerId)}`;
  }

  function cultureLinkHtml(c, partnerId, partner) {
    if (window.TBCultureTips && window.TBCultureTips.workspacePanelHtml) {
      return window.TBCultureTips.workspacePanelHtml(c, partnerId, partner);
    }
    return `<section class="card" aria-labelledby="swCulTitle">
      <h2 id="swCulTitle">${safe(t('sw_nav_culture'))}</h2>
      <p class="muted">${safe(t('sw_culture_lead'))}</p>
      <button type="button" class="btn" onclick="go('culture')">${safe(t('sw_open_culture'))}</button>
    </section>`;
  }

  function teamLimitInfo() {
    const B = window.TBBilling;
    const plan = currentPlan();
    const limit = B && B.planTeamSeats ? B.planTeamSeats(plan) : 5;
    return { plan, limit: limit || 1 };
  }

  function teamHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = currentActor(c, partnerId);
    const canInvite = TB.memberCanInvite(actor);
    const canRole = actor && actor.role === 'manager';
    const lim = teamLimitInfo();
    const used = (run.members || []).length;
    const over = used >= lim.limit;
    return `<section class="card sw-team" aria-labelledby="swTeamTitle">
      <div class="prun-sec-head">
        <h2 id="swTeamTitle">${safe(t('sw_nav_team'))}</h2>
        ${canInvite ? `<button type="button" class="btn small" onclick="${over ? "openUpgradeModal('team','pro')" : 'openInviteColleague()'}">${safe(t('sw_invite'))}</button>` : ''}
      </div>
      <p class="muted">${safe(t('sw_team_lead'))}</p>
      <p class="ops-quota">${safe(t('bill_team_usage', { used, total: lim.limit, plan: t(PLAN_KEYS[lim.plan] || 'plan_free') }))}</p>
      <p class="sw-demo-note">${safe(t('sw_team_demo'))}</p>
      <ul class="sw-member-list">${run.members.map(m => {
        const co = m.companySide === 'partner' ? partnerName(partner) : (c.companyName || t('mi_your_company'));
        return `<li class="sw-member${m.id === (actor && actor.id) ? ' is-acting' : ''}">
          <span class="sw-mono">${safe(monogram(m.name))}</span>
          <div class="sw-member-body">
            <strong>${safe(m.name)}</strong>
            <span class="muted">${safe(co)} · ${safe(m.department || '—')}</span>
            <div class="sw-badges">
              <span class="sw-role-badge">${safe(t('sw_role_' + m.role))}</span>
              <span class="sw-dept-badge">${safe(m.lang.toUpperCase())} · ${safe(m.presentation === 'id_guided' ? t('pres_id_label') : t('pres_de_label'))}</span>
            </div>
          </div>
          ${canRole ? `<label class="sw-role-edit"><span class="sr-only">${safe(t('sw_change_role'))}</span>
            <select class="field" onchange="changeMemberRole('${m.id}', this.value)">
              ${TB.RUN_MEMBER_ROLES.map(r => `<option value="${r}"${r === m.role ? ' selected' : ''}>${safe(t('sw_role_' + r))}</option>`).join('')}
            </select></label>` : ''}
        </li>`;
      }).join('')}</ul>
      ${seatHtml(c, partnerId, partner)}
    </section>${inviteModalOpen ? inviteModalHtml(c, partner) : ''}`;
  }

  function inviteModalHtml(c, partner) {
    return `<div class="modalback show sw-invite-back" id="swInviteBack" onclick="if(event.target===this)closeInviteColleague()">
      <div class="modal sw-invite-modal" role="dialog" aria-modal="true" aria-labelledby="swInviteTitle">
        <h2 id="swInviteTitle">${safe(t('sw_invite_title'))}</h2>
        <p class="muted">${safe(t('sw_invite_lead'))}</p>
        <p class="sw-demo-note">${safe(t('sw_invite_demo'))}</p>
        <div class="formgroup"><label for="swInvName">${safe(t('sw_inv_name'))}</label>
          <input id="swInvName" class="field" maxlength="80" placeholder="Anna Fischer"></div>
        <div class="formgroup"><label for="swInvSide">${safe(t('sw_inv_company'))}</label>
          <select id="swInvSide" class="field">
            <option value="us">${safe(c.companyName || t('mi_your_company'))}</option>
            <option value="partner">${safe(partnerName(partner))}</option>
          </select></div>
        <div class="formgroup"><label for="swInvDept">${safe(t('sw_inv_dept'))}</label>
          <input id="swInvDept" class="field" maxlength="60" placeholder="Engineering"></div>
        <div class="formgroup"><label for="swInvRole">${safe(t('sw_inv_role'))}</label>
          <select id="swInvRole" class="field">
            <option value="member">${safe(t('sw_role_member'))}</option>
            <option value="manager">${safe(t('sw_role_manager'))}</option>
          </select></div>
        <div class="formgroup"><label for="swInvLang">${safe(t('sw_inv_lang'))}</label>
          <select id="swInvLang" class="field">
            <option value="en">EN</option><option value="de">DE</option><option value="id">ID</option>
          </select></div>
        <div class="formgroup"><label for="swInvPres">${safe(t('sw_inv_pres'))}</label>
          <select id="swInvPres" class="field">
            <option value="de_compact">${safe(t('pres_de_label'))}</option>
            <option value="id_guided">${safe(t('pres_id_label'))}</option>
          </select></div>
        <div class="sw-invite-actions">
          <button type="button" class="btn outline" onclick="closeInviteColleague()">${safe(t('sw_invite_cancel'))}</button>
          <button type="button" class="btn" onclick="submitInviteColleague()">${safe(t('sw_invite_submit'))}</button>
        </div>
      </div>
    </div>`;
  }

  function alertText(a) {
    const vars = { ...a.vars };
    if (vars.milestone) vars.milestone = t('prun_ms_' + vars.milestone);
    if (vars.doc) vars.doc = t('prun_doc_' + vars.doc);
    if (vars.event) vars.event = t('prun_cal_' + vars.event);
    if (vars.date) vars.date = fmtDay(vars.date);
    return t(a.key, vars);
  }

  function alertsHtml(c, partnerId) {
    const alerts = TB.runAlerts(c, partnerId, state.meetings || [], todayIso());
    const intel = alerts.some(a => a.intel) && currentPlan() !== 'intel';
    return `<section class="card prun-alerts" aria-labelledby="prunAlertsTitle">
      <h2 id="prunAlertsTitle">${safe(t('prun_alerts_title'))}</h2>
      ${alerts.length
        ? `<ul class="prun-alert-list">${alerts.map(a => `<li class="prun-alert is-${a.kind}">
            <span class="prun-alert-kind">${safe(t('prun_alert_kind_' + a.kind))}</span>
            <span>${safe(alertText(a))}</span>${a.intel && a.eventId && typeof window.tbBriefingButton === 'function' ? window.tbBriefingButton(a.eventId) : ''}
          </li>`).join('')}</ul>`
        : `<p class="muted">${safe(t('prun_alerts_none'))}</p>`}
      ${intel ? `<p class="prun-intel-note">${safe(t('plan_intel_banner'))} <button type="button" class="btn small outline" onclick="setDemoPlan('intel')">${safe(t('plan_try_intel'))}</button></p>` : ''}
      ${reminderHtml(c, partnerId, alerts)}
    </section>`;
  }

  function reminderHtml(c, partnerId, alerts) {
    const channel = TB.reminderChannelFor(c, partnerId);
    const opts = TB.REMINDER_CHANNELS.map(v => ({ value: v, label: t('prun_rem_' + v) }));
    const partner = resolveCompany(partnerId);
    const lines = alerts.slice(0, 3).map(a => '• ' + alertText(a));
    const body = lines.length ? lines.join('\n') : t('prun_alerts_none');
    const preview = !reminderPreviewOpen ? '' : `<div class="prun-rem-preview is-${channel}" role="region" aria-label="${safe(t('prun_rem_preview'))}">
        <span class="prun-rem-demo">${safe(t('prun_rem_demo'))}</span>
        ${channel === 'email'
          ? `<p class="prun-rem-subject"><strong>${safe(t('prun_rem_subject', { company: c.companyName || '', partner: partnerName(partner) }))}</strong></p>`
          : `<p class="prun-rem-from"><strong>PartPakt</strong></p>`}
        <p class="prun-rem-body">${safe(body)}</p>
      </div>`;
    return `<div class="prun-rem">
      <div class="prun-rem-row">
        <span class="prun-rem-label">${safe(t('prun_rem_label'))}</span>
        ${segHtml(opts, channel, v => `setRunReminderChannel('${v}')`, t('prun_rem_label'))}
        <button type="button" class="btn small outline" aria-expanded="${reminderPreviewOpen}" onclick="toggleReminderPreview()">${safe(t('prun_rem_preview'))}</button>
      </div>
      <p class="muted prun-rem-hint">${safe(t('prun_rem_hint'))}</p>
      ${preview}
    </div>`;
  }

  function documentsHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const g = guided();
    const docs = TB.runDocumentCatalog(c, todayIso());
    if (!docs.length) return `<section class="card"><p class="muted">${safe(t('prun_sh_no_direction'))}</p></section>`;
    return `<section class="card prun-docs" aria-labelledby="prunDocsTitle">
      <h2 id="prunDocsTitle">${safe(t('prun_docs_title'))}</h2>
      <p class="muted">${safe(t(g ? 'prun_docs_lead_guided' : 'prun_docs_lead'))}</p>
      <ul class="prun-items">${docs.map(d => {
        const doc = run.documents[d.id] || {};
        const raw = TB.runDocumentStatus(doc, todayIso());
        // Travel documents never read "valid": entry rules ask for a minimum remaining validity per trip.
        const status = d.personal && raw === 'valid' ? 'check' : raw;
        const note = t(d.noteKey);
        const noteHtml = g ? `<p class="prun-item-note">${safe(note)}</p>`
          : `<details class="prun-item-more"><summary>${safe(t('prun_why'))}</summary><p class="prun-item-note">${safe(note)}</p></details>`;
        return `<li class="prun-item prun-doc is-${status}">
          <div class="prun-item-text">
            <strong>${safe(t(d.labelKey))}</strong>
            <span class="prun-doc-owner">${safe(t('prun_doc_owner_' + d.owner))}</span>
            ${noteHtml}
            ${d.source ? `<span class="prun-item-src">${safe(t('prun_source'))}: ${sourceLink(d.source)}</span>` : ''}
          </div>
          <div class="prun-doc-controls">
            <span class="prun-doc-status">${safe(t((d.registration ? 'prun_reg_status_' : 'prun_doc_status_') + status))}</span>
            <label class="prun-inline"><span>${safe(t(d.registration ? 'prun_doc_recheck' : 'prun_doc_expiry'))}</span>
              <input type="date" class="field" value="${safe(doc.expiry || '')}" ${doc.notNeeded ? 'disabled' : ''} onchange="setRunDocumentField('${d.id}','expiry',this.value)"></label>
            ${d.conditional ? `<label class="prun-check"><input type="checkbox" ${doc.notNeeded ? 'checked' : ''} onchange="setRunDocumentField('${d.id}','notNeeded',this.checked)"> ${safe(t('prun_doc_not_needed'))}</label>` : ''}
          </div>
        </li>`;
      }).join('')}</ul>
    </section>`;
  }

  function qualityHtml(c, partnerId) {
    const run = TB.partnerRunFor(c, partnerId);
    const g = guided();
    const fields = ['problem', 'cause', 'fix', 'prevent'];
    const shipRefs = run.shipments.map(sh => sh.ref);
    return `<section class="card prun-quality" aria-labelledby="prunQTitle">
      <div class="prun-sec-head">
        <h2 id="prunQTitle">${safe(t('prun_q_title'))}</h2>
        <button type="button" class="btn small" onclick="addQualityEntryUi()">${safe(t('prun_q_add'))}</button>
      </div>
      <p class="muted">${safe(t(g ? 'prun_q_lead_guided' : 'prun_q_lead'))}</p> ${typeof window.tbLessonChip === 'function' ? `<div class="lx-chip-row">${window.tbLessonChip('p2')}</div>` : ''}
      ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('quality', 'ex_lead_quality') : ''}
      ${run.quality.length ? `<ul class="prun-q-list">${run.quality.map(q => `<li class="prun-q is-${q.status}">
        <div class="prun-q-head">
          <label class="prun-inline"><span>${safe(t('prun_q_date'))}</span>
            <input type="date" class="field" value="${safe(q.date)}" onchange="updateQualityField('${q.id}','date',this.value)"></label>
          <label class="prun-inline"><span>${safe(t('prun_q_shipment'))}</span>
            <input type="text" class="field" maxlength="60" list="prunShipRefs" value="${safe(q.shipmentRef)}" onchange="updateQualityField('${q.id}','shipmentRef',this.value)"></label>
          ${segHtml(TB.QUALITY_STATUSES.map(v => ({ value: v, label: t('prun_q_status_' + v) })), q.status, v => `updateQualityField('${q.id}','status','${v}')`, t('prun_q_title'))}
        </div>
        ${fields.map(f => `<label class="prun-q-field"><span>${safe(t('prun_q_' + f))}</span>
          ${g ? `<small class="prun-item-note">${safe(t('prun_q_' + f + '_help'))}</small>` : ''}
          <textarea class="field" rows="2" maxlength="1000" onchange="updateQualityField('${q.id}','${f}',this.value)">${safe(q[f])}</textarea></label>`).join('')}
        <button type="button" class="btn small outline prun-remove" onclick="removeQualityEntryUi('${q.id}')">${safe(t('prun_q_remove'))}</button>
      </li>`).join('')}</ul>
      <datalist id="prunShipRefs">${shipRefs.map(r => `<option value="${safe(r)}"></option>`).join('')}</datalist>`
        : `<p class="prun-sh-empty">${safe(t('prun_q_empty'))}</p>`}
    </section>`;
  }

  function notesHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = currentActor(c, partnerId);
    const notes = TB.notesForMember(run, actor);
    const g = guided();
    const today = todayIso();
    const ownerOpts = TB.MEETING_NOTE_OWNERS.map(v => ({ value: v, label: t('prun_mn_owner_' + v, { partner: partnerName(partner) }) }));
    return `<section class="card prun-notes" aria-labelledby="prunMnTitle">
      <div class="prun-sec-head">
        <h2 id="prunMnTitle">${safe(t('prun_mn_title'))}</h2>
        <button type="button" class="btn small" onclick="addMeetingNoteUi()">${safe(t('prun_mn_add'))}</button>
      </div>
      <p class="muted">${safe(t(g ? 'prun_mn_lead_guided' : 'prun_mn_lead', { partner: partnerName(partner) }))}</p>
      ${notes.length ? `<ul class="prun-q-list">${notes.map(n => {
        const late = n.next && !n.done && n.due && n.due < today;
        const vis = n.visibility === 'private' ? 'private' : 'shared';
        return `<li class="prun-q prun-note${n.done ? ' is-closed' : ''}">
        <div class="prun-q-head">
          <label class="prun-inline"><span>${safe(t('prun_mn_date'))}</span>
            <input type="date" class="field" value="${safe(n.date)}" onchange="updateMeetingNoteField('${n.id}','date',this.value)"></label>
          <span class="sw-vis-badge is-${vis}">${safe(t('sw_vis_' + vis))}</span>
          ${late ? `<span class="prun-note-late">${safe(t('prun_mn_late'))}</span>` : ''}
        </div>
        <label class="prun-q-field"><span>${safe(t('prun_mn_agreed'))}</span>
          <small class="prun-item-note">${safe(t('prun_mn_agreed_help'))}</small>
          <textarea class="field" rows="2" maxlength="1000" onchange="updateMeetingNoteField('${n.id}','agreed',this.value)">${safe(n.agreed)}</textarea></label>
        <label class="prun-q-field"><span>${safe(t('prun_mn_next'))}</span>
          ${g ? `<small class="prun-item-note">${safe(t('prun_mn_next_help'))}</small>` : ''}
          <textarea class="field" rows="2" maxlength="500" onchange="updateMeetingNoteField('${n.id}','next',this.value)">${safe(n.next)}</textarea></label>
        <div class="prun-q-head">
          <div class="prun-inline"><span>${safe(t('prun_mn_owner'))}</span>
            ${segHtml(ownerOpts, n.owner, v => `updateMeetingNoteField('${n.id}','owner','${v}')`, t('prun_mn_owner'))}</div>
          <label class="prun-inline"><span>${safe(t('prun_mn_due'))}</span>
            <input type="date" class="field" value="${safe(n.due)}" onchange="updateMeetingNoteField('${n.id}','due',this.value)"></label>
          <label class="prun-check"><input type="checkbox" ${n.done ? 'checked' : ''} onchange="updateMeetingNoteField('${n.id}','done',this.checked)"> ${safe(t('prun_mn_done'))}</label>
          <label class="prun-check"><input type="checkbox" ${vis === 'private' ? 'checked' : ''} onchange="setNoteVisibility('${n.id}', this.checked ? 'private' : 'shared')"> ${safe(t('sw_mark_private'))}</label>
        </div>
        <button type="button" class="btn small outline prun-remove" onclick="removeMeetingNoteUi('${n.id}')">${safe(t('prun_mn_remove'))}</button>
      </li>`;
      }).join('')}</ul>`
        : `<p class="prun-sh-empty">${safe(t('prun_mn_empty'))}</p>`}
    </section>`;
  }

  function calendarHtml() {
    const events = TB.upcomingCalendar(todayIso());
    const range = e => e.start === e.end ? fmtDay(e.start) : `${fmtDay(e.start)} – ${fmtDay(e.end)}`;
    return `<section class="card prun-cal" aria-labelledby="prunCalTitle">
      <h2 id="prunCalTitle">${safe(t('prun_cal_title'))}</h2>
      <p class="muted">${safe(t('prun_cal_lead'))}</p> ${typeof window.tbLessonChip === 'function' ? `<div class="lx-chip-row">${window.tbLessonChip('p4')}</div>` : ''}
      <ul class="prun-cal-list">${events.map(e => `<li class="prun-cal-item is-${e.kind}">
        <div class="prun-cal-date">${safe(range(e))}</div>
        <div class="prun-item-text">
          <strong>${safe(t('prun_cal_' + e.id))}</strong>
          <span class="prun-cal-meta">${safe(t('prun_cal_country_' + e.country))} · ${safe(t('prun_cal_status_' + e.status))}</span>
          <p class="prun-item-note">${safe(t('prun_cal_' + e.id + '_impact'))}</p>
          <span class="prun-item-src">${safe(t('prun_source'))}: ${e.source.url ? sourceLink(e.source) : safe(e.source.name)}</span>
        </div>
      </li>`).join('')}</ul>
    </section>`;
  }

  window.setRunTab = function (id) {
    if (!WORKSPACE_NAV.includes(id)) return;
    runTab = id;
    inviteModalOpen = false;
    window.renderPartnership();
  };

  window.toggleReminderPreview = function () {
    reminderPreviewOpen = !reminderPreviewOpen;
    window.renderPartnership();
  };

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
    prepareWorkspaceTeam(c, runPartnerId, partner);
    if (window.TBBoard && window.TBBoard.setPartnerId) window.TBBoard.setPartnerId(runPartnerId);
    if (strip) strip.innerHTML = headHtml(c, ids, partner);
    if (window.TBDocuments && window.TBDocuments.sync && window.TBDocuments.sync(c, runPartnerId, partner)) save(c);
    if (partnerPreview) {
      node.innerHTML = previewHtml(c, runPartnerId, partner);
      return;
    }
    let body;
    if (LATER_NAV.includes(runTab)) body = laterPanelHtml(runTab);
    else if (runTab === 'shipments') {
      body = (window.TBOps && window.TBOps.ordersHtml
        ? window.TBOps.ordersHtml(c, runPartnerId, partner, shipmentsHtml(c, runPartnerId))
        : shipmentsHtml(c, runPartnerId)) + glossaryHtml(c);
    }
    else if (runTab === 'documents') {
      body = (window.TBOps && window.TBOps.documentsHtml ? window.TBOps.documentsHtml(c, runPartnerId, partner) : '')
        + (window.TBDocuments ? window.TBDocuments.storageHtml(c, runPartnerId, guided()) : '')
        + documentsHtml(c, runPartnerId) + glossaryHtml(c);
    }
    else if (runTab === 'log') body = window.TBDocuments.logHtml(c, runPartnerId, guided());
    else if (runTab === 'quality') body = qualityHtml(c, runPartnerId);
    else if (runTab === 'meetings') {
      body = (window.TBCultureTips && window.TBCultureTips.tipHtml
          ? window.TBCultureTips.tipHtml(c, runPartnerId, { limit: 1, titleKey: 'ci_tip_meetings' })
          : '')
        + notesHtml(c, runPartnerId, partner)
        + (window.TBBoard && window.TBBoard.calendarPanelHtml ? window.TBBoard.calendarPanelHtml(c, runPartnerId, partner) : '')
        + calendarHtml();
    }
    else if (runTab === 'agreements') body = agreementsHtml(c, runPartnerId, partner);
    else if (runTab === 'culture') body = cultureLinkHtml(c, runPartnerId, partner);
    else if (runTab === 'team') body = teamHtml(c, runPartnerId, partner);
    else if (runTab === 'tasks') body = window.TBBoard && window.TBBoard.render ? window.TBBoard.render(c, runPartnerId, partner) : laterPanelHtml('tasks');
    else if (runTab === 'comms') body = window.TBChannels && window.TBChannels.render ? window.TBChannels.render(c, runPartnerId, partner) : laterPanelHtml('comms');
    else body = overviewHtml(c, runPartnerId, partner);
    node.innerHTML = planBannerHtml()
      + actorBarHtml(c, runPartnerId, partner)
      + `<div class="sw-layout">${workspaceNavHtml(c, runPartnerId)}<div class="prun-panel sw-panel" role="tabpanel">${body}</div></div>`;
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

  window.getRunPartnerId = function () {
    return runPartnerId;
  };

  window.setRunPartner = function (id) {
    runPartnerId = Number(id);
    openShipmentId = null;
    reminderPreviewOpen = false;
    partnerPreview = false;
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

  window.setRunReminderChannel = function (channel) {
    withRun(c => !!TB.setReminderChannel(c, runPartnerId, channel));
  };

  window.setRunDocumentField = function (docId, field, value) {
    withRun(c => !!TB.setRunDocument(c, runPartnerId, docId, field, value));
  };

  window.addQualityEntryUi = function () {
    withRun(c => {
      TB.addQualityEntry(c, runPartnerId, {});
      toast(t('toast_prun_q_added'));
    });
  };

  window.updateQualityField = function (id, field, value) {
    withRun(c => !!TB.updateQualityEntry(c, runPartnerId, id, field, value));
  };

  window.removeQualityEntryUi = function (id) {
    if (!confirm(t('prun_q_remove_confirm'))) return;
    withRun(c => { TB.removeQualityEntry(c, runPartnerId, id); });
  };

  window.addMeetingNoteUi = function () {
    withRun(c => {
      TB.addMeetingNote(c, runPartnerId, { date: todayIso() });
      toast(t('toast_prun_mn_added'));
    });
  };

  window.updateMeetingNoteField = function (id, field, value) {
    withRun(c => !!TB.updateMeetingNote(c, runPartnerId, id, field, value));
  };

  window.removeMeetingNoteUi = function (id) {
    if (!confirm(t('prun_mn_remove_confirm'))) return;
    withRun(c => { TB.removeMeetingNote(c, runPartnerId, id); });
  };

  window.removeShipment = function (id) {
    if (!confirm(t('prun_sh_remove_confirm'))) return;
    withRun(c => {
      TB.removeRunShipment(c, runPartnerId, id);
      if (openShipmentId === id) openShipmentId = null;
    });
  };

  /* ——— Group D: the partner's free seat and the partner preview (demo) ——— */

  function seatHtml(c, partnerId, partner) {
    const invite = TB.partnerInviteFor(c, partnerId);
    const annual = TB.planIncludesRun(currentPlan());
    return `<section class="card prun-seat" aria-labelledby="prunSeatTitle">
      <h2 id="prunSeatTitle">${safe(t('prun_seat_title'))}</h2>
      <p class="muted">${safe(t('prun_seat_lead', { partner: partnerName(partner) }))}</p>
      ${annual ? '' : `<p class="prun-seat-plan">${safe(t('prun_seat_annual_note', { plan: t('plan_annual') }))}</p>`}
      ${invite ? `<p class="prun-seat-code"><span>${safe(t('prun_seat_code'))}</span> <code class="bl-mono">${safe(invite.code)}</code></p>` : ''}
      <p class="prun-seat-demo">${safe(t('prun_seat_demo'))}</p>
      <div class="prun-seat-actions">
        ${invite ? '' : `<button type="button" class="btn small" onclick="createPartnerInvite()">${safe(t('prun_seat_create'))}</button>`}
        <button type="button" class="btn small outline" id="prunPreviewOpen" onclick="setPartnerPreview(true)">${safe(t('prun_seat_preview'))}</button>
      </div>
    </section>`;
  }

  /** Builds html with a partner-side member's language and presentation, then puts the user's back. */
  function inPartnerView(c, partnerId, partner, build) {
    const lang = state.lang;
    const run = TB.partnerRunFor(c, partnerId);
    const member = run.members.find(m => m.companySide === 'partner') || run.members[0];
    const nextLang = member && TB.RUN_MEMBER_LANGS.includes(member.lang) ? member.lang : 'en';
    state.lang = nextLang;
    previewGuided = !!(member && member.presentation === 'id_guided');
    try {
      return build();
    } finally {
      state.lang = lang;
      previewGuided = null;
    }
  }

  function previewHtml(c, partnerId, partner) {
    const view = TB.sharedRunView(c, partnerId, todayIso());
    const run = TB.partnerRunFor(c, partnerId);
    const member = run.members.find(m => m.companySide === 'partner') || run.members[0];
    const banner = `<div class="prun-preview-banner">
      <p><strong>${safe(t('prun_preview_banner', { partner: partnerName(partner) }))}</strong> ${safe(t('prun_preview_private'))}</p>
      <button type="button" class="btn small" id="prunPreviewBack" onclick="setPartnerPreview(false)">${safe(t('prun_preview_back'))}</button>
    </div>`;
    const lang = member && member.lang ? member.lang : 'en';
    return banner + `<div class="prun-preview" lang="${lang}">${inPartnerView(c, partnerId, partner, () => sharedViewHtml(c, view))}</div>`;
  }

  /** Read-only. Uses only what sharedRunView returns. */
  function sharedViewHtml(c, view) {
    const g = guided();
    const dash = '—';
    const ms = TB.RUN_MILESTONES.map((id, i) => {
      const m = view.milestones[id];
      return `<li class="prun-ms-item is-${m.status}">
        <div class="prun-ms-main">
          <span class="prun-ms-num" aria-hidden="true">${m.status === 'done' && typeof tbIcon === 'function' ? tbIcon('check', 14) : i + 1}</span>
          <div>
            <strong>${safe(t('prun_ms_' + id))}</strong>
            ${g ? `<p class="prun-ms-help">${safe(t('prun_ms_help_' + id))}</p>` : ''}
          </div>
        </div>
        <span class="prun-pv-meta">${safe(t('prun_ms_status_' + m.status))} · ${safe(m.date ? fmtDay(m.date) : t('prun_pv_no_date'))}</span>
      </li>`;
    }).join('');
    const sh = view.shipments.map(s => {
      return `<li class="prun-pv-sh">
        <strong>${safe(s.ref)}</strong>
        <span class="muted">${safe(s.shipDate ? t('prun_sh_ships', { date: fmtDay(s.shipDate) }) : t('prun_sh_no_date'))} · ${safe(s.open ? t('prun_sh_open', { count: s.open }) : t('prun_sh_ready'))}</span>
        <ul class="prun-pv-items">${s.defs.map(d => {
          const v = s.items[d.key] || (d.kind === 'question' ? 'unsure' : 'open');
          const status = d.kind === 'question' ? t('prun_ans_' + v) : t('prun_item_status_' + v);
          return `<li><span>${safe(t(d.labelKey))}</span> <span class="prun-pv-meta">${safe(status)}</span>
            ${g && d.noteKey ? `<p class="prun-item-note">${safe(t(d.noteKey))}</p>` : ''}</li>`;
        }).join('')}</ul>
      </li>`;
    }).join('');
    const docs = TB.runDocumentCatalog(c, todayIso()).map(d => {
      const doc = view.documents[d.id];
      if (!doc) return '';
      const status = t((d.registration ? 'prun_reg_status_' : 'prun_doc_status_') + doc.status);
      return `<li><span>${safe(t(d.labelKey))}</span> <span class="prun-pv-meta">${safe(status)}${doc.expiry ? ' · ' + safe(fmtDay(doc.expiry)) : ''}</span>
        ${g ? `<p class="prun-item-note">${safe(t(d.noteKey))}</p>` : ''}</li>`;
    }).join('');
    const q = view.quality.map(x => `<li><span>${safe(x.problem || dash)}</span> <span class="prun-pv-meta">${safe(x.date ? fmtDay(x.date) : t('prun_pv_no_date'))}${x.shipmentRef ? ' · ' + safe(x.shipmentRef) : ''}</span></li>`).join('');
    const notes = view.notes.map(n => `<li><span>${safe(n.agreed || dash)}</span> <span class="prun-pv-meta">${safe(n.date ? fmtDay(n.date) : t('prun_pv_no_date'))}</span>
      ${n.next ? `<p class="prun-item-note">${safe(t('prun_mn_next'))}: ${safe(n.next)} · ${safe(t('prun_mn_owner_' + n.owner, { partner: c.companyName || t('mi_your_company') }))}${n.due ? ' · ' + safe(fmtDay(n.due)) : ''}${n.done ? ' · ' + safe(t('prun_mn_done')) : ''}</p>` : ''}</li>`).join('');
    const events = TB.upcomingCalendar(todayIso()).filter(e => view.calendar.includes(e.id)).slice(0, 4);
    const cal = events.map(e => `<li><span>${safe(t('prun_cal_' + e.id))}</span> <span class="prun-pv-meta">${safe(e.start === e.end ? fmtDay(e.start) : `${fmtDay(e.start)} – ${fmtDay(e.end)}`)} · ${safe(t('prun_cal_status_' + e.status))}</span></li>`).join('');
    return `<section class="card prun-pv-head">
        <h2>${safe(t('prun_pv_title', { company: c.companyName || t('mi_your_company') }))}</h2>
        <p class="muted">${safe(t('prun_pv_lead'))}</p>
      </section>
      <section class="card"><h2>${safe(t('prun_ms_title'))}</h2><ol class="prun-ms-list">${ms}</ol></section>
      <section class="card"><h2>${safe(t('prun_sh_title'))}</h2>${sh ? `<ul class="prun-pv-list">${sh}</ul>` : `<p class="muted">${safe(t('prun_pv_sh_none'))}</p>`}</section>
      ${window.TBDocuments.sharedHtml(view.files)}
      ${docs ? `<section class="card"><h2>${safe(t('prun_docs_title'))}</h2><ul class="prun-pv-list">${docs}</ul></section>` : ''}
      <section class="card"><h2>${safe(t('prun_pv_quality_title'))}</h2>${q ? `<ul class="prun-pv-list">${q}</ul>` : `<p class="muted">${safe(t('prun_pv_quality_none'))}</p>`}</section>
      <section class="card"><h2>${safe(t('prun_mn_title'))}</h2>${notes ? `<ul class="prun-pv-list">${notes}</ul>` : `<p class="muted">${safe(t('prun_mn_empty'))}</p>`}</section>
      ${cal ? `<section class="card"><h2>${safe(t('prun_cal_title'))}</h2><ul class="prun-pv-list">${cal}</ul></section>` : ''}`;
  }

  window.createPartnerInvite = function () {
    withRun(c => {
      TB.partnerInvite(c, runPartnerId, todayIso());
      toast(t('toast_prun_seat'));
    });
  };

  window.setPartnerPreview = function (on) {
    partnerPreview = !!on;
    window.renderPartnership();
    const target = byId(partnerPreview ? 'prunPreviewBack' : 'prunPreviewOpen');
    if (target) target.focus();
    if (partnerPreview && target) target.scrollIntoView({ block: 'nearest' });
  };

  function rememberOwnerPresentation() {
    if (ownerLang == null) ownerLang = state.lang || 'en';
    if (ownerPresentation == null && window.TBPresentation) {
      ownerPresentation = window.TBPresentation.currentProfileId();
    }
  }

  function restoreOwnerPresentation() {
    if (ownerLang != null && typeof window.setLang === 'function') window.setLang(ownerLang);
    if (ownerPresentation && window.TBPresentation && typeof window.TBPresentation.applyProfileToDom === 'function') {
      window.TBPresentation.applyProfileToDom(ownerPresentation);
    }
    ownerLang = null;
    ownerPresentation = null;
  }

  function applyMemberPresentation(member) {
    if (!member) return;
    rememberOwnerPresentation();
    lastAppliedActorId = member.id;
    if (typeof window.setLang === 'function' && state.lang !== member.lang) window.setLang(member.lang || 'en');
    if (window.TBPresentation && typeof window.TBPresentation.applyProfileToDom === 'function') {
      window.TBPresentation.applyProfileToDom(member.presentation || 'de_compact');
    }
  }

  window.setWorkspaceActor = function (memberId) {
    withRun(c => {
      const m = TB.setActingMember(c, runPartnerId, memberId);
      if (!m) return false;
      applyMemberPresentation(m);
    });
  };

  window.openInviteColleague = function () {
    const actor = runPartnerId != null ? currentActor(ac(), runPartnerId) : null;
    if (!TB.memberCanInvite(actor)) return;
    const c = ac();
    if (c && runPartnerId != null) {
      const lim = teamLimitInfo();
      const used = TB.partnerRunFor(c, runPartnerId).members.length;
      if (used >= lim.limit && typeof openUpgradeModal === 'function') {
        openUpgradeModal('team', 'pro');
        return;
      }
    }
    inviteModalOpen = true;
    runTab = 'team';
    window.renderPartnership();
    const input = byId('swInvName');
    if (input) input.focus();
  };

  window.closeInviteColleague = function () {
    inviteModalOpen = false;
    window.renderPartnership();
  };

  window.submitInviteColleague = function () {
    withRun(c => {
      const actor = currentActor(c, runPartnerId);
      if (!TB.memberCanInvite(actor)) return false;
      const name = (byId('swInvName') && byId('swInvName').value || '').trim();
      if (!name) { toast(t('sw_invite_need_name')); return false; }
      const member = TB.addRunMember(c, runPartnerId, {
        name,
        companySide: (byId('swInvSide') && byId('swInvSide').value) || 'us',
        department: (byId('swInvDept') && byId('swInvDept').value) || '',
        role: (byId('swInvRole') && byId('swInvRole').value) || 'member',
        lang: (byId('swInvLang') && byId('swInvLang').value) || 'en',
        presentation: (byId('swInvPres') && byId('swInvPres').value) || 'de_compact'
      });
      if (!member) return false;
      TB.appendRunActivity(c, runPartnerId, {
        memberId: actor.id,
        action: 'invited',
        targetName: member.name,
        visibility: 'shared'
      });
      inviteModalOpen = false;
      toast(t('toast_sw_invited', { name: member.name }));
    });
  };

  window.changeMemberRole = function (memberId, role) {
    withRun(c => {
      const actor = currentActor(c, runPartnerId);
      if (!actor || actor.role !== 'manager') return false;
      const m = TB.setRunMemberRole(c, runPartnerId, memberId, role);
      if (!m) return false;
      TB.appendRunActivity(c, runPartnerId, {
        memberId: actor.id,
        action: 'role_changed',
        targetName: role,
        visibility: 'shared'
      });
      toast(t('toast_sw_role', { name: m.name, role: t('sw_role_' + role) }));
    });
  };

  window.setNoteVisibility = function (noteId, visibility) {
    withRun(c => {
      if (!TB.updateMeetingNote(c, runPartnerId, noteId, 'visibility', visibility)) return false;
      if (visibility === 'private') {
        const actor = currentActor(c, runPartnerId);
        TB.appendRunActivity(c, runPartnerId, {
          memberId: actor ? actor.id : '',
          action: 'note_private',
          visibility: actor && actor.companySide === 'partner' ? 'partner' : 'us'
        });
      }
      toast(t(visibility === 'private' ? 'toast_sw_private' : 'toast_sw_shared'));
    });
  };

  /* ——— Wiring: render with the rest of the app ——— */

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    if (currentPage !== 'partnership') {
      partnerPreview = false;
      inviteModalOpen = false;
      lastAppliedActorId = null;
      if (ownerLang != null || ownerPresentation != null) restoreOwnerPresentation();
    }
    renderPlanBadge();
    if (currentPage === 'partnership') {
      rememberOwnerPresentation();
      const c = ac();
      const ids = c ? TB.runPartnerIds(c) : [];
      if (ids.length) {
        if (runPartnerId == null || !ids.includes(Number(runPartnerId))) runPartnerId = ids[0];
        const partner = resolveCompany(runPartnerId);
        prepareWorkspaceTeam(c, runPartnerId, partner);
        const actor = currentActor(c, runPartnerId);
        if (actor && actor.id !== lastAppliedActorId) applyMemberPresentation(actor);
      }
      window.renderPartnership();
    }
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && byId('planback') && byId('planback').classList.contains('show')) window.closePlanSwitcher();
    if (e.key === 'Escape' && inviteModalOpen) window.closeInviteColleague();
  });

  renderPlanBadge();
})();
