/* PartPakt — Partnership Readiness v2 (paged compact + guided) */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;

  let readyAssessmentStage = 'screening';
  let readyPage = {};
  let readyStep = {};
  let readySelected = {};
  let readySentFlash = {};
  let readyLastPartnerId = null;

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function partnerCountry(companyId) {
    const co = (typeof companies !== 'undefined' ? companies : []).find(x => x.id === companyId || x.id === Number(companyId));
    if (co && co.country) return co.country;
    const c = ac();
    return c && c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia';
  }

  function partnerOpts(companyId) {
    const co = (typeof companies !== 'undefined' ? companies : []).find(x => x.id === companyId || x.id === Number(companyId));
    return TB.readinessOptsFor ? TB.readinessOptsFor(co, ac()) : { partnerType: (co && co.type) || '' };
  }

  function ensureReady(c, companyId) {
    const country = partnerCountry(companyId);
    const opts = partnerOpts(companyId);
    if (!c.partnerReadiness[companyId]) c.partnerReadiness[companyId] = TB.defaultPartnerReadiness(country, opts);
    else c.partnerReadiness[companyId] = TB.migratePartnerReadiness(c.partnerReadiness[companyId], country, opts);
    return c.partnerReadiness[companyId];
  }

  function isGuided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function profileRoleLabel(pr, partner) {
    if (pr.profile === 'supplier' || pr.profile === 'german_supplier') return t('pr_role_supplier');
    if (pr.profile === 'distributor' || pr.profile === 'german_distributor') return t('pr_role_distributor');
    if (pr.profile === 'buyer') return t('pr_role_buyer');
    return (partner && partner.type) || t('pr_role_partner');
  }

  function partnerSourceLabel(partner) {
    if (!partner) return '';
    if (partner.directory === 'research' || partner.fictional === false) return t('pr_source_research');
    return t('pr_source_demo');
  }

  function logisticsSectionTitle(pr) {
    if (pr.profile === 'supplier' || pr.profile === 'german_supplier') return t('rx_sec_logistics_mfr');
    return t('rx_sec_logistics');
  }

  function sectionTitle(secId, pr) {
    if (secId === 'logistics') return logisticsSectionTitle(pr);
    const key = 'rx_sec_' + secId;
    const tr = t(key);
    return tr === key ? (t('pr_sec_' + secId) || secId) : tr;
  }

  function sideKeyFor(pr) {
    return (TB.readinessSideKey && TB.readinessSideKey(pr)) || '';
  }

  function readyItemText(itemId, field, fallback, pr) {
    const side = sideKeyFor(pr);
    if (side) {
      const sideKey = 'pr_item_' + itemId + '_' + side + '_' + field;
      const sideTr = t(sideKey);
      if (sideTr !== sideKey) return sideTr;
    }
    const key = 'pr_item_' + itemId + '_' + field;
    const translated = t(key);
    return translated === key ? (fallback || '') : translated;
  }

  function metaField(meta, field) {
    if (!meta) return '';
    if (field === 'q') return meta.question || meta.hint || '';
    if (field === 'ask') return meta.evidenceAsk || '';
    return meta[field] || '';
  }

  function refBadge(itemId) {
    const map = {
      nib_kbli: 'NIB · KBLI',
      api_u: 'API-U',
      order_quantities: 'MOQ',
      payment_delivery: 'Incoterms',
      returns: 'RMA',
      handelsregister: 'HR',
      eori: 'EORI',
      vat_id: 'USt-IdNr.',
      iso_iatf: 'ISO/IATF',
      stp: 'STP'
    };
    return map[itemId] || '';
  }

  function selectedSet(partnerId) {
    const id = String(partnerId);
    if (!readySelected[id]) readySelected[id] = new Set();
    return readySelected[id];
  }

  function catalogFor(partnerId) {
    return TB.partnerReadinessCatalog(partnerCountry(partnerId), partnerOpts(partnerId));
  }

  function sourceOf(item, catalog) {
    const meta = (catalog || []).find(x => x.id === item.id) || item;
    return TB.answerSourceForItem(item.id, { category: meta.category || item.category });
  }

  function inStageItems(pr, catalog) {
    return (pr.items || []).filter(item => {
      if (item.category === 'post_appointment') return false;
      const meta = catalog.find(x => x.id === item.id) || item;
      if ((meta.category || item.category) === 'post_appointment') return false;
      if (TB.itemApplicable && !TB.itemApplicable(item) && TB.assessmentResponseFromItem(item) === 'not_applicable') {
        /* N/A items stay visible but are excluded from primary counters */
      }
      const stage = TB.assessmentStageForItem(item.id);
      return readyAssessmentStage === 'screening' ? stage === 'screening' : true;
    });
  }

  function countableItems(pr, catalog) {
    return inStageItems(pr, catalog).filter(i => !TB.itemApplicable || TB.itemApplicable(i));
  }

  function laterItems(pr, catalog) {
    return (pr.items || []).filter(item => {
      const meta = catalog.find(x => x.id === item.id) || item;
      return item.category === 'post_appointment' || meta.category === 'post_appointment';
    });
  }

  function laterCount(pr, catalog) {
    return laterItems(pr, catalog).length;
  }

  function stageCounts(pr) {
    const items = (pr.items || []).filter(i => i.category !== 'post_appointment');
    const screening = items.filter(i => TB.assessmentStageForItem(i.id) === 'screening').length;
    const full = items.length;
    return { screening, full };
  }

  function groupTitle(src) {
    if (src === 'research') return t('pr_group_research');
    if (src === 'check') return t('pr_group_check');
    if (src === 'partner') return t('pr_group_partner');
    if (src === 'later') return t('pr_group_later');
    return src;
  }

  function groupLead(src) {
    if (src === 'research') return t('pr_group_research_lead');
    if (src === 'check') return t('pr_group_check_lead');
    if (src === 'partner') return t('pr_group_partner_lead');
    if (src === 'later') return t('pr_group_later_lead');
    return '';
  }

  function pagesFor(pr, catalog) {
    const items = inStageItems(pr, catalog);
    const order = TB.ANSWER_SOURCE_ORDER || ['research', 'check', 'partner', 'later'];
    const pages = [];
    order.filter(src => src !== 'later').forEach(src => {
      const secItems = items.filter(i => sourceOf(i, catalog) === src);
      if (secItems.length) pages.push({ id: src, kind: 'source', items: secItems });
    });
    pages.push({ id: 'review', kind: 'review', items: [] });
    return pages;
  }

  function pluralize(baseKey, n, vars) {
    const one = t(baseKey + '_one', vars);
    if (n === 1 && one !== baseKey + '_one') return one;
    return t(baseKey, vars);
  }

  function guidedQueue(pr, catalog) {
    const items = inStageItems(pr, catalog);
    const order = TB.ANSWER_SOURCE_ORDER || ['research', 'check', 'partner', 'later'];
    const sorted = [];
    order.filter(src => src !== 'later').forEach(src => {
      items.filter(i => sourceOf(i, catalog) === src).forEach(i => sorted.push(i));
    });
    return sorted;
  }

  function openItems(pr, catalog) {
    return countableItems(pr, catalog).filter(i => {
      const r = TB.assessmentResponseFromItem(i);
      return r === 'missing' || r === 'needs_verification';
    });
  }

  function progressBits(pr, catalog) {
    const items = countableItems(pr, catalog);
    const assessed = items.filter(i => TB.assessmentResponseFromItem(i)).length;
    const gaps = items.filter(i => TB.assessmentResponseFromItem(i) === 'missing').length;
    const verify = items.filter(i => TB.assessmentResponseFromItem(i) === 'needs_verification').length;
    return { total: items.length, assessed, gaps, verify, pct: items.length ? Math.round(assessed / items.length * 100) : 0 };
  }

  function gapsVerifyText(prog) {
    if (prog.gaps && prog.verify) return t('rx_gaps_verify', { g: prog.gaps, v: prog.verify });
    if (prog.gaps) return pluralize('rx_gaps_only', prog.gaps, { g: prog.gaps, n: prog.gaps });
    if (prog.verify) return pluralize('rx_verify_only', prog.verify, { v: prog.verify, n: prog.verify });
    return '';
  }

  function ensureSelection(partnerId, pr, catalog) {
    const set = selectedSet(partnerId);
    openItems(pr, catalog).forEach(i => {
      if (!set._seeded) set.add(i.id);
    });
    set._seeded = true;
    openItems(pr, catalog).forEach(i => {
      if (!set.has(i.id) && !set._manual || set.has(i.id)) {
        /* keep existing; newly opened gaps auto-add below */
      }
    });
  }

  function autoSelectOpen(partnerId, pr, catalog) {
    const set = selectedSet(partnerId);
    openItems(pr, catalog).forEach(i => {
      if (!set._userToggled || !set._userToggled.has(i.id)) set.add(i.id);
    });
    // drop closed
    [...set].forEach(id => {
      if (typeof id !== 'string') return;
      const item = (pr.items || []).find(x => x.id === id);
      const r = item ? TB.assessmentResponseFromItem(item) : '';
      if (r !== 'missing' && r !== 'needs_verification') set.delete(id);
    });
  }

  function partnerInitials(partner) {
    if (partner.initials) return partner.initials;
    return String(partner.name || 'P').replace(' (FICTIONAL)', '').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }

  function displayName(partner) {
    return String(partner.name || '').replace(' (FICTIONAL)', '');
  }

  function localizedProduct(c) {
    const entries = TB.caseProductEntries ? TB.caseProductEntries(c).filter(p => p && (p.id || p.customLabel)) : [];
    if (entries.length > 1) {
      return entries.map(p => (p.custom || typeof productLabelL !== 'function')
        ? (p.customLabel || p.label || '')
        : productLabelL(p.id, p.label)).filter(Boolean).join(', ');
    }
    const primary = TB.primaryCaseProduct ? TB.primaryCaseProduct(c) : null;
    if (primary) {
      if (typeof productLabelL === 'function') return productLabelL(primary, primary.customLabel || primary.label || '');
      return primary.customLabel || primary.label || '';
    }
    return c.productDescription || '';
  }

  function localizedCountry(country) {
    if (!country) return '';
    return typeof countryLabel === 'function' ? countryLabel(country) : country;
  }

  /** Quick-check progress of one partner, read-only (no readiness record is created). */
  function quickProgress(c, co) {
    const catalog = TB.partnerReadinessCatalog(partnerCountry(co.id), partnerOpts(co.id))
      .filter(m => m.category !== 'post_appointment' && TB.assessmentStageForItem(m.id) === 'screening');
    const saved = c.partnerReadiness[co.id] || c.partnerReadiness[String(co.id)];
    const items = new Map(((saved && saved.items) || []).map(i => [i.id, i]));
    const done = catalog.filter(m => !!TB.assessmentResponseFromItem(items.get(m.id))).length;
    return { done, total: catalog.length };
  }

  /** One tab per shortlisted partner (current direction) — answers stay with each partner. */
  function renderPartnerSwitch(c, partner) {
    const list = shortlistedInDirection(c);
    if (!list.some(co => String(co.id) === String(partner.id))) list.unshift(partner);
    const tabs = list.map(co => {
      const on = String(co.id) === String(partner.id);
      const p = quickProgress(c, co);
      const name = displayName(co);
      return `<button type="button" class="rx-switch-btn${on ? ' on' : ''}${p.total && p.done === p.total ? ' is-done' : ''}" aria-pressed="${on}"
        aria-label="${safe(t('rx_switch_aria', { name, done: p.done, total: p.total }))}" onclick="readySwitchPartner(${co.id})">
        <span class="rx-switch-name">${safe(name)}</span><span class="rx-switch-count" aria-hidden="true">${p.done}/${p.total}</span></button>`;
    }).join('');
    const add = list.length < 3
      ? `<button type="button" class="rx-switch-add" onclick="go('partners')">+ ${safe(t('rx_switch_add'))}</button>`
      : '';
    return `<div class="rx-switch" role="group" aria-label="${safe(t('rx_switch_label'))}">
      <span class="rx-switch-label">${safe(t('rx_switch_label'))}</span>${tabs}${add}</div>`;
  }

  window.readySwitchPartner = function (companyId) {
    const c = ac();
    const co = companies.find(x => x.id === companyId || x.id === Number(companyId));
    if (!c || !co) return;
    c.selectedPartners = [co.id];
    ensureReady(c, co.id);
    touchCase(c); persist();
    window.renderPartnerReadiness();
    const btn = document.querySelector('.rx-switch-btn.on');
    if (btn) btn.focus();
  };

  function renderHeader(c, partner, pr, opts) {
    const product = localizedProduct(c);
    const country = localizedCountry(partner.country);
    const role = profileRoleLabel(pr, partner);
    const source = partnerSourceLabel(partner);
    const ours = c.companyName || t('mi_your_company');
    const banner = opts && opts.earlierDirection
      ? `<p class="rx-banner" role="status">${t('pr_earlier_direction')}</p>`
      : '';
    const meta = [product, role, country, source].filter(Boolean).join(' · ');
    return `${banner}${renderPartnerSwitch(c, partner)}<div class="rx-header">
      <div class="rx-badge" aria-hidden="true">${safe(partnerInitials(partner))}</div>
      <div style="flex:1;min-width:0">
        <h2 class="rx-h-name">${safe(ours)} → ${safe(displayName(partner))}</h2>
        <p class="rx-meta-line">${safe(meta)}</p>
        <p class="rx-disclaimer" style="margin-top:6px">${t('pr_legal_caveat')} ${t('rx_disclaimer')}</p>
        ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('partner_check', 'ex_lead_partner') : ''}
      </div>
    </div>`;
  }

  function renderStageSwitch(pr) {
    const counts = stageCounts(pr);
    return `<div class="rx-stage" role="group" aria-label="${t('rx_quick')}">
      <button type="button" aria-pressed="${readyAssessmentStage === 'screening'}" onclick="setReadyAssessmentStage('screening')">${t('rx_quick')} · ${counts.screening}</button>
      <button type="button" aria-pressed="${readyAssessmentStage === 'diligence'}" onclick="setReadyAssessmentStage('diligence')">${t('rx_full')} · ${counts.full}</button>
    </div>`;
  }

  function answerButtonsCompact(partnerId, item, pr) {
    const cur = TB.assessmentResponseFromItem(item);
    const opts = [
      ['confirmed', t('rx_ans_yes'), t('pr_resp_confirmed')],
      ['missing', t('rx_ans_gap'), t('pr_resp_missing')],
      ['needs_verification', t('rx_ans_verify'), t('pr_resp_needs')],
      ['not_applicable', t('rx_ans_na'), t('pr_resp_na')]
    ];
    const title = readyItemText(item.id, 'title', item.title || item.id, pr);
    return `<div class="rx-ans" role="group" aria-label="${safe(t('rx_answer_for', { title }))}">
      ${opts.map(([v, short, full]) =>
        `<button type="button" data-v="${v}" aria-pressed="${cur === v ? 'true' : 'false'}" title="${safe(full)}"
          onclick="setAssessmentResponse(${partnerId},'${item.id}','${v}')">${short}</button>`
      ).join('')}
    </div>`;
  }

  function answerButtonsGuided(partnerId, item, pr) {
    const cur = TB.assessmentResponseFromItem(item);
    const opts = [
      ['confirmed', t('rx_g_yes'), t('pr_resp_confirmed')],
      ['missing', t('rx_g_gap'), t('pr_resp_missing')],
      ['needs_verification', t('rx_g_verify'), t('pr_resp_needs')],
      ['not_applicable', t('rx_g_na'), t('pr_resp_na')]
    ];
    const title = readyItemText(item.id, 'title', item.title || item.id, pr);
    return `<div class="rx-g-ans" role="group" aria-label="${safe(t('rx_answer_for', { title }))}">
      ${opts.map(([v, lab, sub]) =>
        `<button type="button" data-v="${v}" aria-pressed="${cur === v ? 'true' : 'false'}"
          onclick="setAssessmentResponse(${partnerId},'${item.id}','${v}')"><strong>${lab}</strong><span>${sub}</span></button>`
      ).join('')}
    </div>`;
  }

  function evidenceValue(item) {
    const v = (item.notes && String(item.notes).trim()) || (item.evidenceNote && String(item.evidenceNote).trim()) || '';
    // case-engine.js stores this English default when "Yes" is chosen; show it in the UI language.
    return v === 'Self-reported / Not independently verified' ? t('rx_self_reported_default') : v;
  }

  /** Status of the paper behind this question in the document list. */
  function docChip(c, partnerId, itemId) {
    return window.TBDocList ? window.TBDocList.chipHtml(c, partnerId, 'ready', itemId) : '';
  }

  function noteBlock(partnerId, item, guided) {
    const cur = TB.assessmentResponseFromItem(item);
    if (cur !== 'missing' && cur !== 'needs_verification' && cur !== 'confirmed') return '';
    return `<div class="rx-note">
      <label for="rx-note-${safe(item.id)}">${t('pr_evidence_or_note')}</label>
      <textarea id="rx-note-${safe(item.id)}" rows="2" aria-label="${t('pr_evidence_or_note')}"
        onchange="setPartnerReadyItemNotes(${partnerId},'${item.id}',this.value)"
        placeholder="${t('pr_evidence_or_note_ph')}">${safe(evidenceValue(item))}</textarea>
    </div>`;
  }

  function askInline(partner, item, meta, pr, source) {
    const cur = TB.assessmentResponseFromItem(item);
    // Hide once answered Yes/N/A. Partner questions stay visible until then;
    // research/check only after Gap/Verify (including requested → needs_verification).
    if (cur === 'confirmed' || cur === 'not_applicable') return '';
    if (source !== 'partner' && !cur) return '';
    const ask = readyItemText(item.id, 'ask', metaField(meta, 'ask'), pr) || metaField(meta, 'ask');
    if (!ask) return '';
    return `<div class="rx-ask">
      <p class="rx-ask-text"><strong>${t('pr_recommended')}:</strong> ${safe(ask)}</p>
      <button type="button" class="btn small" onclick="requestPartnerDoc(${partner.id},'${item.id}')">${t('pr_prepare_request')}</button>
    </div>`;
  }

  /** Directory answers built in the UI language; other items fall back to the engine text. */
  function localizedPrefill(partner, c, itemId) {
    const name = displayName(partner);
    if (itemId === 'company_identity') {
      const type = typeof pdTypeLabel === 'function' ? pdTypeLabel(partner.type) : partner.type;
      return { text: [name, partner.city, localizedCountry(partner.country), type].filter(Boolean).join(' · ') };
    }
    if (itemId === 'product_match' && typeof partnerCoverageChipsHtml === 'function') {
      const chips = partnerCoverageChipsHtml(partner, c);
      if (chips) return { html: chips, text: partner.productCoverageNote ? String(partner.productCoverageNote) : '' };
    }
    if (itemId === 'coverage') {
      const markets = (Array.isArray(partner.markets) ? partner.markets : []).filter(Boolean);
      const listed = markets.length ? markets.join(', ') : [partner.city, localizedCountry(partner.country)].filter(Boolean).join(', ');
      const place = [c && c.targetCity && c.targetCity !== 'all' ? c.targetCity : '', localizedCountry(c && c.targetCountry)].filter(Boolean).join(', ');
      return { text: [listed, place ? t('rx_case_focus', { place }) : ''].filter(Boolean).join(' · ') };
    }
    return null;
  }

  function researchPrefill(partner, item, c) {
    const loc = localizedPrefill(partner, c, item.id);
    if (loc) {
      if (!loc.html && !loc.text) return `<p class="rx-dir">${t('pr_dir_confirm')}</p>`;
      return `<div class="rx-dir"><span class="rx-dir-label">${t('pr_dir_confirm')}</span>${loc.html || ''}${loc.text ? `<p>${safe(loc.text)}</p>` : ''}</div>`;
    }
    const text = TB.directoryPrefill ? TB.directoryPrefill(partner, c, item.id) : '';
    if (!text) return `<p class="rx-dir">${t('pr_dir_confirm')}</p>`;
    return `<div class="rx-dir"><span class="rx-dir-label">${t('pr_dir_confirm')}</span><p>${safe(text)}</p></div>`;
  }

  function checkLinksBlock(item, meta, pr) {
    // Registry links live in the Resource library (resources.js).
    const ask = readyItemText(item.id, 'ask', metaField(meta, 'ask'), pr) || metaField(meta, 'ask');
    return ask ? `<div class="rx-check-links"><p class="rx-ask-text">${safe(ask)}</p></div>` : '';
  }

  function renderReadyItem(partner, item, meta, pr, c, source) {
    const title = readyItemText(item.id, 'title', (meta && meta.title) || item.id, pr);
    const question = readyItemText(item.id, 'q', metaField(meta, 'q'), pr);
    const badge = refBadge(item.id);
    const src = source || sourceOf(item, [meta || item]);
    const extras = src === 'research' ? researchPrefill(partner, item, c)
      : src === 'check' ? checkLinksBlock(item, meta, pr)
        : '';
    if (src === 'later') {
      return `<div class="rx-row rx-row-later" data-item="${safe(item.id)}">
        <div>
          <p class="rx-row-title">${safe(title)}${badge ? `<span class="rx-ref">${safe(badge)}</span>` : ''}</p>
          <p class="rx-row-q">${safe(question)}</p>
        </div>
        <span class="rx-muted">${t('pr_group_later')}</span>
      </div>`;
    }
    return `<div class="rx-row" data-item="${safe(item.id)}">
      <div>
        <p class="rx-row-title">${safe(title)}${badge ? `<span class="rx-ref">${safe(badge)}</span>` : ''}</p>
        <p class="rx-row-q">${safe(question)}</p>
        ${extras}
        ${askInline(partner, item, meta, pr, src)}
        ${docChip(c, partner.id, item.id)}
        ${noteBlock(partner.id, item, false)}
      </div>
      ${answerButtonsCompact(partner.id, item, pr)}
    </div>`;
  }

  function laterSectionHtml(partner, pr, catalog, c) {
    if (readyAssessmentStage !== 'diligence') return '';
    const later = laterItems(pr, catalog);
    if (!later.length) return '';
    return `<h3 class="rx-later-heading">${t('pr_group_later')}</h3>
      ${later.map(item => renderReadyItem(partner, item, catalog.find(x => x.id === item.id) || item, pr, c, 'later')).join('')}`;
  }

  function groupLeadHtml(src, partner) {
    const lead = groupLead(src);
    if (!lead) return '';
    if (src === 'research') {
      return `<div class="rx-research-lead">
        <p>${safe(lead)}</p>
        <button type="button" class="btn small outline" onclick="openCompany(${partner.id})">${t('view_entreprise')}</button>
      </div>`;
    }
    return `<p class="rx-group-lead">${safe(lead)}</p>`;
  }

  function whyText(itemId, meta, pr) {
    const key = 'rx_why_' + itemId;
    const custom = t(key);
    if (custom !== key) return custom;
    return readyItemText(itemId, 'hint', (meta && meta.hint) || '', pr);
  }

  function messagePreview(partnerId, pr, catalog) {
    const lang = (typeof currentLang === 'function' ? currentLang() : (window.state && window.state.lang)) || 'en';
    const openKey = lang === 'de' ? 'rx_msg_open_de' : lang === 'id' ? 'rx_msg_open_id' : 'rx_msg_open_en';
    const closeKey = lang === 'de' ? 'rx_msg_close_de' : lang === 'id' ? 'rx_msg_close_id' : 'rx_msg_close_en';
    const set = selectedSet(partnerId);
    const bullets = openItems(pr, catalog).filter(i => set.has(i.id)).map(i => {
      const meta = catalog.find(x => x.id === i.id) || i;
      const ask = evidenceValue(i) || readyItemText(i.id, 'ask', meta.evidenceAsk || '', pr) || meta.evidenceAsk || readyItemText(i.id, 'title', i.id, pr);
      return '• ' + ask;
    });
    return t(openKey) + (bullets.length ? bullets.join('\n') + '\n' : '• —\n') + t(closeKey);
  }

  function renderOpenList(partnerId, pr, catalog) {
    const open = openItems(pr, catalog);
    const set = selectedSet(partnerId);
    if (!open.length) return `<p class="rx-muted">${t('rx_no_open')}</p>`;
    return `<div class="rx-open">${open.map(i => {
      const meta = catalog.find(x => x.id === i.id) || i;
      const title = readyItemText(i.id, 'title', meta.title || i.id, pr);
      const resp = TB.assessmentResponseFromItem(i);
      const sec = groupTitle(sourceOf(i, catalog));
      const on = set.has(i.id);
      const note = evidenceValue(i);
      return `<div class="rx-open-item" data-open="${safe(i.id)}">
        <div style="flex:1;min-width:0">
          <strong>${safe(title)}</strong>
          <div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="rx-pill ${resp === 'missing' ? 'rx-pill-gap' : 'rx-pill-ver'}">${resp === 'missing' ? t('rx_ans_gap') : t('rx_ans_verify')}</span>
            <span class="rx-muted">${safe(sec)}</span>
          </div>
          ${note ? `<p class="rx-muted" style="margin:6px 0 0">${safe(note)}</p>` : ''}
          ${typeof window.tbReadinessLessonChip === 'function' ? window.tbReadinessLessonChip(i.id, partnerId, pr.side) : ''}
        </div>
        <div class="rx-open-acts">
          <button type="button" class="rx-toggle ${on ? 'on' : ''}" onclick="toggleReadyRequestSelect(${partnerId},'${i.id}')">${on ? t('rx_in_request') : t('rx_add_request')}</button>
          ${window.TBPartnerSpace ? window.TBPartnerSpace.questionTaskHtml(partnerId, i.id) : ''}
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  /**
   * Next-step buttons once questions are answered, shared by both views.
   * Open questions → send them; none open → say so and offer the next real step.
   */
  function nextStepActions(partnerId, pr, catalog) {
    const nSel = [...selectedSet(partnerId)].filter(id => typeof id === 'string').length;
    const nOpen = openItems(pr, catalog).length;
    const sent = !!readySentFlash[String(partnerId)];
    const diligenceLeft = readyAssessmentStage === 'screening'
      ? (pr.items || []).filter(i => i.category !== 'post_appointment' && TB.assessmentStageForItem(i.id) !== 'screening').length
      : 0;
    const connect = typeof window.partnerConnectStatus === 'function' ? window.partnerConnectStatus(partnerId) : null;
    const connected = !!(connect && connect.status === 'accepted');
    const connectBtn = primary => (typeof window.partnerConnectActionHtml === 'function'
      ? window.partnerConnectActionHtml(partnerId, { className: `btn${primary ? '' : ' outline'}`, acceptedKey: 'rx_go_comms' })
      : '');
    const commsBtn = primary => connected
      ? `<button type="button" class="btn${primary ? '' : ' outline'}" onclick="continueToCommunication(${partnerId})">${t('rx_go_comms')}</button>`
      : connectBtn(primary);
    const fullBtn = primary => diligenceLeft
      ? `<button type="button" class="btn${primary ? '' : ' outline'}" onclick="readyContinueDiligence(${partnerId})">${t('rx_continue_full', { n: diligenceLeft })}</button>`
      : '';
    if (sent) return `<div class="rx-success">${t('rx_send_ok')}</div>${commsBtn(true)}${fullBtn(false)}`;
    // Nothing open: say so; next is the full check, else connect / Partner Workspace.
    if (!nOpen) return `<p class="rx-nothing">${t('rx_nothing_to_send')}</p>${fullBtn(true)}${commsBtn(!diligenceLeft)}`;
    const sendLabel = nSel === 1 ? t('rx_send_one') : t('rx_send', { n: nSel });
    return `<button type="button" class="btn rx-send" ${nSel ? '' : 'disabled'} onclick="sendReadyCombinedRequest(${partnerId})">${nSel ? sendLabel : t('rx_send_disabled')}</button>${fullBtn(false)}${connected ? '' : connectBtn(false)}`;
  }

  function renderReviewPage(partnerId, pr, catalog, prog) {
    const set = selectedSet(partnerId);
    const nSel = [...set].filter(id => typeof id === 'string').length;
    const later = laterCount(pr, catalog);
    const open = openItems(pr, catalog);
    const sent = !!readySentFlash[String(partnerId)];
    const leadHtml = open.length
      ? `<p class="rx-disclaimer">${t('rx_review_lead', { a: prog.assessed, b: prog.total })}</p>${renderOpenList(partnerId, pr, catalog)}`
      : `<p class="rx-muted">${t('rx_no_open')}</p>`;
    return `<div class="rx-card" data-rx-page="review">
      <div class="rx-card-head"><h2>${t('rx_review_title')}</h2></div>
      ${leadHtml}
      ${later ? `<p class="rx-muted">${pluralize('rx_later_hidden', later, { n: later })}</p>` : ''}
      <div class="rx-next-actions">${nextStepActions(partnerId, pr, catalog)}</div>
      <div class="rx-foot">
        <button type="button" class="btn outline" onclick="readyGoPage(${partnerId},-1)">${t('rx_back')}</button>
      </div>
    </div>`;
  }

  function pageName(page, pr) {
    if (!page) return '';
    if (page.kind === 'review') return t('rx_review_title');
    if (page.kind === 'source') return groupTitle(page.id);
    return sectionTitle(page.id, pr);
  }

  function renderCompactPage(partner, pr, catalog, pages, pageIdx, prog, c) {
    const page = pages[pageIdx];
    if (!page) return '';
    if (page.kind === 'review') return renderReviewPage(partner.id, pr, catalog, prog);
    const title = pageName(page, pr);
    const unanswered = page.items.filter(i => !TB.assessmentResponseFromItem(i)).length;
    const next = pages[pageIdx + 1];
    const nextLabel = next
      ? (next.kind === 'review' ? t('rx_next_review') : t('rx_next', { name: pageName(next, pr) }))
      : t('rx_next_review');
    const laterHtml = page.id === 'partner' ? laterSectionHtml(partner, pr, catalog, c) : '';
    return `<div class="rx-card" data-rx-page="${safe(page.id)}">
      <div class="rx-card-head">
        <h2>${safe(title)}</h2>
        <span class="rx-mono">${t('rx_page_of', { n: pageIdx + 1, total: pages.length })}</span>
      </div>
      ${page.kind === 'source' ? groupLeadHtml(page.id, partner) : ''}
      ${page.items.map(item => renderReadyItem(partner, item, catalog.find(x => x.id === item.id) || item, pr, c, page.id)).join('')}
      ${laterHtml}
      <div class="rx-card-tools rx-card-tools-end">
        <p class="rx-saved">${t('rx_saved_auto')}</p>
        ${unanswered ? `<button type="button" class="rx-linkbtn" onclick="readyMarkRestNa(${partner.id})">${t('rx_mark_rest_na')}</button>` : ''}
      </div>
      <div class="rx-foot">
        <button type="button" class="btn outline" ${pageIdx === 0 ? 'disabled' : ''} onclick="readyGoPage(${partner.id},-1)">${t('rx_back')}</button>
        <button type="button" class="btn" onclick="readyGoPage(${partner.id},1)">${nextLabel}</button>
      </div>
    </div>`;
  }

  function renderSideNav(partnerId, pr, pages, pageIdx, prog) {
    return `<aside class="rx-side">
      <p class="rx-prog-label" data-rx="prog-label">${t('rx_checked', { a: prog.assessed, b: prog.total })}</p>
      <p class="rx-prog-meta" data-rx="prog-meta">${safe(gapsVerifyText(prog) || t('rx_gaps_verify', { g: 0, v: 0 }))}</p>
      <p class="rx-disclaimer" style="margin:0 0 8px">${t('pr_not_assessed_counter')}</p>
      <div class="rx-bar" aria-hidden="true"><i data-rx="prog-bar" style="width:${prog.pct}%"></i></div>
      <ol class="rx-nav">
        ${pages.map((p, i) => {
          const done = p.kind === 'review'
            ? false
            : p.items.every(it => TB.assessmentResponseFromItem(it));
          const openN = openItems(pr, catalogFor(partnerId)).length;
          const count = p.kind === 'review'
            ? pluralize('rx_open_count', openN, { n: openN })
            : `${p.items.filter(it => TB.assessmentResponseFromItem(it)).length}/${p.items.filter(it => !TB.itemApplicable || TB.itemApplicable(it) || TB.assessmentResponseFromItem(it)).length}`;
          const name = pageName(p, pr);
          return `<li><button type="button" ${i === pageIdx ? 'aria-current="page"' : ''} class="${done ? 'is-done' : ''}"
            onclick="readySetPage(${partnerId},${i})">
            <span class="rx-nav-num">${done ? '✓' : (i + 1)}</span>
            <span>${safe(name)}</span>
            <span class="rx-nav-count" data-rx-nav-count="${i}">${count}</span>
          </button></li>`;
        }).join('')}
      </ol>
    </aside>`;
  }

  function renderMobileTop(partner, pages, pageIdx, prog) {
    const extraBits = gapsVerifyText(prog);
    const extra = extraBits ? ` · ${extraBits}` : '';
    return `<div class="rx-mobile-top">
      <div class="rx-m-head">
        <button type="button" class="rx-m-back" aria-label="${t('rx_back')}" onclick="readyGoPage(${partner.id},-1)">‹</button>
        <strong style="flex:1">${safe(displayName(partner))}</strong>
      </div>
      <p class="rx-muted" style="margin:0 0 4px" data-rx="mobile-meta">${t('rx_mobile_meta', { a: prog.assessed, b: prog.total, extra })}</p>
      <div class="rx-seg" role="tablist">${pages.map((p, i) => {
        const done = p.kind !== 'review' && p.items && p.items.every(it => TB.assessmentResponseFromItem(it));
        return `<button type="button" ${i === pageIdx ? 'aria-current="page"' : ''} class="${done ? 'is-done' : ''}"
          aria-label="${safe(pageName(p, ensureReady(ac(), partner.id)))}"
          onclick="readySetPage(${partner.id},${i})"></button>`;
      }).join('')}</div>
    </div>`;
  }

  function renderBottomBar(partnerId, pages, pageIdx, guided, stepIdx, queue) {
    if (guided) {
      const nOpen = openItems(ensureReady(ac(), partnerId), catalogFor(partnerId)).length;
      const last = stepIdx >= queue.length - 1;
      return `<div class="rx-bottom">
        <button type="button" class="rx-pill-link" onclick="readyOpenSheet(${partnerId})">${pluralize('rx_partner_qs_pill', nOpen, { n: nOpen })}</button>
        <div class="rx-bottom-row">
          <button type="button" class="btn outline" onclick="readyGuidedStep(${partnerId},-1)">${t('rx_back')}</button>
          <button type="button" class="btn" onclick="readyGuidedStep(${partnerId},1)">${last ? t('rx_review_msg') : t('rx_next_q')}</button>
        </div>
      </div>`;
    }
    const page = pages[pageIdx];
    const next = pages[pageIdx + 1];
    let primary = t('rx_next_review');
    if (page && page.kind === 'review') {
      const nSel = [...selectedSet(partnerId)].filter(id => typeof id === 'string').length;
      primary = readySentFlash[String(partnerId)] ? t('rx_sent') : (nSel === 1 ? t('rx_send_one') : t('rx_send', { n: nSel || 0 }));
      return `<div class="rx-bottom"><div class="rx-bottom-row">
        <button type="button" class="btn outline" onclick="readyGoPage(${partnerId},-1)">${t('rx_back')}</button>
        <button type="button" class="btn" ${nSel ? '' : 'disabled'} onclick="sendReadyCombinedRequest(${partnerId})">${primary}</button>
      </div></div>`;
    }
    if (next && next.kind !== 'review') primary = t('rx_next', { name: pageName(next, ensureReady(ac(), partnerId)) });
    else primary = t('rx_next_review');
    return `<div class="rx-bottom"><div class="rx-bottom-row">
      <button type="button" class="btn outline" ${pageIdx === 0 ? 'disabled' : ''} onclick="readyGoPage(${partnerId},-1)">${t('rx_back')}</button>
      <button type="button" class="btn" onclick="readyGoPage(${partnerId},1)">${primary}</button>
    </div></div>`;
  }

  function renderGuided(c, partner, pr, catalog, headerOpts) {
    const queue = guidedQueue(pr, catalog);
    const pid = String(partner.id);
    if (readyStep[pid] == null) readyStep[pid] = 0;
    if (readyStep[pid] > queue.length) readyStep[pid] = queue.length;
    const step = readyStep[pid];
    const prog = progressBits(pr, catalog);
    autoSelectOpen(partner.id, pr, catalog);

    // After last question: choice / review panel
    if (step >= queue.length) {
      const diligenceLeft = (pr.items || []).filter(i => i.category !== 'post_appointment' && TB.assessmentStageForItem(i.id) !== 'screening').length;
      const right = `<aside class="rx-side rx-g-right">
        <h3 style="margin:0 0 8px;font-size:14px">${t('rx_partner_qs', { n: openItems(pr, catalog).length })}</h3>
        ${renderOpenList(partner.id, pr, catalog)}
        <p class="rx-muted" style="margin:10px 0 6px">${t('rx_msg_preview')}</p>
        <div class="rx-preview">${safe(messagePreview(partner.id, pr, catalog))}</div>
        ${openItems(pr, catalog).length && !readySentFlash[pid]
          ? `<button type="button" class="btn" style="width:100%;margin-top:10px;min-height:48px" onclick="sendReadyCombinedRequest(${partner.id})">${t('rx_send_msg')}</button>`
          : `<button type="button" class="btn" style="width:100%;margin-top:10px;min-height:48px" disabled aria-disabled="true">${t('rx_send_msg')}</button>
             ${readySentFlash[pid] ? `<p class="rx-muted" style="margin:8px 0 0">${t('rx_send_ok')}</p>` : ''}`}
      </aside>`;
      return `${renderHeader(c, partner, pr, headerOpts)}${renderStageSwitch(pr)}
        <div class="rx-g-layout">
          <aside class="rx-side rx-g-side">${guidedTopicList(partner.id, pr, catalog, queue)}</aside>
          <div class="rx-card">
            <h2 class="rx-g-q">${t(readyAssessmentStage === 'screening' ? 'rx_quick_done_title' : 'rx_full_done_title')}</h2>
            <div class="rx-next-actions">${nextStepActions(partner.id, pr, catalog)}</div>
            <p class="rx-saved">${t('rx_saved_auto')}</p>
          </div>
          ${right}
        </div>
        ${renderMobileTop(partner, queue.map((q, i) => ({ id: q.id, kind: 'q', items: [q] })).concat([{ id: 'review', kind: 'review', items: [] }]), Math.min(step, queue.length), prog)}
        ${renderBottomBar(partner.id, [], 0, true, step, queue)}
        ${renderSheet(partner.id, pr, catalog)}`;
    }

    const item = queue[step];
    const meta = catalog.find(x => x.id === item.id) || item;
    const question = readyItemText(item.id, 'q', meta.question || meta.hint || '', pr);
    const title = readyItemText(item.id, 'title', meta.title || item.id, pr);
    const why = whyText(item.id, meta, pr);
    const src = sourceOf(item, catalog);
    const extras = src === 'research' ? researchPrefill(partner, item, c)
      : src === 'check' ? checkLinksBlock(item, meta, pr)
        : '';

    const right = `<aside class="rx-side rx-g-right">
      <h3 style="margin:0 0 8px;font-size:14px" data-rx="open-count">${t('rx_partner_qs', { n: openItems(pr, catalog).length })}</h3>
      ${renderOpenList(partner.id, pr, catalog)}
      <p class="rx-muted" style="margin:10px 0 6px">${t('rx_msg_preview')}</p>
      <div class="rx-preview" data-rx="preview">${safe(messagePreview(partner.id, pr, catalog))}</div>
      <button type="button" class="btn" style="width:100%;margin-top:10px;min-height:48px" onclick="sendReadyCombinedRequest(${partner.id})">${t('rx_send_msg')}</button>
    </aside>`;

    return `${renderHeader(c, partner, pr, headerOpts)}${renderStageSwitch(pr)}
      <div class="rx-g-layout">
        <aside class="rx-side rx-g-side">${guidedTopicList(partner.id, pr, catalog, queue, step)}</aside>
        <div class="rx-card" data-item="${safe(item.id)}">
          <p class="rx-mono rx-muted" style="margin:0 0 8px">${safe(groupTitle(src))} · ${t('rx_q_of', { n: step + 1, total: queue.length })}</p>
          <h2 class="rx-g-q" tabindex="-1" id="rxGuidedHeading">${safe(question)}</h2>
          <p class="rx-g-title">${safe(title)}</p>
          ${why ? `<div class="rx-why"><strong>${t('rx_why')}</strong>${safe(why)}</div>` : ''}
          ${extras}
          ${answerButtonsGuided(partner.id, item, pr)}
          ${askInline(partner, item, meta, pr, src)}
          ${docChip(c, partner.id, item.id)}
          ${noteBlock(partner.id, item, true)}
          <p class="rx-saved">${t('rx_saved_auto')}</p>
          <div class="rx-foot">
            <button type="button" class="btn outline" ${step === 0 ? 'disabled' : ''} onclick="readyGuidedStep(${partner.id},-1)">${t('rx_back')}</button>
            <button type="button" class="btn" onclick="readyGuidedStep(${partner.id},1)">${step >= queue.length - 1 ? t('rx_finish_quick') : t('rx_next_q')}</button>
          </div>
        </div>
        ${right}
      </div>
      ${renderMobileTop(partner, queue.map(q => ({ id: q.id, kind: 'q', items: [q] })), step, prog)}
      ${renderBottomBar(partner.id, [], 0, true, step, queue)}
      ${renderSheet(partner.id, pr, catalog)}`;
  }

  function guidedTopicList(partnerId, pr, catalog, queue, step) {
    const bySrc = {};
    queue.forEach((item, idx) => {
      const sid = sourceOf(item, catalog);
      if (!bySrc[sid]) bySrc[sid] = [];
      bySrc[sid].push({ item, idx });
    });
    const order = (TB.ANSWER_SOURCE_ORDER || ['research', 'check', 'partner']).filter(s => s !== 'later');
    const shown = order.filter(sid => (bySrc[sid] || []).length);
    const topics = shown.map((sid, i) => {
      const rows = bySrc[sid];
      const done = rows.every(r => TB.assessmentResponseFromItem(r.item));
      const current = step != null && rows.some(r => r.idx === step);
      return `<li><button type="button" class="${done ? 'is-done' : ''}" ${current ? 'aria-current="page"' : ''}
          onclick="readyJumpGuided(${partnerId},${rows[0].idx})">
          <span class="rx-nav-num">${done ? '✓' : (i + 1)}</span>
          <span>${safe(groupTitle(sid))}</span>
          <span class="rx-nav-count">${rows.filter(r => TB.assessmentResponseFromItem(r.item)).length}/${rows.length}</span>
        </button></li>`;
    }).join('');
    return `<p class="rx-prog-label">${t('rx_checked', { a: progressBits(pr, catalog).assessed, b: progressBits(pr, catalog).total })}</p>
      <p class="rx-disclaimer" style="margin:0 0 8px">${t('pr_not_assessed_counter')}</p>
      <ol class="rx-nav">${topics}</ol>`;
  }

  function renderSheet(partnerId, pr, catalog) {
    return `<div class="rx-sheet" id="rxSheet" onclick="if(event.target===this)readyCloseSheet()">
      <div class="rx-sheet-panel" role="dialog" aria-label="${t('rx_msg_preview')}">
        <div class="split" style="margin-bottom:10px"><strong>${t('rx_partner_qs', { n: openItems(pr, catalog).length })}</strong>
          <button type="button" class="rx-linkbtn" onclick="readyCloseSheet()">${t('rx_sheet_close')}</button></div>
        ${renderOpenList(partnerId, pr, catalog)}
        <p class="rx-muted">${t('rx_msg_preview')}</p>
        <div class="rx-preview">${safe(messagePreview(partnerId, pr, catalog))}</div>
        <button type="button" class="btn" style="width:100%;margin-top:12px;min-height:48px" onclick="sendReadyCombinedRequest(${partnerId});readyCloseSheet()">${t('rx_send_msg')}</button>
      </div>
    </div>`;
  }

  function renderCompact(c, partner, pr, catalog, headerOpts) {
    const pages = pagesFor(pr, catalog);
    const pid = String(partner.id);
    if (readyPage[pid] == null) readyPage[pid] = 0;
    if (readyPage[pid] >= pages.length) readyPage[pid] = pages.length - 1;
    if (readyPage[pid] < 0) readyPage[pid] = 0;
    const pageIdx = readyPage[pid];
    const prog = progressBits(pr, catalog);
    autoSelectOpen(partner.id, pr, catalog);
    return `${renderHeader(c, partner, pr, headerOpts)}${renderStageSwitch(pr)}
      ${renderMobileTop(partner, pages, pageIdx, prog)}
      <div class="rx-layout">
        ${renderSideNav(partner.id, pr, pages, pageIdx, prog)}
        <div data-rx="main">${renderCompactPage(partner, pr, catalog, pages, pageIdx, prog, c)}</div>
      </div>
      ${renderBottomBar(partner.id, pages, pageIdx, false, 0, [])}`;
  }

  function syncPageHead() {
    const sec = byId('readiness');
    if (sec) sec.classList.add('rx-on');
    if (byId('readinessTitle')) byId('readinessTitle').textContent = t('title_readiness');
    if (byId('readinessDesc')) byId('readinessDesc').textContent = '';
    if (byId('readyCaseStrip')) byId('readyCaseStrip').innerHTML = '';
  }

  function targetPartnerCountry(c) {
    if (TB.resolveCaseTradeContext) return TB.resolveCaseTradeContext(c).targetPartnerCountry;
    return c.targetCountry;
  }

  function shortlistedInDirection(c) {
    const target = targetPartnerCountry(c);
    const ids = Array.from(new Set([...(c.shortlistedPartners || [])].map(Number).filter(Number.isFinite)));
    return ids
      .map(id => companies.find(x => x.id === id || x.id === Number(id)))
      .filter(co => co && (!target || co.country === target));
  }

  function resolveReadinessPartner(c) {
    const target = targetPartnerCountry(c);
    const raw = c.selectedPartners && c.selectedPartners[0];
    const selected = raw != null
      ? companies.find(x => x.id === raw || x.id === Number(raw) || String(x.id) === String(raw))
      : null;
    const inDirection = shortlistedInDirection(c);
    if (selected && (!target || selected.country === target)) {
      return { partner: selected, earlierDirection: false, emptyDirection: false };
    }
    if (selected && target && selected.country !== target) {
      if (inDirection.length) {
        return { partner: inDirection[0], earlierDirection: false, emptyDirection: false, switchTo: inDirection[0].id };
      }
      return { partner: selected, earlierDirection: true, emptyDirection: false };
    }
    if (inDirection.length === 1) {
      return { partner: inDirection[0], earlierDirection: false, emptyDirection: false, switchTo: inDirection[0].id };
    }
    if (!inDirection.length && (c.shortlistedPartners || []).length) {
      return { partner: null, earlierDirection: false, emptyDirection: true };
    }
    return { partner: selected, earlierDirection: false, emptyDirection: false };
  }

  window.renderPartnerReadiness = function () {
    const node = byId('partnerReadyWorkspace');
    if (!node) return;
    const c = ac();
    const resolved = resolveReadinessPartner(c);
    if (resolved.switchTo != null && Number(c.selectedPartners[0]) !== Number(resolved.switchTo)) {
      c.selectedPartners = [resolved.switchTo];
      touchCase(c); persist();
    }
    const partner = resolved.partner;

    if (readyLastPartnerId != null && partner && String(partner.id) !== String(readyLastPartnerId)) {
      readyPage = {};
      readyStep = {};
    }
    readyLastPartnerId = partner ? partner.id : null;

    if (!partner) {
      const sec = byId('readiness');
      if (sec) sec.classList.remove('rx-on');
      if (byId('readinessTitle')) byId('readinessTitle').textContent = t('title_readiness');
      if (byId('readinessDesc')) byId('readinessDesc').textContent = '';
      const title = resolved.emptyDirection ? t('pr_no_current_direction') : t('rx_empty_title');
      const body = resolved.emptyDirection ? '' : t('rx_empty_body');
      node.innerHTML = `<div class="empty pr-empty">
        <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${title}</strong>
        ${body}${body ? '<br>' : ''}
        <button class="btn" style="margin-top:14px" onclick="go('partners')">${t('rx_find_partners')}</button>
      </div>`;
      return;
    }

    syncPageHead();
    const pr = ensureReady(c, partner.id);
    const catalog = catalogFor(partner.id);
    TB.syncActionPlan(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    const pid = String(partner.id);
    const headerOpts = { earlierDirection: !!resolved.earlierDirection };
    if (isGuided()) {
      if (readyStep[pid] == null && readyPage[pid] != null) {
        const pages = pagesFor(pr, catalog);
        const page = pages[readyPage[pid]];
        if (page && (page.kind === 'source' || page.kind === 'section') && page.items[0]) {
          const queue = guidedQueue(pr, catalog);
          const idx = queue.findIndex(i => i.id === page.items[0].id);
          if (idx >= 0) readyStep[pid] = idx;
        } else if (page && page.kind === 'review') {
          readyStep[pid] = guidedQueue(pr, catalog).length;
        }
      }
    } else if (readyPage[pid] == null && readyStep[pid] != null) {
      const queue = guidedQueue(pr, catalog);
      const item = queue[readyStep[pid]];
      const pages = pagesFor(pr, catalog);
      if (!item) readyPage[pid] = Math.max(0, pages.length - 1);
      else {
        const src = sourceOf(item, catalog);
        const idx = pages.findIndex(p => p.kind === 'source' && p.id === src);
        readyPage[pid] = idx >= 0 ? idx : 0;
      }
    }
    node.innerHTML = `<div class="rx-root">${isGuided()
      ? renderGuided(c, partner, pr, catalog, headerOpts)
      : renderCompact(c, partner, pr, catalog, headerOpts)}</div>`;
    if (isGuided()) {
      const h = byId('rxGuidedHeading');
      if (h && typeof h.focus === 'function') try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
    }
  };

  function patchProgress(partnerId) {
    const c = ac();
    const pr = ensureReady(c, partnerId);
    const catalog = catalogFor(partnerId);
    const prog = progressBits(pr, catalog);
    const root = byId('partnerReadyWorkspace');
    if (!root) return;
    root.querySelectorAll('[data-rx="prog-label"]').forEach(el => { el.textContent = t('rx_checked', { a: prog.assessed, b: prog.total }); });
    root.querySelectorAll('[data-rx="prog-meta"]').forEach(el => { el.textContent = gapsVerifyText(prog); });
    root.querySelectorAll('[data-rx="prog-bar"]').forEach(el => { el.style.width = prog.pct + '%'; });
    root.querySelectorAll('[data-rx="mobile-meta"]').forEach(el => {
      const extraBits = gapsVerifyText(prog);
      el.textContent = t('rx_mobile_meta', { a: prog.assessed, b: prog.total, extra: extraBits ? ` · ${extraBits}` : '' });
    });
    root.querySelectorAll('[data-rx="open-count"]').forEach(el => {
      el.textContent = t('rx_partner_qs', { n: openItems(pr, catalog).length });
    });
    const pages = pagesFor(pr, catalog);
    pages.forEach((p, i) => {
      const el = root.querySelector(`[data-rx-nav-count="${i}"]`);
      if (!el) return;
      if (p.kind === 'review') {
        const openN = openItems(pr, catalog).length;
        el.textContent = pluralize('rx_open_count', openN, { n: openN });
      } else el.textContent = `${p.items.filter(it => TB.assessmentResponseFromItem(it)).length}/${p.items.length}`;
    });
  }

  function replaceItemRow(partnerId, itemId) {
    const c = ac();
    const partner = companies.find(x => x.id === partnerId || x.id === Number(partnerId));
    if (!partner) return;
    const pr = ensureReady(c, partnerId);
    const catalog = catalogFor(partnerId);
    const item = pr.items.find(i => i.id === itemId);
    if (!item) return;
    const meta = catalog.find(x => x.id === item.id) || item;
    const root = byId('partnerReadyWorkspace');
    if (!root) return;

    if (isGuided()) {
      const card = root.querySelector(`[data-item="${itemId}"]`);
      if (card && card.classList.contains('rx-card')) {
        const oldGroup = card.querySelector('.rx-g-ans');
        if (oldGroup) oldGroup.outerHTML = answerButtonsGuided(partnerId, item, pr);
        // outerHTML detaches the old node: anchor later inserts on the new one.
        const group = card.querySelector('.rx-g-ans');
        const ask = card.querySelector('.rx-ask');
        const askHtml = askInline(partner, item, meta, pr, sourceOf(item, catalog));
        if (ask && askHtml) ask.outerHTML = askHtml;
        else if (ask && !askHtml) ask.remove();
        else if (!ask && askHtml && group) group.insertAdjacentHTML('afterend', askHtml);
        const note = card.querySelector('.rx-note');
        const noteHtml = noteBlock(partnerId, item, true);
        if (note && noteHtml) note.outerHTML = noteHtml;
        else if (note && !noteHtml) note.remove();
        else if (!note && noteHtml) {
          const anchor = card.querySelector('.rx-ask') || group;
          if (anchor) anchor.insertAdjacentHTML('afterend', noteHtml);
        }
      }
      const right = root.querySelector('.rx-g-right');
      if (right) {
        right.innerHTML = `<h3 style="margin:0 0 8px;font-size:14px" data-rx="open-count">${t('rx_partner_qs', { n: openItems(pr, catalog).length })}</h3>
          ${renderOpenList(partnerId, pr, catalog)}
          <p class="rx-muted" style="margin:10px 0 6px">${t('rx_msg_preview')}</p>
          <div class="rx-preview" data-rx="preview">${safe(messagePreview(partnerId, pr, catalog))}</div>
          <button type="button" class="btn" style="width:100%;margin-top:10px;min-height:48px" onclick="sendReadyCombinedRequest(${partnerId})">${t('rx_send_msg')}</button>`;
      }
    } else {
      const row = root.querySelector(`.rx-row[data-item="${itemId}"]`);
      if (row) row.outerHTML = renderReadyItem(partner, item, meta, pr, c, sourceOf(item, catalog));
      const review = root.querySelector('[data-rx-page="review"]');
      if (review) {
        const prog = progressBits(pr, catalog);
        const main = root.querySelector('[data-rx="main"]');
        if (main) main.innerHTML = renderReviewPage(partnerId, pr, catalog, prog);
      }
    }
    patchProgress(partnerId);
  }

  window.setReadyAssessmentStage = function (stage) {
    const next = stage === 'diligence' ? 'diligence' : 'screening';
    if (next === readyAssessmentStage) return;
    readyAssessmentStage = next;
    readyPage = {};
    readyStep = {};
    renderPartnerReadiness();
  };

  window.readySetPage = function (partnerId, idx) {
    readyPage[String(partnerId)] = Math.max(0, idx | 0);
    renderPartnerReadiness();
  };

  window.readyGoPage = function (partnerId, delta) {
    const pid = String(partnerId);
    const pages = pagesFor(ensureReady(ac(), partnerId), catalogFor(partnerId));
    const cur = readyPage[pid] || 0;
    readyPage[pid] = Math.max(0, Math.min(pages.length - 1, cur + delta));
    renderPartnerReadiness();
  };

  window.readyMarkRestNa = function (partnerId) {
    const c = ac();
    const pr = ensureReady(c, partnerId);
    const catalog = catalogFor(partnerId);
    const pages = pagesFor(pr, catalog);
    const page = pages[readyPage[String(partnerId)] || 0];
    if (!page || page.kind === 'review') return;
    page.items.forEach(item => {
      if (!TB.assessmentResponseFromItem(item)) TB.applyAssessmentResponse(item, 'not_applicable');
    });
    TB.syncActionPlan(c, partnerId, partnerCountry(partnerId), partnerOpts(partnerId));
    touchCase(c); persist();
    renderPartnerReadiness();
  };

  /** Learn risk videos: add one open item to the document request (never removes it). */
  window.tbReadyRequestAdd = function (partnerId, itemId) {
    if (!companies.some(x => String(x.id) === String(partnerId))) return false;
    const set = selectedSet(partnerId);
    if (!set._userToggled) set._userToggled = new Set();
    set._userToggled.add(itemId);
    set.add(itemId);
    return true;
  };

  window.tbReadyRequestHas = function (partnerId, itemId) {
    return selectedSet(partnerId).has(itemId);
  };

  window.toggleReadyRequestSelect = function (partnerId, itemId) {
    const set = selectedSet(partnerId);
    if (!set._userToggled) set._userToggled = new Set();
    set._userToggled.add(itemId);
    if (set.has(itemId)) set.delete(itemId);
    else set.add(itemId);
    renderPartnerReadiness();
  };

  window.readyGuidedStep = function (partnerId, delta) {
    const pid = String(partnerId);
    const queue = guidedQueue(ensureReady(ac(), partnerId), catalogFor(partnerId));
    const cur = readyStep[pid] || 0;
    readyStep[pid] = Math.max(0, Math.min(queue.length, cur + delta));
    renderPartnerReadiness();
  };

  window.readyJumpGuided = function (partnerId, idx) {
    readyStep[String(partnerId)] = Math.max(0, idx | 0);
    renderPartnerReadiness();
  };

  window.readyContinueDiligence = function (partnerId) {
    readyAssessmentStage = 'diligence';
    readyStep[String(partnerId)] = 0;
    readyPage[String(partnerId)] = 0;
    renderPartnerReadiness();
  };

  window.readyOpenSheet = function () {
    const sheet = byId('rxSheet');
    if (sheet) sheet.classList.add('open');
  };
  window.readyCloseSheet = function () {
    const sheet = byId('rxSheet');
    if (sheet) sheet.classList.remove('open');
  };

  window.setAssessmentResponse = function (companyId, itemId, response) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const item = pr.items.find(i => i.id === itemId);
    if (!item) return;
    const cur = TB.assessmentResponseFromItem(item);
    const focusSel = `[data-item="${itemId}"] button[data-v="${response}"]`;
    if (cur === response) TB.clearAssessmentResponse(item);
    else TB.applyAssessmentResponse(item, response);
    autoSelectOpen(companyId, pr, catalogFor(companyId));
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();

    // Guided view: re-render so the question rail counters stay current; the
    // step does not change. Compact view: patch the row in place.
    if (isGuided()) renderPartnerReadiness();
    else replaceItemRow(companyId, itemId);
    const btn = document.querySelector(focusSel);
    if (btn && typeof btn.focus === 'function') try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
    // Answering never moves to the next question: every answer behaves the same
    // and the user moves on with the Next button.
  };

  window.setPartnerReadyItemNotes = function (companyId, itemId, notes) {
    const c = ac();
    const item = ensureReady(c, companyId).items.find(i => i.id === itemId);
    if (item) {
      const val = String(notes || '').slice(0, 1000);
      item.notes = val;
      item.evidenceNote = val;
    }
    touchCase(c); persist();
    // Update preview only if present
    const root = byId('partnerReadyWorkspace');
    if (root) {
      const pr = ensureReady(c, companyId);
      const catalog = catalogFor(companyId);
      root.querySelectorAll('[data-rx="preview"]').forEach(el => {
        el.textContent = messagePreview(companyId, pr, catalog);
      });
    }
  };

  window.sendReadyCombinedRequest = function (companyId) {
    const c = ac();
    const numId = Number(companyId);
    const partner = companies.find(x => x.id === numId || x.id === companyId);
    if (!partner) return;
    const pr = ensureReady(c, numId);
    const catalog = catalogFor(numId);
    const set = selectedSet(numId);
    const selected = openItems(pr, catalog).filter(i => set.has(i.id));
    if (!selected.length) return;

    c.selectedPartners = [numId];
    if (typeof TB.shortlistPartner === 'function') TB.shortlistPartner(c, numId);
    const list = TB.syncDocumentRequestsFromGaps(c, numId, partnerCountry(numId), partnerOpts(numId));
    selected.forEach(item => {
      let dr = list.find(x => x.itemId === item.id && x.status !== 'closed');
      if (!dr) {
        const meta = catalog.find(x => x.id === item.id);
        dr = TB.normalizeDocRequest({
          partnerId: numId,
          itemId: item.id,
          title: readyItemText(item.id, 'title', (meta && meta.title) || item.id, pr),
          draftMessage: evidenceValue(item) || (meta && meta.evidenceAsk) || '',
          status: 'draft'
        });
        list.push(dr);
      }
      dr.status = 'requested';
      dr.updatedAt = new Date().toISOString();
      if (TB.normalizeReadyStatus(item.status) === 'unknown') {
        item.status = 'requested';
        item.requestedAt = new Date().toISOString();
      }
    });

    const text = messagePreview(numId, pr, catalog);
    const conv = (typeof ensureConversation === 'function')
      ? ensureConversation(c, numId)
      : (c.conversations[numId] || (c.conversations[numId] = { messages: [] }));
    const msgId = 'm-' + Date.now();
    conv.messages.push({
      id: msgId,
      from: 'me',
      text: text + ' (' + t('cm_simulated') + ')',
      ts: new Date().toISOString(),
      kind: 'doc_request',
      readyItemId: selected.map(i => i.id).join(','),
      docRequestId: null
    });
    TB.syncActionPlan(c, numId, partnerCountry(numId), partnerOpts(numId));
    touchCase(c); persist();
    readySentFlash[String(numId)] = true;
    renderPartnerReadiness();
  };

  // Keep continueToCommunication from comms.js; ensure assessment save still works
  window.savePartnerAssessment = function (companyId) {
    const c = ac();
    ensureReady(c, companyId);
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    toast(t('toast_pr_saved'));
  };
})();
