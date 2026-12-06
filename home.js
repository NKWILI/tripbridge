/* TripBridge — Home (Overview page): one next step, what needs attention, the shortlist, the journey.
 * Everything comes from the active Partnership Case; nothing is simulated.
 * Loads last; wraps window.render so Home refreshes whenever the app re-renders. */
(function () {
  const TB = window.TBCase;
  if (!TB || !window.TBJourney) return;

  const tt = (k, v) => (typeof window.t === 'function' ? window.t(k, v) : k);
  const esc = s => (typeof window.safe === 'function' ? window.safe(s)
    : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const allCompanies = () => (typeof companies !== 'undefined' ? companies : (window.companies || []));
  const companyById = id => allCompanies().find(x => Number(x.id) === Number(id));
  const guided = () => !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());

  function activeCase() {
    const s = window.state || {};
    if (!s.cases || !s.cases.length) return null;
    return s.cases.find(x => x.id === s.activeCaseId) || s.cases[0] || null;
  }

  function targetCountry(c) {
    if (TB.resolveCaseTradeContext) return TB.resolveCaseTradeContext(c).targetPartnerCountry;
    return c.targetCountry;
  }

  /** Shortlisted partners in the case's current direction (earlier-direction partners stay hidden). */
  function shortlist(c) {
    const target = targetCountry(c);
    const ids = Array.from(new Set((c.shortlistedPartners || []).map(Number).filter(Number.isFinite)));
    return ids.map(companyById).filter(co => co && (!target || co.country === target));
  }

  function readinessOf(c, id) {
    const pr = c.partnerReadiness && c.partnerReadiness[id];
    if (!pr || !TB.assessmentProgress) return null;
    const p = TB.assessmentProgress(pr);
    return p.applicable ? p : null;
  }

  /** Same mapping as Partner Discovery (workspace.js pdTypeLabel); unknown types are not shown untranslated. */
  const TYPE_KEYS = {
    'Distribution partner': 'pd_type_distribution', 'Manufacturing partner': 'pd_type_manufacturing', Buyer: 'pd_type_buyer',
    'Technology supplier': 'pd_type_technology', 'Commercial agent': 'pd_type_agent', 'Service partner': 'pd_type_service'
  };
  const typeLabel = type => (TYPE_KEYS[type] ? tt(TYPE_KEYS[type]) : '');

  function initials(name) {
    return String(name || '').replace(/^(PT|CV)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }

  // ---------- Needs your attention ----------
  function attentionItems(c, partners) {
    const items = [];
    partners.forEach(co => {
      const reqs = ((c.documentRequests || {})[co.id] || []);
      const by = s => reqs.filter(r => r.status === s).length;
      if (by('received')) items.push({ tone: 'ok', icon: '✓', title: tt('home_docs_received', { n: by('received') }), sub: co.name, act: `assessPartnerReadiness(${co.id})` });
      if (by('draft')) items.push({ tone: 'warn', icon: '!', title: tt('home_docs_draft', { n: by('draft') }), sub: co.name, act: `homeOpenComms(${co.id})` });
      if (by('requested')) items.push({ tone: 'wait', icon: '…', title: tt('home_docs_requested', { n: by('requested') }), sub: co.name, act: `homeOpenComms(${co.id})` });
      const r = readinessOf(c, co.id);
      if (r && (r.gapsIdentified || r.needsVerification) && !((c.documentRequests || {})[co.id] || []).length) {
        items.push({ tone: 'warn', icon: '!', title: tt('home_ready_open', { gaps: r.gapsIdentified, verify: r.needsVerification }), sub: co.name, act: `assessPartnerReadiness(${co.id})` });
      }
    });
    const meetings = ((window.state && window.state.meetings) || []).filter(m => TB.meetingBelongsToCase(m, c.id));
    meetings.forEach(m => {
      const st = String(m.status || '');
      if (!/^(Proposed|Requested|Confirmed)$/.test(st)) return;
      const co = companyById(m.companyId);
      items.push({
        tone: st === 'Confirmed' ? 'ok' : 'wait',
        icon: '◷',
        title: tt(st === 'Confirmed' ? 'home_meeting_confirmed' : 'home_meeting_proposed') + (co ? ' · ' + co.name : ''),
        sub: m.zonesLabel || [m.date, m.time].filter(Boolean).join(' '),
        act: co ? `homeOpenComms(${co.id})` : `go('meetings')`
      });
    });
    return items;
  }

  function attentionHtml(items) {
    if (!items.length) return `<p class="hm-empty">${esc(tt('home_attention_empty'))}</p>`;
    return `<ul class="hm-list">${items.map(i => `
      <li><button type="button" class="hm-row" onclick="${i.act}">
        <span class="hm-ico tone-${i.tone}" aria-hidden="true">${esc(i.icon)}</span>
        <span class="hm-row-text"><strong>${esc(i.title)}</strong>${i.sub ? `<span>${esc(i.sub)}</span>` : ''}</span>
        <span class="hm-row-go">${esc(tt('home_open'))}<span aria-hidden="true"> ›</span></span>
      </button></li>`).join('')}</ul>`;
  }

  // ---------- Shortlist ----------
  function shortlistHtml(c, partners) {
    if (!partners.length) {
      return `<div class="hm-empty-card"><p>${esc(tt('home_shortlist_empty'))}</p>
        <button type="button" class="btn small" onclick="go('partners')">${esc(tt('home_find_partners'))}</button></div>`;
    }
    return `<div class="hm-cards">${partners.map(co => {
      const r = readinessOf(c, co.id);
      const done = r && r.assessed >= r.applicable;
      const chip = !r || !r.assessed
        ? `<span class="hm-chip">${esc(tt('home_ready_none'))}</span>`
        : `<span class="hm-chip ${done ? 'is-done' : 'is-partial'}">${esc(done ? tt('home_ready_done') : tt('home_ready_progress', { done: r.assessed, total: r.applicable }))}</span>`;
      const meta = [typeLabel(co.type), co.city].filter(Boolean).join(' · ');
      return `<button type="button" class="hm-card" onclick="openCompany(${co.id})">
        <span class="hm-avatar" aria-hidden="true">${esc(initials(co.name))}</span>
        <span class="hm-card-text"><strong>${esc(co.name)}</strong>${meta ? `<span>${esc(meta)}</span>` : ''}${chip}</span>
      </button>`;
    }).join('')}</div>`;
  }

  // ---------- Journey ----------
  function journeyHtml(progress) {
    const total = progress.totalCount || (progress.steps || []).length || 8;
    const titleOf = id => tt({ setup: 'jg_step_setup', market: 'jg_step_market', trade: 'jg_step_trade', partners: 'jg_step_partners', readiness: 'jg_step_readiness', meetings: 'jg_step_comms', itinerary: 'jg_step_trip', followup: 'jg_step_followup' }[id] || id);
    return `<div class="hm-journey-head"><h2 class="hm-h2" id="hmJourney">${esc(tt('home_journey'))}</h2>
        <span class="hm-mono">${esc(tt('jg_done_of', { done: progress.completedCount || 0, total }))}</span></div>
      <ol class="hm-steps">${(progress.steps || []).map(s => {
        const cls = s.status === 'completed' ? 'is-done' : (s.isProgressCurrent ? 'is-now' : (s.status === 'optional' ? 'is-optional' : ''));
        const mark = s.status === 'completed' ? '✓' : String(s.index);
        return `<li><button type="button" class="hm-step ${cls}" onclick="goJourneyStep('${s.id}')"${s.isProgressCurrent ? ' aria-current="step"' : ''}>
          <span class="hm-dot" aria-hidden="true">${mark}</span><span>${esc(titleOf(s.id))}</span></button></li>`;
      }).join('')}</ol>`;
  }

  // ---------- Next step ----------
  function nextHtml(rec) {
    const stepId = rec.step && rec.step.id;
    const click = rec.mode === 'complete' && stepId === 'dashboard' ? `go('dashboard')` : `goJourneyStep('${stepId}')`;
    const title = rec.mode === 'complete' ? tt('jg_complete_title') : rec.title;
    const body = rec.mode === 'complete' ? (rec.nextBlurb || '') : (rec.need || rec.nextBlurb || '');
    const descKey = stepId ? ({ setup: 'jg_desc_setup', market: 'jg_desc_market', trade: 'jg_desc_trade', partners: 'jg_desc_partners', readiness: 'jg_desc_readiness', meetings: 'jg_desc_comms', itinerary: 'jg_desc_trip', followup: 'jg_desc_followup' }[stepId]) : '';
    const why = guided() && descKey ? tt(descKey + '_guided') : '';
    return `<section class="hm-next" aria-labelledby="hmNextTitle">
      <div class="hm-next-text">
        <p class="hm-eyebrow">${esc(tt('home_next_eyebrow'))}</p>
        <h2 id="hmNextTitle">${esc(title)}</h2>
        ${body ? `<p>${esc(body)}</p>` : ''}
        ${why && why !== descKey + '_guided' ? `<p><b>${esc(tt('home_why'))}</b> ${esc(why)}</p>` : ''}
      </div>
      <button type="button" class="hm-next-btn" onclick="${click}">${esc(rec.buttonLabel || title)} <span aria-hidden="true">→</span></button>
    </section>`;
  }

  function tipHtml(c) {
    const toId = targetCountry(c) === 'Indonesia';
    return `<section class="hm-tip" aria-labelledby="hmTip">
      <h2 id="hmTip">${esc(tt('home_tip_title'))}</h2>
      <p>${esc(tt(toId ? 'home_tip_to_id' : 'home_tip_to_de'))}</p>
      <p class="hm-tip-note">${esc(tt('home_tip_note'))}</p>
      <button type="button" class="hm-link" onclick="go('culture')">${esc(tt('home_tip_link'))} <span aria-hidden="true">›</span></button>
    </section>`;
  }

  function renderHome() {
    const page = document.getElementById('dashboard');
    if (!page) return;
    let node = document.getElementById('homeBoard');
    const c = activeCase();
    const ready = c && window.state && window.state.onboardingComplete;
    page.classList.toggle('has-home', !!ready);
    if (!ready) { if (node) node.innerHTML = ''; return; }
    if (!node) {
      node = document.createElement('div');
      node.id = 'homeBoard';
      node.className = 'hm';
      page.insertBefore(node, page.firstChild);
    }
    const rec = window.TBJourney.getRecommendation(window.TBJourney.buildProgress());
    const partners = shortlist(c);
    const items = attentionItems(c, partners);
    const isGuided = guided();
    const attention = isGuided && items.length
      ? `<details class="hm-more"><summary>${esc(tt('home_attention_more', { n: items.length }))}</summary>${attentionHtml(items)}</details>`
      : `<section aria-labelledby="hmAtt"><h2 class="hm-h2" id="hmAtt">${esc(tt('home_attention'))}${items.length ? ` <span class="hm-mono">${items.length}</span>` : ''}</h2>${attentionHtml(items)}</section>`;
    node.innerHTML = `
      <h1 class="hm-title">${esc(tt('home_title'))}</h1>
      <div class="hm-grid">
        <div class="hm-main">
          ${nextHtml(rec)}
          ${attention}
          <section aria-labelledby="hmShort">
            <div class="hm-sec-head"><h2 class="hm-h2" id="hmShort">${esc(tt('home_shortlist'))}${partners.length ? ` <span class="hm-mono">${partners.length}</span>` : ''}</h2>
              ${partners.length ? `<button type="button" class="hm-link" onclick="go('partners')">${esc(tt('home_all_partners'))}</button>` : ''}</div>
            ${shortlistHtml(c, partners)}
          </section>
        </div>
        <aside class="hm-side">
          <section class="hm-panel" aria-labelledby="hmJourney">${journeyHtml(rec.progress)}</section>
          ${tipHtml(c)}
        </aside>
      </div>`;
  }

  /** Open Communication on this partner's conversation (same path as picking it on the Communication page). */
  window.homeOpenComms = function (id) {
    go('meetings');
    if (typeof window.selectCommsPartner === 'function') window.selectCommsPartner(id);
  };

  const prevRender = window.render;
  if (typeof prevRender === 'function') {
    window.render = function () {
      const out = prevRender.apply(this, arguments);
      try { renderHome(); } catch (e) { console.error('home', e); }
      return out;
    };
  }
  window.renderHome = renderHome;
  renderHome();
})();
