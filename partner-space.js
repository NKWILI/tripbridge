/* PartPakt — Partner Workspace (journey step 6): one place for all work with one partner.
 * Header with the current partner and stage, the tabs, and the overview.
 * The content of the tabs stays in comms.js, trip-maps.js, followup.js and partnership.js; this module
 * only decides which of them is shown. The current partner is always case.selectedPartners[0]. */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  const PAGES = ['meetings', 'itinerary', 'followup', 'partnership'];
  const STAGES = ['contact', 'agree', 'run'];

  /* A place is one existing page plus what it shows: comms = tab of comms.js, fu = view of followup.js,
   * run = tab of partnership.js. signed: only after the agreement; unsigned: only before it, because its
   * content then moves to the signed place of the same tab (syncWorkspaceLists in case-engine.js). */
  const TABS = [
    { id: 'overview', icon: 'dashboard', places: [{ id: 'overview', page: 'partnership', run: 'overview' }] },
    { id: 'chat', icon: 'meetings', places: [
      { id: 'channels', page: 'partnership', run: 'comms', signed: true },
      { id: 'first', page: 'meetings', comms: 'chat', unsigned: true }
    ] },
    { id: 'meetings', icon: 'calendar', places: [
      { id: 'plan', page: 'meetings', comms: 'meetings' },
      { id: 'prep', page: 'meetings', comms: 'prep' },
      { id: 'call', page: 'meetings', comms: 'call' },
      { id: 'trip', page: 'itinerary' },
      { id: 'results', page: 'followup', fu: 'outcomes', unsigned: true, into: 'notes' },
      { id: 'notes', page: 'partnership', run: 'meetings', signed: true }
    ] },
    { id: 'documents', icon: 'clipboard-list', places: [
      { id: 'list', page: 'partnership', run: 'doclist' },
      { id: 'files', page: 'partnership', run: 'documents', signed: true },
      { id: 'requests', page: 'meetings', comms: 'docs' }
    ] },
    { id: 'tasks', icon: 'readiness', places: [
      { id: 'board', page: 'partnership', run: 'tasks', signed: true },
      { id: 'actions', page: 'followup', fu: 'actions', unsigned: true }
    ] },
    { id: 'agreement', icon: 'partnership', places: [
      { id: 'terms', page: 'followup', fu: 'agreement' },
      { id: 'contracts', page: 'partnership', run: 'agreements', signed: true }
    ] },
    { id: 'orders', icon: 'trade', signed: true, places: [
      { id: 'orders', page: 'partnership', run: 'shipments', signed: true },
      { id: 'quality', page: 'partnership', run: 'quality', signed: true }
    ] },
    { id: 'team', icon: 'partners', signed: true, places: [
      { id: 'team', page: 'partnership', run: 'team', signed: true },
      { id: 'log', page: 'partnership', run: 'log', signed: true }
    ] }
  ];

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function resolveCompany(id) {
    return (window.companies || []).find(x => Number(x.id) === Number(id)) || null;
  }

  function partnerName(co) {
    return co ? String(co.name || '').replace(' (FICTIONAL)', '') : '';
  }

  function partnerId(c) {
    const raw = c && c.selectedPartners[0];
    return raw != null && resolveCompany(raw) ? Number(raw) : null;
  }

  /** Partners of the case in its current direction: the current one, the shortlist and running partnerships. */
  function partnerList(c) {
    if (!c) return [];
    const target = TB.resolveCaseTradeContext ? TB.resolveCaseTradeContext(c).targetPartnerCountry : c.targetCountry;
    const current = partnerId(c);
    const ids = [...new Set([...c.selectedPartners, ...c.shortlistedPartners, ...TB.runPartnerIds(c)].map(Number).filter(Number.isFinite))];
    return ids.map(resolveCompany).filter(co => co && (Number(co.id) === current || !target || co.country === target));
  }

  function isSigned(c) {
    const id = partnerId(c);
    return id != null && TB.isRunUnlocked(c, id);
  }

  function placesOf(tab, signed) {
    return tab.places.filter(p => (signed ? !p.unsigned : !p.signed));
  }

  function activeComms() {
    const on = document.querySelector('#commsTabs .tab.active');
    return on ? on.dataset.comms : 'chat';
  }

  /** The tab and place on screen now. */
  function locate() {
    const page = window.currentPage;
    for (const tab of TABS) {
      for (const p of tab.places) {
        if (p.page !== page) continue;
        if (p.comms && p.comms !== activeComms()) continue;
        if (p.fu && p.fu !== window.getFollowUpView()) continue;
        if (p.run && p.run !== window.getRunTab()) continue;
        return { tab: tab.id, place: p.id };
      }
    }
    return { tab: 'overview', place: 'overview' };
  }

  /* ——— Navigation ——— */

  function open(tabId, placeId) {
    const tab = TABS.find(x => x.id === tabId);
    if (!tab) return;
    const signed = isSigned(ac());
    const available = placesOf(tab, signed);
    const wanted = tab.places.find(p => p.id === placeId);
    const id = signed && wanted && wanted.into ? wanted.into : placeId;
    const place = available.find(p => p.id === id) || available[0] || tab.places[0];
    if (place.run) window.setRunTab(place.run);
    if (place.fu) window.setFollowUpView(place.fu);
    if (window.currentPage !== place.page) window.go(place.page);
    if (place.comms) window.showCommsTab(place.comms);
    render();
  }

  window.openPartnerTab = function (tabId, placeId) {
    const keep = document.activeElement && document.activeElement.closest('#partnerSpace') ? document.activeElement.id : '';
    open(tabId, placeId);
    // The header is drawn again, so a keyboard user is put back on the same button.
    const el = keep && document.getElementById(keep);
    if (el) el.focus({ preventScroll: true });
  };

  window.openWorkspaceNext = function () {
    const next = TB.workspaceNext(ac(), state.meetings || []);
    if (next) open(next.tab, next.sub);
  };

  /** "Work with this partner" on a company card or profile. Needs an accepted connection first. */
  window.workWithPartner = function (id) {
    const c = ac();
    const rec = c && TB.partnerConnectOf ? TB.partnerConnectOf(c, id) : null;
    if (!rec || rec.status !== 'accepted') {
      if (typeof window.promptPartnerConnect === 'function') window.promptPartnerConnect(id);
      return;
    }
    window.choosePartner(id);
    open('overview');
    const top = document.querySelector('#partnerSpace h1');
    if (top) { top.tabIndex = -1; top.focus(); }
    window.scrollTo(0, 0);
  };

  /** One partner for every tab: the chosen one moves to the front of selectedPartners. */
  window.choosePartner = function (id) {
    const c = ac();
    const co = resolveCompany(id);
    if (!c || !co) return;
    const here = locate();
    c.selectedPartners = [co.id, ...c.selectedPartners.filter(x => Number(x) !== Number(co.id))];
    TB.shortlistPartner(c, co.id);
    if (typeof touchCase === 'function') touchCase(c);
    persist();
    const tab = TABS.find(x => x.id === here.tab);
    const lost = tab.signed && !isSigned(c);
    if (window.render) window.render();
    open(lost ? 'overview' : here.tab, here.place);
    const sel = document.getElementById('psPartner');
    if (sel) sel.focus({ preventScroll: true });
  };

  /* ——— Header and tabs ——— */

  function direction(c) {
    const code = x => (x === 'Germany' ? 'DE' : x === 'Indonesia' ? 'ID' : '');
    return code(c.originCountry) && code(c.targetCountry) ? `${code(c.originCountry)} → ${code(c.targetCountry)}` : '';
  }

  function headHtml(c, co, stage) {
    const list = partnerList(c);
    const now = STAGES.indexOf(stage);
    return `<header class="ps-head">
      <div class="ps-id">
        <p class="ps-kicker">${safe(t('title_partnership'))}</p>
        <h1>${safe(partnerName(co) || t('ps_choose_title'))}</h1>
        <p class="ps-meta">${safe([co ? [co.city, countryLabel(co.country)].filter(Boolean).join(', ') : '', c.companyName, direction(c)].filter(Boolean).join(' · '))}</p>
      </div>
      ${co && list.length > 1 ? `<label class="ps-switch"><span>${safe(t('ps_switch'))}</span>
        <select id="psPartner" class="field" onchange="choosePartner(this.value)">${list.map(p =>
          `<option value="${p.id}"${Number(p.id) === Number(co.id) ? ' selected' : ''}>${safe(partnerName(p))}</option>`).join('')}</select></label>` : ''}
      ${co ? `<ol class="ps-stages" aria-label="${safe(t('ps_stage_label'))}">${STAGES.map((s, i) =>
        `<li class="${i < now ? 'is-done' : i === now ? 'is-now' : ''}"${i === now ? ' aria-current="step"' : ''}><span aria-hidden="true">${i + 1}</span>${safe(t('ps_stage_' + s))}</li>`).join('')}</ol>` : ''}
    </header>`;
  }

  function tabsHtml(c, here) {
    const signed = isSigned(c);
    const tab = TABS.find(x => x.id === here.tab);
    const places = placesOf(tab, signed);
    return `<nav class="ps-tabs" aria-label="${safe(t('title_partnership'))}">${TABS.map(x => {
      const locked = x.signed && !signed;
      const on = x.id === here.tab;
      const name = t('ps_tab_' + x.id);
      return `<button type="button" id="psTab-${x.id}" class="ps-tab${on ? ' is-on' : ''}${locked ? ' is-locked' : ''}"${on ? ' aria-current="page"' : ''}${locked ? ` title="${safe(t('ps_locked_note'))}" aria-label="${safe(name + ' — ' + t('ps_locked_note'))}"` : ''} onclick="openPartnerTab('${x.id}')">
        ${tbIcon(locked ? 'lock' : x.icon, 17)}<span>${safe(name)}</span></button>`;
    }).join('')}</nav>
    ${places.length > 1 ? `<nav class="ps-subs" aria-label="${safe(t('ps_tab_' + tab.id))}">${places.map(p => {
      const on = p.id === here.place;
      return `<button type="button" id="psSub-${p.id}" class="ps-sub${on ? ' is-on' : ''}"${on ? ' aria-current="page"' : ''} onclick="openPartnerTab('${tab.id}','${p.id}')">${safe(t('ps_sub_' + p.id))}</button>`;
    }).join('')}</nav>` : ''}`;
  }

  /** No partner chosen yet: pick one from the shortlist, or go and find one. */
  function chooseHtml(c) {
    const list = partnerList(c);
    return `<section class="card ps-choose">
      <p>${safe(t(list.length ? 'ps_choose_body' : 'ps_choose_empty'))}</p>
      ${list.length ? `<ul>${list.map(p => `<li><div><strong>${safe(partnerName(p))}</strong><span class="muted">${safe([p.city, countryLabel(p.country)].filter(Boolean).join(', '))}</span></div>
        <button type="button" class="btn small" onclick="choosePartner(${Number(p.id)})">${safe(t('ps_choose_btn'))}</button></li>`).join('')}</ul>` : ''}
      <button type="button" class="btn${list.length ? ' outline' : ''}" onclick="go('partners')">${safe(t('pr_find_partners'))}</button>
    </section>`;
  }

  function render() {
    const node = document.getElementById('partnerSpace');
    if (!node) return;
    const on = PAGES.includes(window.currentPage);
    const c = on ? ac() : null;
    const co = c ? resolveCompany(partnerId(c)) : null;
    document.body.classList.toggle('ps-on', on);
    document.body.classList.toggle('ps-empty', on && !co);
    node.hidden = !on;
    if (!on || !c) { node.innerHTML = ''; return; }
    const next = TB.workspaceNext(c, state.meetings || []);
    node.innerHTML = headHtml(c, co, next ? next.stage : 'contact') + (co ? tabsHtml(c, locate()) : chooseHtml(c));
    const bar = node.querySelector('.ps-tabs');
    const active = bar && bar.querySelector('.is-on');
    if (active) bar.scrollLeft = Math.max(0, active.offsetLeft - bar.offsetLeft - 24);
  }

  /* ——— Overview ——— */

  function card(title, value, note, label, click) {
    return `<section class="card ps-card"><h2>${safe(title)}</h2><p class="ps-val">${safe(value)}</p><p class="muted">${safe(note)}</p>
      <button type="button" class="btn small outline" onclick="${click}">${safe(label)}</button></section>`;
  }

  /** Next step and where things stand with this partner; reads the other steps, stores nothing. */
  function overviewHtml(c) {
    const id = partnerId(c);
    const co = resolveCompany(id);
    const next = TB.workspaceNext(c, state.meetings || []);
    if (!co || !next) return '';
    const answered = ((c.partnerReadiness[id] || {}).items || []).some(i => TB.assessmentResponseFromItem(i));
    const open = answered ? TB.readinessGaps(c, id, co.country, TB.readinessOptsFor(co, c)) : [];
    const gaps = answered ? open.length : null;
    const docs = TB.documentCounts(TB.documentList(c, id, window.TBDocList.today()));
    const meetings = (state.meetings || []).filter(m => TB.meetingBelongsToCase(m, c.id) && Number(m.companyId) === id && m.status !== 'Cancelled');
    const coming = meetings.filter(m => m.status !== 'Completed').sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
    const tasks = (c.followUpTasks || []).filter(x => (x.partnerId == null || Number(x.partnerId) === id) && TB.normalizeFollowActionStatus(x.status) === 'open').length;
    return `<section class="card ps-next" aria-labelledby="psNextTitle">
        <div><p class="ps-kicker">${safe(t('jg_next_short'))}</p><h2 id="psNextTitle">${safe(t(next.nextKey))}</h2></div>
        <button type="button" class="btn" onclick="openWorkspaceNext()">${safe(t('ps_open_tab', { tab: t('ps_tab_' + next.tab) }))} →</button>
      </section>
      <div class="ps-cards">
        ${card(t('title_readiness'), gaps == null ? t('ps_ready_none') : t('ps_ready_open', { n: gaps }), t('ps_ready_note'), t('ps_open_readiness'), "go('readiness')")}
        ${card(t('ps_tab_documents'), t('dl_count', { done: docs.done, total: docs.total }), t('dl_waiting', { n: docs.asked }), t('ps_open'), "openPartnerTab('documents','list')")}
        ${card(t('ps_tab_meetings'), coming ? (coming.date || t('ps_meet_nodate')) : t('ps_meet_none'), t('ps_meet_note', { n: meetings.length }), t('ps_open'), "openPartnerTab('meetings')")}
        ${isSigned(c) ? '' : card(t('ps_tab_tasks'), t('ps_tasks_open', { n: tasks }), t('ps_tasks_note'), t('ps_open'), "openPartnerTab('tasks')")}
      </div>
      ${openQuestionsHtml(c, id, open)}`;
  }

  /* ——— Open questions from Readiness ——— */

  const questionTitle = (c, id, item, field = 'title') => {
    const co = resolveCompany(id);
    const meta = TB.partnerReadinessCatalog(co.country, TB.readinessOptsFor(co, c)).find(x => x.id === item.id) || {};
    return window.readyItemText(item.id, field, (field === 'ask' ? meta.evidenceAsk : meta.title) || '', c.partnerReadiness[id]);
  };

  /** "Create task" for one open question, or the way to its task. Used here and in Readiness. */
  function questionTaskHtml(partnerId, itemId) {
    const open = TB.readinessTask(ac(), partnerId, itemId);
    return open
      ? `<button type="button" data-question-task="${safe(itemId)}" class="linklike ps-q-done" onclick="openQuestionTask(${Number(partnerId)},'${safe(itemId)}')">${tbIcon('check', 15)} ${safe(t('ps_q_task_open'))}</button>`
      : `<button type="button" data-question-task="${safe(itemId)}" class="btn small outline" onclick="createQuestionTask(${Number(partnerId)},'${safe(itemId)}')">${safe(t('ps_q_task'))}</button>`;
  }

  function openQuestionsHtml(c, id, gaps) {
    if (!gaps.length) return '';
    const MAX = 5;
    const requests = TB.documentRequestsForPartner(c, id);
    return `<section class="card ps-questions" aria-labelledby="psQTitle">
      <h2 id="psQTitle">${safe(t('ps_q_title'))}</h2><p class="muted">${safe(t('ps_q_lead'))}</p>
      <ul>${gaps.slice(0, MAX).map(item => {
        const missing = TB.assessmentResponseFromItem(item) === 'missing';
        const asked = requests.find(r => r.itemId === item.id && ['requested', 'received'].includes(r.status));
        return `<li data-question="${safe(item.id)}"><div><strong>${safe(questionTitle(c, id, item))}</strong>
            <span class="ps-q-state ${missing ? 'is-gap' : 'is-check'}">${safe(t(missing ? 'rx_ans_gap_full' : 'rx_ans_verify_full'))}</span></div>
          <div class="ps-q-acts">${asked
            ? `<button type="button" class="linklike ps-q-done" onclick="openPartnerTab('documents','requests')">${tbIcon('check', 15)} ${safe(t('cm_docs_status_' + asked.status))}</button>`
            : `<button type="button" class="btn small outline" onclick="requestPartnerDoc(${id},'${safe(item.id)}')">${safe(t('ps_q_ask'))}</button>`}
          ${questionTaskHtml(id, item.id)}</div></li>`;
      }).join('')}</ul>
      ${gaps.length > MAX ? `<button type="button" class="linklike" onclick="go('readiness')">${safe(t('ps_q_all', { n: gaps.length }))}</button>` : ''}
    </section>`;
  }

  /** The task for one open question, in the language on screen. Null when there is one already. */
  function addQuestionTask(c, partnerId, item) {
    const actor = TB.isRunUnlocked(c, partnerId) ? TB.actingMember(c, partnerId) : null;
    const title = t('ps_q_task_title', { question: questionTitle(c, partnerId, item) });
    const made = TB.addReadinessTask(c, partnerId, item.id, {
      title,
      description: questionTitle(c, partnerId, item, 'ask'),
      category: 'compliance',
      priority: TB.assessmentResponseFromItem(item) === 'missing' ? 'high' : 'medium',
      owner: c.companyName || '',
      createdBy: actor ? actor.id : ''
    });
    if (made && made.place === 'board') TB.appendRunActivity(c, partnerId, { memberId: actor ? actor.id : '', action: 'task_created', targetName: title, visibility: 'us' });
    return made;
  }

  function addAllQuestionTasks(c, partnerId) {
    const co = resolveCompany(partnerId);
    return co ? TB.readinessGaps(c, partnerId, co.country, TB.readinessOptsFor(co, c)).filter(item => addQuestionTask(c, partnerId, item)).length : 0;
  }

  window.createQuestionTask = function (partnerId, itemId) {
    const c = ac();
    const item = c && ((c.partnerReadiness[partnerId] || {}).items || []).find(i => i.id === itemId);
    if (!item) return;
    if (!addQuestionTask(c, partnerId, item)) { toast(t('toast_fu_action_exists')); return; }
    touchCase(c);
    persist();
    toast(t('ps_q_task_toast'));
    if (window.currentPage === 'readiness') window.renderPartnerReadiness();
    else window.renderPartnership();
    // Readiness can hold the list twice (side panel and phone sheet): focus the one on screen.
    const el = [...document.querySelectorAll(`[data-question-task="${itemId}"]`)].find(x => x.offsetParent);
    if (el) el.focus({ preventScroll: true });
  };

  window.openQuestionTask = function (partnerId, itemId) {
    const c = ac();
    const open = TB.readinessTask(c, partnerId, itemId);
    if (partnerId !== TBPartnerSpace.partnerId(c)) window.choosePartner(partnerId);
    window.openPartnerTab('tasks', open ? open.place : '');
    if (open && open.place === 'board') window.openBoardTask(open.task.id);
  };

  /** Orders and Team before the agreement: what opens them. */
  function lockedHtml() {
    return `<section class="card ps-locked">${tbIcon('lock', 22)}<h2>${safe(t('ps_locked_title'))}</h2><p class="muted">${safe(t('ps_locked_body'))}</p>
      <button type="button" class="btn" onclick="openPartnerTab('agreement')">${safe(t('ps_open_tab', { tab: t('ps_tab_agreement') }))}</button></section>`;
  }

  window.TBPartnerSpace = { PAGES, render, overviewHtml, lockedHtml, questionTaskHtml, addAllQuestionTasks, partnerId, isSigned, TABS };

  // After the agreement the follow-up results and tasks live in the notes and on the Task Board.
  const prevGo = window.go;
  window.go = function (page) {
    prevGo.apply(this, arguments);
    if (page !== 'followup' || !isSigned(ac())) return;
    const view = window.getFollowUpView();
    if (view === 'actions') open('tasks');
    else if (view === 'outcomes') open('meetings', 'notes');
  };

  // All pages of the workspace carry its name in the top bar.
  const prevTitle = window.pageTitle;
  window.pageTitle = p => prevTitle(PAGES.includes(p) ? 'partnership' : p);

  // The header follows every change of the pages below it.
  ['renderPartnership', 'renderFollowUp', 'showCommsTab'].forEach(name => {
    const prev = window[name];
    if (typeof prev !== 'function') return;
    window[name] = function () {
      const out = prev.apply(this, arguments);
      render();
      return out;
    };
  });
  const prevGuide = window.renderJourneyGuide;
  window.renderJourneyGuide = function () {
    const out = prevGuide.apply(this, arguments);
    render();
    return out;
  };
})();
