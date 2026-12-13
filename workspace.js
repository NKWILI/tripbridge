/* PartPakt workspace upgrades — Partnership Case, Market MI, CEPA/Invest, Meeting Pack */
(function () {
  if (!window.TBCase) {
    console.error('case-engine.js required');
    return;
  }
  const TB = window.TBCase;
  const STORAGE = 'tripbridge-poc-v2';
  const LEGACY = 'tripbridge-poc-v1';

  function migrateInto(s) {
    if (!s.cases) s.cases = [];
    if (!Array.isArray(s.cases)) s.cases = [];
    if (!Array.isArray(s.checks)) s.checks = [];
    if (!Array.isArray(s.tradechecks)) s.tradechecks = [];
    if (!Array.isArray(s.meetings)) s.meetings = [];
    if (!Array.isArray(s.saved)) s.saved = [];
    // Prefer v2 snapshot fields if present in localStorage and in-memory lacks cases
    if (!s.cases.length) {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(STORAGE)); } catch (e) { raw = null; }
      if (raw && Array.isArray(raw.cases) && raw.cases.length) {
        s.cases = raw.cases;
        s.activeCaseId = raw.activeCaseId || raw.cases[0].id;
      }
    }
    if (!s.cases.length && (s.case || s.profile)) {
      const p = s.profile || {};
      const legacy = s.case || {};
      const obj = mapGoalToObjective(p.goal, p.role || s.role);
      let sector = legacy.sector || p.sector || 'Automotive';
      if (/Packaging|Machinery|Food|Renewable/i.test(sector)) sector = 'Automotive';
      const c = TB.createCase({
        id: legacy.id || undefined,
        companyName: p.companyName || '',
        companyRole: p.companyRole || 'exporter',
        objective: obj,
        sector,
        productDescription: legacy.productDescription || legacy.product || p.productDescription || '',
        originCountry: s.role === 'indonesian' ? 'Indonesia' : 'Germany',
        targetCountry: s.role === 'indonesian' ? 'Germany' : 'Indonesia',
        targetCity: legacy.targetCity || p.targetCity || 'all',
        stage: p.stage || 'exploring'
      });
      if (legacy.partnerId) c.selectedPartners = [legacy.partnerId];
      if (Array.isArray(s.tradechecks) && s.tradechecks.length && c.path === 'trade') {
        s.tradechecks.forEach(i => {
          if (c.tradePreparation.checklist[i]) c.tradePreparation.checklist[i].status = 'completed';
        });
      }
      s.cases = [c];
      s.activeCaseId = c.id;
    }
    if (s.cases.length && !s.activeCaseId) s.activeCaseId = s.cases[0].id;
    (s.cases || []).forEach(c => {
      TB.ensureCaseShape(c);
      if (c.sector && /Packaging|Machinery|Food technology|Renewable energy/i.test(c.sector)) {
        c.sector = 'Automotive';
      }
      if (!c.sector) c.sector = 'Automotive';
      // University demo: fill missing brake_pads only on the known Berlin BrakeTech case
      if (typeof TB.healBerlinBrakeTechDemoProducts === 'function') {
        TB.healBerlinBrakeTechDemoProducts(c);
      }
    });
    // Keep profile products aligned when the healed Berlin demo case is active
    const active = (s.cases || []).find(x => x.id === s.activeCaseId) || (s.cases || [])[0];
    if (active && typeof TB.isBerlinBrakeTechDemoCase === 'function' && TB.isBerlinBrakeTechDemoCase(active)) {
      const primary = TB.primaryCaseProduct(active);
      const profile = s.profile || {};
      const profileName = String(profile.companyName || '').trim();
      const isDemoProfile = !profileName || /^Berlin BrakeTech GmbH$/i.test(profileName);
      const hasProfileProducts = Array.isArray(profile.products)
        && profile.products.map(TB.normalizeProductEntry).filter(Boolean).length > 0;
      if (primary && primary.id === 'brake_pads' && isDemoProfile && !hasProfileProducts) {
        s.profile = profile;
        s.profile.companyName = s.profile.companyName || active.companyName;
        s.profile.products = [primary];
        s.profile.caseProductIds = [primary.id];
        s.profile.productDescription = active.productDescription || primary.label;
        s.profile.componentType = active.componentType || primary.family;
        if (!s.profile.targetCity) {
          s.profile.targetCity = (active.targetCity && active.targetCity !== 'all')
            ? active.targetCity
            : 'all';
        }
        if (!Array.isArray(s.profile.businessTypes) || !s.profile.businessTypes.length) {
          s.profile.businessTypes = (active.businessTypes || ['manufacturer']).slice();
        }
        if (!s.profile.goal) s.profile.goal = active.objective || 'find_distributor';
      }
    }
    // Skipped onboarding should not keep "Complete setup" once a case is actually setup-complete
    if (active && typeof TB.isSetupComplete === 'function'
      && TB.isSetupComplete(active, { onboardingComplete: true })) {
      s.onboardingComplete = true;
      if (s.onboardingSkipped) s.onboardingSkipped = false;
    }
    (s.meetings || []).forEach(m => {
      if (m.status === 'Requested' || m.status === 'Confirmed' || m.status === 'Draft' || m.status === 'Completed' || m.status === 'Cancelled') return;
      if (!m.status) m.status = 'Requested';
    });
    if (s.profile && s.profile.sector && /Packaging|Machinery|Food|Renewable/i.test(s.profile.sector)) {
      s.profile.sector = 'Automotive';
    }
    s.partnerDirectoryMode = s.partnerDirectoryMode === 'demo' ? 'demo' : 'research';
    if (typeof window.useCompanyDirectory === 'function') window.useCompanyDirectory(s.partnerDirectoryMode);
    else if (window.TBCompanies) window.companies = window.TBCompanies.setDirectoryMode(s.partnerDirectoryMode);
    return s;
  }

  function mapGoalToObjective(goal, role) {
    const g = String(goal || '');
    if (g === 'find_distributor' || /^Find a distributor/i.test(g) || /Find Indonesian distributors/i.test(g)) return 'find_distributor';
    if (g === 'find_manufacturer' || /^Find a manufacturer/i.test(g) || /Find foreign manufacturers/i.test(g) || /German manufacturer/i.test(g)) return 'find_manufacturer';
    if (g === 'find_supplier' || /^Find a supplier/i.test(g) || /bulk purchasing/i.test(g) || /Find foreign suppliers/i.test(g)) return 'find_supplier';
    if (/invest|joint|JV|Attract foreign/i.test(g)) return role === 'indonesian' ? 'attract_investment' : 'invest';
    if (/distribut/i.test(g)) return 'find_distributor';
    if (/manufacturer/i.test(g)) return 'find_manufacturer';
    if (/supplier/i.test(g)) return 'find_supplier';
    if (/buyer/i.test(g)) return 'find_buyers';
    if (/technolog/i.test(g)) return 'find_tech_partner';
    return role === 'indonesian' ? 'find_manufacturer' : 'find_distributor';
  }

  function draftProducts() {
    return (onboardingDraft.products || []).map(TB.normalizeProductEntry).filter(Boolean);
  }

  function draftCaseProducts() {
    const all = draftProducts();
    const selectedIds = onboardingDraft.caseProductIds || all.map(p => p.id);
    return all.filter(p => selectedIds.includes(p.id));
  }

  function persist() {
    localStorage.setItem(STORAGE, JSON.stringify(window.state));
    // keep v1 mirror for older tabs (best-effort)
    try { localStorage.setItem(LEGACY, JSON.stringify(window.state)); } catch (e) {}
  }

  function activeCase() {
    const s = window.state;
    if (!s.cases) s.cases = [];
    let c = s.cases.find(x => x.id === s.activeCaseId);
    if (!c && s.cases.length) {
      s.activeCaseId = s.cases[0].id;
      c = s.cases[0];
    }
    return c || null;
  }

  function touchCase(c) {
    if (!c) return;
    c.updatedAt = new Date().toISOString();
    TB.syncDocuments(c); // one status per document, whichever screen changed it
    TB.syncOrders(c);
    TB.syncWorkspaceLists(c);
    // mirror legacy fields for any leftover code
    window.state.case = {
      product: c.productDescription,
      productDescription: c.productDescription,
      sector: c.sector,
      targetCity: c.targetCity,
      partnerId: c.selectedPartners[0] || null,
      directionIndex: c.originCountry === 'Indonesia' ? 1 : 0,
      started: true,
      id: c.id
    };
  }

  function profileProducts() {
    const p = window.state.profile || {};
    return (p.products || []).map(TB.normalizeProductEntry).filter(Boolean);
  }

  function profileCaseProducts() {
    const all = profileProducts();
    const ids = (window.state.profile && window.state.profile.caseProductIds) || all.map(x => x.id);
    const selected = all.filter(x => ids.includes(x.id));
    return selected.length ? selected : all.slice(0, 1);
  }

  /**
   * Fill only non-product gaps from profile. Never invent or copy specific products onto
   * incomplete/legacy cases — those must complete product selection via onboarding.
   */
  function hydrateCaseFromProfile(c) {
    if (!c) return c;
    const p = window.state.profile || {};
    TB.ensureCaseShape(c);
    if ((!c.businessTypes || !c.businessTypes.length) && Array.isArray(p.businessTypes) && p.businessTypes.length) {
      c.businessTypes = p.businessTypes.slice();
    }
    if ((!c.targetCity || c.targetCity === 'all') && p.targetCity && p.targetCity !== 'all') {
      c.targetCity = p.targetCity;
    }
    if (!c.companyName && p.companyName) c.companyName = p.companyName;
    if (!c.objective && p.goal) c.objective = mapGoalToObjective(p.goal, window.state.role);
    return c;
  }

  function ensureCase() {
    let c = activeCase();
    if (!c) {
      const p = window.state.profile || {};
      const products = profileProducts();
      const caseProducts = profileCaseProducts();
      c = TB.createCase({
        companyName: p.companyName || '',
        companyRole: p.companyRole || 'exporter',
        businessTypes: Array.isArray(p.businessTypes) ? p.businessTypes.slice() : undefined,
        objective: mapGoalToObjective(p.goal, window.state.role),
        sector: p.sector || 'Automotive',
        products,
        caseProducts,
        productDescription: p.productDescription || TB.productsToDescription(caseProducts) || '',
        componentType: p.componentType || (caseProducts[0] && caseProducts[0].family) || '',
        productCategory: (caseProducts[0] && caseProducts[0].categoryId) || '',
        originCountry: window.state.role === 'indonesian' ? 'Indonesia' : 'Germany',
        targetCountry: window.state.role === 'indonesian' ? 'Germany' : 'Indonesia',
        targetCity: p.targetCity || 'all',
        stage: p.stage || 'exploring'
      });
      window.state.cases.push(c);
      window.state.activeCaseId = c.id;
    } else {
      hydrateCaseFromProfile(c);
    }
    touchCase(c);
    return c;
  }

  function setActiveCase(id) {
    if (!window.state.cases.find(x => x.id === id)) return;
    window.state.activeCaseId = id;
    touchCase(hydrateCaseFromProfile(activeCase()));
    // Switching cases resets partner filters to the new case defaults
    ['partnerCity', 'partnerType', 'partnerCategory', 'partnerProduct', 'partnerCountry'].forEach(fid => {
      const el = byId(fid); if (el) delete el.dataset.userSet;
    });
    if (byId('partnerFilters')) delete byId('partnerFilters').dataset.caseId;
    persist();
    syncCasePersona();
    render();
    if (typeof window.renderJourneyGuide === 'function') window.renderJourneyGuide();
  }

  function createNewCaseFromProfile(extra = {}) {
    const p = window.state.profile || {};
    const products = extra.products || profileProducts();
    const caseProducts = extra.caseProducts || profileCaseProducts();
    const c = TB.createCase({
      companyName: extra.companyName || p.companyName || '',
      companyRole: extra.companyRole || p.companyRole || 'exporter',
      businessTypes: extra.businessTypes || (Array.isArray(p.businessTypes) ? p.businessTypes.slice() : undefined),
      objective: extra.objective || mapGoalToObjective(p.goal, window.state.role),
      sector: extra.sector || p.sector || 'Automotive',
      products,
      caseProducts,
      productDescription: extra.productDescription || p.productDescription || TB.productsToDescription(caseProducts) || '',
      componentType: extra.componentType || p.componentType || (caseProducts[0] && caseProducts[0].family) || '',
      productCategory: extra.productCategory || (caseProducts[0] && caseProducts[0].categoryId) || '',
      originCountry: window.state.role === 'indonesian' ? 'Indonesia' : 'Germany',
      targetCountry: window.state.role === 'indonesian' ? 'Germany' : 'Indonesia',
      targetCity: extra.targetCity || p.targetCity || 'all',
      stage: extra.stage || p.stage || 'exploring'
    });
    window.state.cases.push(c);
    window.state.activeCaseId = c.id;
    touchCase(c);
    persist();
    return c;
  }

  function casePartner() {
    const c = ensureCase();
    const id = c.selectedPartners[0];
    return id ? companies.find(x => x.id === id) : null;
  }

  function criticalTradeOpen() {
    const c = ensureCase();
    if (TB.isInvestmentPath(c)) {
      return (c.tradePreparation.checklist || [])
        .filter(x => x.applicable && !['completed', 'not_applicable'].includes(x.status))
        .filter(x => ['mandatory', 'critical', 'blocking'].includes((TB.investTaskMeta(x.id).sev || '')))
        .map(x => ({ id: x.id, sev: TB.investTaskMeta(x.id).sev, key: x.id }));
    }
    return (c.tradePreparation.checklist || [])
      .filter(x => x.applicable && !['completed', 'not_applicable'].includes(x.status))
      .filter(x => ['mandatory', 'critical', 'blocking'].includes((TB.tradeTaskMeta(x.id).sev || '')))
      .map(x => ({ id: x.id, sev: TB.tradeTaskMeta(x.id).sev, key: x.id }));
  }

  function cepaStats() {
    const c = ensureCase();
    const list = (c.tradePreparation.checklist || []).filter(x => x.applicable);
    const done = list.filter(x => x.status === 'completed' || x.status === 'not_applicable').length;
    const open = criticalTradeOpen();
    return { total: list.length, done, pct: list.length ? Math.round(done / list.length * 100) : 0, open };
  }

  function strategyLabel(id, caseObj) {
    if (!id) return t('mi_select_strategy');
    const c = caseObj || ensureCase();
    if (typeof TB.isInvestmentPath === 'function' && TB.isInvestmentPath(c)) {
      const titles = { minority: 'Minority investment', jv: 'Joint venture', fdi: 'Direct investment' };
      return lt('mi_strat_' + id + '_title', titles[id] || id);
    }
    const found = TB.entryStrategiesForObjective?.(c.objective, c.targetCountry)?.find(s => s.id === id);
    if (found) return found.titleKey ? lt(found.titleKey, found.title) : found.title;
    return typeof strategyLabelL === 'function' ? strategyLabelL(id) : id;
  }

  function localizedCaseProduct(c) {
    const entries = TB.caseProductEntries ? TB.caseProductEntries(c) : [];
    if (entries.length && typeof productsDescriptionL === 'function') return productsDescriptionL(entries);
    if (c?.caseProducts?.length && typeof productsDescriptionL === 'function') {
      return productsDescriptionL(c.caseProducts);
    }
    const primary = TB.primaryCaseProduct?.(c);
    if (primary && typeof productLabelL === 'function') return productLabelL(primary, c.productDescription);
    return c?.productDescription || '';
  }

  /** Every category of the case's products, localised, in product order (item 2). */
  function localizedCaseCategory(c) {
    const entries = TB.caseProductEntries ? TB.caseProductEntries(c) : [];
    if (entries.length > 1 && typeof categoryLabelL === 'function') {
      return [...new Set(entries.map(p => categoryLabelL(p.categoryId, TB.categoryLabelForProduct?.(p) || '')).filter(Boolean))].join(', ');
    }
    const primary = TB.primaryCaseProduct?.(c);
    const catId = primary?.categoryId || TB.findProductMeta?.(primary?.id)?.categoryId;
    const fb = TB.categoryLabelForProduct?.(primary) || '';
    return typeof categoryLabelL === 'function' ? categoryLabelL(catId, fb) : fb;
  }

  /** Item 7: the dashboard case card — translated, case products as chips, direction as a badge. */
  function renderCaseStrip(nodeId) {
    const node = byId(nodeId);
    if (!node) return;
    const c = ensureCase();
    const partner = casePartner();
    const stats = cepaStats();
    const entries = TB.caseProductEntries ? TB.caseProductEntries(c) : [];
    const chips = entries.length
      ? entries.map(p => `<span class="mx-badge">${safe(p.custom ? (p.customLabel || p.label) : productLabelL(p.id, p.label))}</span>`).join('')
      : `<span class="mx-badge">${safe(c.productDescription || t('tp_product_missing'))}</span>`;
    const code = x => (x === 'Germany' ? 'DE' : x === 'Indonesia' ? 'ID' : '');
    const where = c.targetCity && c.targetCity !== 'all' ? c.targetCity : t('case_whole_country', { country: countryLabel(c.targetCountry) });
    const tradeLbl = TB.isInvestmentPath(c)
      ? (stats.pct ? t('case_invest_pct', { pct: stats.pct }) : t('case_invest_none'))
      : (entries.length > 1
        ? t('case_cls_progress', { done: TB.classificationProgress(c).done, total: entries.length })
        : (c.tradePreparation.classificationStatus === 'unverified' ? t('case_trade_unverified') : t('case_trade_pct', { pct: stats.pct })));
    node.innerHTML = `<div class="case-card">
      <div class="case-card-main">
        <div class="case-card-top">
          <span class="case-card-kicker">${t('case_label')}</span>
          <select class="case-select" onchange="setActiveCase(this.value)" aria-label="${t('case_active_aria')}">
            ${window.state.cases.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${safe(x.companyName || x.id)} · ${safe(localizedCaseProduct(x) || x.productDescription || '')}</option>`).join('')}
          </select>
          <button class="btn small outline" onclick="newPartnershipCase()">${t('case_new_btn')}</button>
        </div>
        <div class="case-card-products">${chips}</div>
        <p class="case-card-meta">
          ${code(c.originCountry) && code(c.targetCountry) ? `<span class="mx-badge solid">${code(c.originCountry)} → ${code(c.targetCountry)}</span>` : ''}
          <span>${safe(where)}</span><span>${t('case_partner_label')}: <strong>${partner ? safe(partner.name) : t('case_partner_none')}</strong></span><span>${safe(tradeLbl)}</span>
        </p>
      </div>
    </div>`;
  }

  function renderCaseBar() {
    renderCaseStrip('caseBar');
    const node = byId('caseBar');
    if (node && (window.state.onboardingComplete || ensureCase())) node.style.display = 'block';
    syncCasePersona();
  }

  /** Header identity from the active Partnership Case — not language or presentation style. */
  function syncCasePersona() {
    const el = byId('casePersona');
    const roleEl = byId('role');
    const c = activeCase();
    const incomplete = !c || !window.state.onboardingComplete || window.state.onboardingSkipped
      || !c.companyName || !c.originCountry
      || !(c.businessTypes || []).length;
    if (el) {
      if (incomplete) {
        el.textContent = t('persona_incomplete');
        el.title = t('persona_incomplete');
      } else {
        const country = c.originCountry === 'Indonesia'
          ? t('persona_country_id')
          : t('persona_country_de');
        const types = c.businessTypes || [];
        let biz = t('persona_biz_mixed');
        if (types.length === 1) {
          if (types[0] === 'manufacturer') biz = t('persona_biz_manufacturer');
          else if (types[0] === 'distributor') biz = t('persona_biz_distributor');
          else if (types[0] === 'wholesaler') biz = t('persona_biz_wholesaler');
        } else if (types.length > 1) {
          biz = types.map(id => {
            if (id === 'manufacturer') return t('persona_biz_manufacturer');
            if (id === 'distributor') return t('persona_biz_distributor');
            if (id === 'wholesaler') return t('persona_biz_wholesaler');
            return id;
          }).join(' · ');
        }
        const label = `${country} · ${biz}`;
        el.textContent = label;
        el.title = `${c.companyName} — ${label}`;
      }
    }
    if (roleEl && c && c.originCountry) {
      roleEl.value = c.originCountry === 'Indonesia' ? 'indonesian' : 'german';
      if (window.state) window.state.role = roleEl.value;
    }
    // Keep Compact/Guided aligned with the active case home country
    const home = (c && c.originCountry) || window.state?.role;
    if (home && window.TBPresentation && typeof window.TBPresentation.syncPresentationFromHomeCountry === 'function') {
      window.TBPresentation.syncPresentationFromHomeCountry(home, { silent: true, skipPersist: true });
      if (typeof updatePresentationHint === 'function') updatePresentationHint();
    }
    updatePresentationHint();
  }

  function updatePresentationHint() {
    const hint = byId('presentationHint');
    if (!hint) return;
    const id = (window.TBPresentation && window.TBPresentation.currentProfileId())
      || window.state?.presentationProfile
      || 'de_compact';
    hint.textContent = id === 'id_guided' ? t('pres_id_short') : t('pres_de_short');
  }

  window.syncCasePersona = syncCasePersona;
  window.updatePresentationHint = updatePresentationHint;

  function renderTradeCaseStrip() { renderCaseStrip('tradeCaseStrip'); }
  function renderMarketCaseStrip() { renderCaseStrip('marketCaseStrip'); }

  function objectiveLabel(obj) {
    if (typeof objectiveLabelL === 'function') return objectiveLabelL(obj, obj || '');
    const map = {
      find_distributor: t('mi_obj_distributor'),
      find_manufacturer: t('mi_obj_manufacturer'),
      find_supplier: t('mi_obj_supplier'),
      find_buyers: t('mi_obj_buyers')
    };
    return map[obj] || String(obj || '').replace(/_/g, ' ');
  }

  function compactMetric(m, opts = {}) {
    if (m && m.value != null && (m.status === 'verified' || m.status === 'sourced')) {
      return { text: String(m.value), verified: true, source: m.source || null, note: m.note || '' };
    }
    if (m && m.status === 'research_reported' && m.value != null) {
      return {
        text: String(m.value),
        verified: false,
        researchReported: true,
        source: m.source || null,
        note: m.note || t('mi_research_reported')
      };
    }
    if (m && m.status === 'illustrative' && m.value != null) {
      return { text: String(m.value), verified: false, illustrative: true, note: m.note || t('mi_illustrative_note') };
    }
    // Intentional nulls must not look like a failed research lookup
    const note = String((m && m.note) || '');
    if (m && m.value == null && (m.status === 'pending_research' || m.status === 'research_reported')) {
      if (opts.kind === 'marketSize' || /not inferred|addressable market|unscoped|≠|!=/i.test(note)) {
        return { text: t('mi_size_not_inferred'), verified: false, intentional: true, note };
      }
      if (opts.kind === 'growth' || /no growth rate|see .*series|trade series/i.test(note)) {
        return { text: t('mi_growth_see_series'), verified: false, intentional: true, note };
      }
      if (opts.hasResearchPack) {
        return { text: t('mi_metric_see_research'), verified: false, intentional: true, note };
      }
      return { text: t('mi_research_pending'), verified: false, pending: true, note };
    }
    if (m && m.status === 'unavailable') {
      return { text: t('mi_data_unavailable'), verified: false, unavailable: true, note };
    }
    return { text: t('mi_research_pending'), verified: false, pending: true };
  }

  function formatTradeUsd(valueUsd) {
    const MD = window.TBMarketData;
    if (MD && typeof MD.formatUsdCompact === 'function') {
      return MD.formatUsdCompact(valueUsd, typeof window.uiLocale === 'function' ? window.uiLocale() : 'en');
    }
    if (valueUsd == null) return '—';
    const loc = typeof window.uiLocale === 'function' ? window.uiLocale() : 'en';
    return 'US$' + Number(valueUsd).toLocaleString(loc);
  }

  function presentationGuided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function presentationBanner(html) {
    return window.TBPresentation && window.TBPresentation.guidedBanner
      ? window.TBPresentation.guidedBanner(html)
      : (presentationGuided() && html ? `<div class="pres-guided-banner notice mi-status-banner" role="note">${html}</div>` : '');
  }

  function presentationNext(title, body) {
    return window.TBPresentation && window.TBPresentation.nextActionCard
      ? window.TBPresentation.nextActionCard(title, body)
      : '';
  }

  /** Guided next-action card from the shared Journey recommendation (not a separate hard-coded path). */
  function guidedRecommendationCard() {
    if (!presentationGuided()) return '';
    const rec = typeof window.getJourneyRecommendation === 'function'
      ? window.getJourneyRecommendation()
      : null;
    if (!rec || !rec.bannerTitle) return '';
    return presentationNext(rec.bannerTitle, rec.bannerBody || '');
  }

  /** Sorted series with every year between the first and last present. A year the
   *  research does not report becomes { valueUsd: null, missing: true } — shown as
   *  "No data", never estimated. */
  function withAllYears(series) {
    const sorted = (series || []).slice().sort((a, b) => a.year - b.year);
    if (sorted.length < 2) return sorted;
    const out = [];
    for (let y = sorted[0].year; y <= sorted[sorted.length - 1].year; y++) {
      out.push(sorted.find(p => p.year === y) || { year: y, valueUsd: null, missing: true });
    }
    return out;
  }

  function renderBilateralTradeChart(bt, corridorKey, title) {
    const dir = bt && bt.directions && bt.directions[corridorKey];
    if (!dir || !Array.isArray(dir.series) || !dir.series.length) return '';
    const series = withAllYears(dir.series);
    const max = Math.max(...series.map(p => p.valueUsd || 0), 1);
    const loc = typeof window.uiLocale === 'function' ? window.uiLocale() : 'en';
    const baseline = series[0];
    const vsBaseline = p => {
      if (!baseline || !baseline.valueUsd || p.valueUsd == null || p.year === baseline.year) return null;
      return ((p.valueUsd - baseline.valueUsd) / baseline.valueUsd) * 100;
    };
    const fmtPct = v => (v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(loc, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`);
    const last = series.length - 1;
    const latest = series[last];
    const latestDelta = vsBaseline(latest);
    const vsLabel = t('mi_vs_year', { year: baseline.year });
    const cols = series.map((p, i) => {
      if (p.missing) {
        return `<div class="mx-col missing" style="--h:100%;--i:${i}" tabindex="0" aria-label="${safe(`${p.year}: ${t('mi_no_data')}`)}">
        <span class="mx-tip" role="tooltip"><b>${t('mi_no_data')}</b></span>
        <div class="mx-bar-track"><span class="mx-bar-val">${t('mi_no_data')}</span><div class="mx-bar"></div></div>
        <span class="mx-year">${p.year}</span>
      </div>`;
      }
      const pct = Math.max(4, ((p.valueUsd || 0) / max) * 100);
      const d = vsBaseline(p);
      const label = `${p.year}: ${formatTradeUsd(p.valueUsd)}${d == null ? '' : ` (${fmtPct(d)} ${vsLabel})`}`;
      return `<div class="mx-col${i === last ? ' latest' : ''}" style="--h:${pct.toFixed(1)}%;--i:${i}" tabindex="0" aria-label="${safe(label)}">
        <span class="mx-tip" role="tooltip"><b>${safe(formatTradeUsd(p.valueUsd))}</b>${d == null ? '' : `<small>${fmtPct(d)} ${vsLabel}</small>`}</span>
        <div class="mx-bar-track">${i === last ? `<span class="mx-bar-val">${safe(formatTradeUsd(p.valueUsd))}</span>` : ''}<div class="mx-bar"></div></div>
        <span class="mx-year">${p.year}</span>
      </div>`;
    }).join('');
    const table = `<table class="mx-table"><caption class="sr-only">${safe(title)}</caption>
      <thead><tr><th scope="col">${t('mi_year')}</th><th scope="col">${t('mi_value')}</th><th scope="col">${t('mi_change')}</th></tr></thead>
      <tbody>${series.map(p => { const d = vsBaseline(p); return `<tr><td>${p.year}</td><td>${p.missing ? t('mi_no_data') : safe(formatTradeUsd(p.valueUsd))}</td><td class="${d == null ? '' : d >= 0 ? 'up' : 'down'}">${fmtPct(d)}${d == null ? '' : ` <small>${vsLabel}</small>`}</td></tr>`; }).join('')}</tbody></table>`;
    return `<div class="mx-chart-block mi-trade-chart-block">
      <div class="mx-chart-head">
        <div><h4 class="mi-subhead">${safe(title)} ${intelStatusPill('research_reported')}</h4>
          <div class="mx-hero"><strong>${safe(formatTradeUsd(latest.valueUsd))}</strong><span>${t('mi_latest')} · ${latest.year}</span></div></div>
        ${latestDelta == null ? '' : `<span class="mx-delta ${latestDelta >= 0 ? 'up' : 'down'}">${latestDelta >= 0 ? '▲' : '▼'} ${fmtPct(latestDelta)} <small>${vsLabel}</small></span>`}
      </div>
      <div class="mx-chart" role="group" aria-label="${t('mi_trade_chart')}">${cols}</div>
      ${table}
    </div>`;
  }

  function findCompanyById(id) {
    const TBC = window.TBCompanies;
    if (TBC && typeof TBC.findCompany === 'function') {
      return TBC.findCompany(id, window.companies || []);
    }
    return (window.companies || []).find(x => x.id === id || x.id === Number(id));
  }

  function partnerEvidencePills(co) {
    const ev = co && co.evidence;
    if (!ev) return '';
    const pills = [];
    if (ev.companyIdentified) pills.push(`<span class="evidence-pill ok">${t('pd_evidence_identified')}</span>`);
    if (ev.productActivitySupported) pills.push(`<span class="evidence-pill ok">${t('pd_evidence_product')}</span>`);
    if (ev.businessRegistrationChecked === false) pills.push(`<span class="evidence-pill warn">${t('pd_evidence_reg_unchecked')}</span>`);
    if (ev.certificatesChecked === false) pills.push(`<span class="evidence-pill warn">${t('pd_evidence_certs_unchecked')}</span>`);
    if (ev.importExportAuthChecked === false) pills.push(`<span class="evidence-pill warn">${t('pd_evidence_auth_unchecked')}</span>`);
    return pills.length ? `<div class="evidence-pills">${pills.join('')}</div>` : '';
  }

  function setPartnerDirectoryMode(mode) {
    const s = window.state || {};
    s.partnerDirectoryMode = mode === 'demo' ? 'demo' : 'research';
    if (typeof window.useCompanyDirectory === 'function') window.useCompanyDirectory(s.partnerDirectoryMode);
    else if (window.TBCompanies) window.companies = window.TBCompanies.setDirectoryMode(s.partnerDirectoryMode);
    persist();
    renderPartners();
  }

  function intelStatusLabel(status) {
    if (status === 'research_reported') return t('mi_research_reported');
    if (status === 'team_assessment') return t('mi_team_assessment');
    if (status === 'verified') return t('mi_verified');
    if (status === 'illustrative') return t('mi_illustrative');
    return '';
  }

  function intelStatusPill(status) {
    const label = intelStatusLabel(status);
    if (!label) return '';
    const cls = status === 'research_reported' || status === 'verified'
      ? 'sourced'
      : (status === 'team_assessment' || status === 'illustrative' ? 'hypothesis' : 'demo');
    return `<span class="status-pill ${cls}">${safe(label)}</span>`;
  }

  function distributionContent(c, intel, product) {
    const sourcing = ['find_manufacturer', 'find_supplier', 'find_tech_partner'].includes(c.objective);
    if (sourcing) {
      return {
        sectionTitle: c.objective === 'find_supplier' ? t('mi_sec_sourcing_bulk') : t('mi_sec_sourcing'),
        productLead: null,
        channels: [
          { type: t('mi_ch_foreign_suppliers'), relevance: t('mi_ch_foreign_suppliers_s', { country: c.targetCountry }) },
          { type: t('mi_ch_product_availability'), relevance: t('mi_ch_product_availability_s', { product }) },
          { type: t('mi_ch_sourcing'), relevance: t('mi_ch_sourcing_s') }
        ],
        opportunities: (intel.opportunities || []).filter(o => o.status !== 'unavailable').slice(0, 3),
        challenges: (intel.risks || []).filter(r => r.status !== 'unavailable').slice(0, 3)
      };
    }
    const rawChannels = (intel.distributionChannels || []).length
      ? intel.distributionChannels
      : [
        { type: 'Importers', relevance: t('mi_ch_importers_s', { product }) },
        { type: 'Distributors', relevance: t('mi_ch_distributors_s') },
        { type: 'Wholesalers', relevance: t('mi_ch_wholesalers_s') },
        { type: 'Automotive parts retailers', relevance: t('mi_ch_retailers_s') }
      ];
    const channels = rawChannels.map(ch => ({
      ...ch,
      rawType: ch.type,
      type: typeof channelTypeL === 'function' ? channelTypeL(ch.type) : ch.type,
      relevance: ch.relevanceKey
        ? lt(ch.relevanceKey, ch.relevance, ch.relevanceVars || {})
        : ch.relevance
    }));
    const rawLead = intel.distributionLead || null;
    const leadPart = (part) => {
      if (!part) return null;
      if (Array.isArray(part)) return part.map(leadPart).filter(Boolean);
      return {
        text: part.textKey ? lt(part.textKey, part.text || '') : (part.text || ''),
        status: part.status || 'research_reported',
        source: part.source || null
      };
    };
    const productLead = rawLead
      ? (rawLead.sourced || rawLead.assessment)
        ? { sourced: leadPart(rawLead.sourced), assessment: leadPart(rawLead.assessment) }
        : {
          sourced: leadPart({
            textKey: rawLead.textKey,
            text: rawLead.text,
            status: rawLead.status || 'research_reported',
            source: rawLead.source
          }),
          assessment: null
        }
      : null;
    return {
      sectionTitle: t('mi_sec_distribution'),
      productLead,
      channels,
      opportunities: (intel.opportunities || []).filter(o => o.status !== 'unavailable').slice(0, 3),
      challenges: (intel.risks || []).filter(r => r.status !== 'unavailable').slice(0, 3)
    };
  }

  const MX_ICONS = {"overview": "<path d=\"M4 19V9M10 19V5M16 19v-7M22 19H2\"/>", "competitors": "<circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3.5 19c.6-3 2.9-4.8 5.5-4.8s4.9 1.8 5.5 4.8\"/><circle cx=\"17\" cy=\"9\" r=\"2.4\"/><path d=\"M15.8 14.4c2.4-.2 4.3 1.3 4.8 4\"/>", "channels": "<path d=\"M3 7h13l-3-3M21 17H8l3 3\"/>", "strategy": "<path d=\"M5 21V4M5 4h11l-2 4 2 4H5\"/>", "lock": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>"};
  const mxIcon = (id, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MX_ICONS[id] || ''}</svg>`;
  /* Lucide icons (ISC), one per product family; same library as trip-maps.js — no emoji */
  const PRODUCT_ICON_PATHS = {
    braking: '<circle cx="12" cy="12" r="10"/><path d="M6 12c0-1.7.7-3.2 1.8-4.2"/><circle cx="12" cy="12" r="2"/><path d="M18 12c0 1.7-.7 3.2-1.8 4.2"/>',
    filtration: '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
    suspension: '<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
    other: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>'
  };
  function productIcon(groupKey, size = 22) {
    const MD = window.TBMarketData;
    const def = MD && (MD.PRODUCT_GROUPS || []).find(x => x.productGroup === groupKey);
    const fam = def && PRODUCT_ICON_PATHS[def.family] ? def.family : 'other';
    return `<span class="mx-picon fam-${fam}" aria-hidden="true"><svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PRODUCT_ICON_PATHS[fam]}</svg></span>`;
  }
  const ST_ICONS = {
    win: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    watch: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
  };
  const glIconStatic = k => `<span class="mx-gl-ic is-${k}" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ST_ICONS[k]}</svg></span>`;
  const mxAccOpen = new Set(['fact', 'idea']);
  window.mxAccToggle = function (el) {
    if (el.open) mxAccOpen.add(el.dataset.acc); else mxAccOpen.delete(el.dataset.acc);
  };
  let marketTab = 'mx-overview';
  let marketProductKey = null;

  /** Item 1: every research group of the case side by side — latest value and change, never a sum. */
  function productStripHtml(c, groups, activeGroup, corridorKey, groupLabel) {
    const cards = groups.map(g => {
      const gi = TB.getMarketIntelligence(c, { productId: g.products[0].id });
      const { last } = latestAndChange(gi, corridorKey);
      const on = !!activeGroup && g.key === activeGroup.key;
      return `<button type="button" class="mx-pcard${on ? ' active' : ''}" aria-pressed="${on}" data-key="${safe(g.key)}" onclick="setMarketProduct(${on ? "'all'" : 'this.dataset.key'})"${on ? ` title="${safe(t('mi_compare_all_hint'))}"` : ''}>
        <span class="mx-pcard-name">${productIcon(g.key)}<span>${safe(groupLabel(g))}</span></span>
        ${last ? `<span class="mx-pcard-val">${safe(formatTradeUsd(last.valueUsd))} <small>${safe(String(last.year))}</small></span>`
          : `<span class="mx-pcard-val muted">${t('mi_research_pending')}</span>`}
      </button>`;
    }).join('');
    const back = activeGroup ? `<button type="button" class="mx-compare-all" onclick="setMarketProduct('all')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/></svg>
        <span>${t('mi_compare_all', { n: groups.length })}</span>
      </button>` : '';
    return `<section class="mx-products" aria-label="${t('mi_products_in_case')}">
      ${back ? `<div class="mx-products-bar">${back}</div>` : ''}
      <div class="mx-products-row">${cards}</div>
    </section>`;
  }
  /** Latest value vs the earliest year in the same series — one baseline so products can be compared. */
  function latestAndChange(gi, corridorKey) {
    const series = (corridorKey && gi.bilateralTrade && gi.bilateralTrade.directions && gi.bilateralTrade.directions[corridorKey] && gi.bilateralTrade.directions[corridorKey].series) || [];
    const sorted = series.slice().sort((a, b) => a.year - b.year);
    const last = sorted[sorted.length - 1];
    const baseline = sorted[0];
    const delta = last && baseline && sorted.length > 1 && baseline.valueUsd
      ? ((last.valueUsd - baseline.valueUsd) / baseline.valueUsd) * 100
      : null;
    return { last, baseline, delta };
  }

  /** "All products": one row per research group — never summed. */
  function compareProductsHtml(groupIntel, corridorKey, groupLabel, opts = {}) {
    const loc = typeof window.uiLocale === 'function' ? window.uiLocale() : 'en';
    const MD = window.TBMarketData;
    const data = groupIntel.map(({ g, gi }) => {
      const def = MD && (MD.PRODUCT_GROUPS || []).find(x => x.productGroup === g.key);
      const { last, baseline, delta } = latestAndChange(gi, corridorKey);
      const comps = (gi.competitors || []).filter(x => x.name && (x.status === 'verified' || x.status === 'research_reported')).map(x => x.name);
      const a = gi.distributionLead && gi.distributionLead.assessment;
      const shortKey = a && a.textKey ? a.textKey + '_short' : '';
      const shortTxt = shortKey ? lt(shortKey, null) : '';
      const insight = shortTxt && shortTxt !== shortKey ? shortTxt : (a && (a.textKey || a.text) ? (a.textKey ? lt(a.textKey, a.text || '') : a.text) : '');
      return { g, def, last, baseline, delta, comps, insight };
    });
    // Years shared by every row move into the column header instead of repeating per row.
    const same = arr => arr.length && arr.every(v => v === arr[0]) ? arr[0] : null;
    const lastYear = same(data.filter(d => d.last).map(d => d.last.year));
    const baseYear = same(data.filter(d => d.delta != null).map(d => d.baseline.year));
    const showInsight = !opts.sourcing && data.some(d => d.insight);
    let qSeq = 0;
    const q = (term, text) => { const id = `mxq-${++qSeq}`; return `<span class="mx-q"><button type="button" class="mx-q-btn" aria-label="${safe(t('mi_q_label', { term }))}" aria-describedby="${id}">?</button><span class="mx-q-tip" role="tooltip" id="${id}">${safe(text)}</span></span>`; };
    const fmtPct = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString(loc, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
    const valueHead = lastYear ? t('mi_compare_value_year', { year: lastYear }) : t('mi_compare_value');
    const changeHead = baseYear ? t('mi_change_since', { year: baseYear }) : t('mi_change');
    const rows = data.map(d => `<tr>
        <th scope="row"><strong class="mx-cmp-name">${productIcon(d.g.key, 18)}<span>${safe(groupLabel(d.g))}</span></strong>${d.def ? `<small class="mx-cmp-hs">HS ${d.def.hsHeadings.map(h => `<span class="mx-nw">${safe(h)}</span>`).join(' ')} ${q('HS', t('mi_q_hs'))}</small>` : ''}</th>
        <td data-label="${safe(valueHead)}" class="mx-cmp-num">${d.last ? `${safe(formatTradeUsd(d.last.valueUsd))}${lastYear ? '' : ` <small>${safe(String(d.last.year))}</small>`}` : t('mi_research_pending')}</td>
        <td data-label="${safe(changeHead)}" class="mx-cmp-num ${d.delta == null ? '' : d.delta >= 0 ? 'up' : 'down'}">${d.delta == null ? '—' : `<span aria-hidden="true">${d.delta >= 0 ? '▲' : '▼'}</span> ${fmtPct(d.delta)}${baseYear ? '' : ` <small>${safe(t('mi_vs_year', { year: d.baseline.year }))}</small>`}`}</td>
        ${showInsight ? `<td data-label="${t('mi_key_insight')}" class="mx-cmp-insight">${d.insight ? safe(d.insight) : '—'}${d.comps.length ? `<div class="mx-cmp-inline"><span>${t('mi_main_competitors')}</span><ul class="mx-cmp-comps">${d.comps.map(n => `<li>${safe(n)}</li>`).join('')}</ul></div>` : ''}</td>` : ''}
        <td data-label="${t('mi_main_competitors')}" class="mx-cmp-col-comps">${d.comps.length ? `<ul class="mx-cmp-comps">${d.comps.map(n => `<li>${safe(n)}</li>`).join('')}</ul>` : t('mi_research_pending')}</td>
      </tr>`).join('');
    return `<div class="table-scroll mx-cmp-wrap" role="region" aria-label="${t('mi_all_products_tab')}" tabindex="0"><table class="mi-table mx-comp mx-compare${showInsight ? ' has-insight' : ''}">
      <thead><tr><th scope="col">${t('tp_product')}</th><th scope="col">${safe(valueHead)} ${q(valueHead, t('mi_q_value', { dir: opts.dir || '' }))}</th><th scope="col">${safe(changeHead)} ${q(changeHead, t('mi_q_change'))}</th>${showInsight ? `<th scope="col">${t('mi_key_insight')} ${q(t('mi_key_insight'), t('mi_q_insight'))}</th>` : ''}<th scope="col" class="mx-cmp-col-comps">${t('mi_main_competitors')}</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  window.setMarketProduct = function (key) {
    const toAll = key === 'all' && marketProductKey !== 'all';
    marketProductKey = key;
    renderMarket();
    // Keep keyboard users in place: back on the card they chose, or on the first card after "compare all".
    const sel = toAll ? '.mx-pcard' : `.mx-pcard[data-key="${CSS.escape(key)}"]`;
    const el = document.querySelector('#market ' + sel);
    if (el) el.focus({ preventScroll: true });
  };
  // Sticky mobile tabs sit under the (sticky) top bar, whose height changes with width.
  (function trackTopbar() {
    const bar = document.querySelector('.topbar');
    if (!bar) return;
    const sync = () => {
      const pos = getComputedStyle(bar).position;
      document.documentElement.style.setProperty('--topbar-h', (pos === 'sticky' || pos === 'fixed' ? bar.offsetHeight : 0) + 'px');
    };
    sync();
    if (typeof ResizeObserver === 'function') new ResizeObserver(sync).observe(bar);
    window.addEventListener('resize', sync);
  })();
  /**
   * Section switch at every width (shadcn Tabs pattern): no re-render, roving tabindex,
   * one panel shown by class. The rail (desktop) and the tab bar (mobile) are two views
   * of the same state. focus: 'tab' (arrow keys on the tab bar) or 'heading' (rail, previous / next).
   */
  window.setMarketTab = function (id, focus) {
    marketTab = id;
    const root = document.querySelector('#marketWorkspace .mx');
    if (!root) return;
    root.dataset.tab = id;
    root.querySelectorAll('.mx-tab').forEach(tab => {
      const on = tab.dataset.mxTab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus === 'tab') tab.focus();
    });
    const railLinks = [...root.querySelectorAll('[data-mx-target]')];
    const activeIdx = railLinks.findIndex(a => a.dataset.mxTarget === id);
    railLinks.forEach((a, i) => a.classList.toggle('done', i < activeIdx));
    root.querySelectorAll('[data-mx-target]').forEach(a => {
      const on = a.dataset.mxTarget === id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    root.querySelectorAll('.mx-sec').forEach(sec => sec.classList.toggle('is-active', sec.id === id));
    const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
    const main = root.querySelector('.mx-main');
    const top = main ? main.getBoundingClientRect().top : 0;
    // Bring the new section's top into view only when it starts above the viewport.
    if (top < head) window.scrollTo({ top: Math.max(0, top + window.scrollY - head - 8), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (focus === 'heading') {
      const h = root.querySelector(`.mx-head[data-for="${id}"] .mi-section-title`) || root.querySelector(`#${id} .mi-section-title`);
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
  };
  window.marketTabKey = function (e) {
    const tabs = [...document.querySelectorAll('#marketWorkspace .mx-tab')];
    const i = tabs.findIndex(x => x.dataset.mxTab === marketTab);
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n == null) return;
    e.preventDefault();
    setMarketTab(tabs[n].dataset.mxTab, 'tab');
  };

  /** Partner Discovery: view-only bypass of objective type filter (not persisted on the case). */
  let pdIgnoreRoleFilter = false;
  let pdRoleFilterCaseKey = '';

  /** Trade Preparation steps — same shell pattern as Market Intelligence, separate tab state. */
  let tradeTab = 'tp-classification';
  const TRADE_STEPS = [
    ['tp-classification', 'overview', 'tp_sec_classification'],
    ['tp-requirements', 'channels', 'tp_sec_requirements'],
    ['tp-documents', 'competitors', 'tp_sec_documents']
  ];
  window.setTradeTab = function (id, focus) {
    tradeTab = id;
    const root = document.querySelector('#tradeWorkspace .mx');
    if (!root) return;
    root.dataset.tab = id;
    root.querySelectorAll('.mx-tab').forEach(tab => {
      const on = tab.dataset.mxTab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus === 'tab') tab.focus();
    });
    const railLinks = [...root.querySelectorAll('[data-mx-target]')];
    const activeIdx = railLinks.findIndex(a => a.dataset.mxTarget === id);
    railLinks.forEach((a, i) => a.classList.toggle('done', i < activeIdx));
    root.querySelectorAll('[data-mx-target]').forEach(a => {
      const on = a.dataset.mxTarget === id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    root.querySelectorAll('.mx-sec').forEach(sec => sec.classList.toggle('is-active', sec.id === id));
    const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
    const main = root.querySelector('.mx-main');
    const top = main ? main.getBoundingClientRect().top : 0;
    if (top < head) window.scrollTo({ top: Math.max(0, top + window.scrollY - head - 8), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (focus === 'heading') {
      const h = root.querySelector(`#${id} .mi-section-title`);
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
  };
  window.tradeTabKey = function (e) {
    const tabs = [...document.querySelectorAll('#tradeWorkspace .mx-tab')];
    const i = tabs.findIndex(x => x.dataset.mxTab === tradeTab);
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n == null) return;
    e.preventDefault();
    setTradeTab(tabs[n].dataset.mxTab, 'tab');
  };

  /** Case identity card for page headers: a made-up logo built from the company's
   *  initials (no real brand), the company name, the goods corridor and the goal. */
  const CI_PALETTES = [['#0f6f68', '#14a092'], ['#17324d', '#2f6690'], ['#5b3d8a', '#8a62c4'], ['#8a4b12', '#c7792a']];
  let caseLogoSeq = 0;
  function caseLogoSvg(name, size = 52) {
    const clean = String(name || '').replace(/\b(GmbH|AG|KG|PT|Tbk|CV|Ltd|Co|Inc)\b\.?/gi, '').trim();
    const words = clean.split(/[\s\-_.]+/).filter(Boolean);
    const initials = ((words[0] || '?')[0] + (words[1] ? words[1][0] : (words[0] || '').slice(1, 2))).toUpperCase();
    let h = 0; for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const [a, b] = CI_PALETTES[h % CI_PALETTES.length];
    // Unique per drawing: the same logo can sit in a hidden page header too, and a
    // gradient referenced from a display:none subtree does not paint.
    const gid = 'ciG' + h.toString(36) + '_' + (++caseLogoSeq);
    return `<svg class="ci-logo" width="${size}" height="${size}" viewBox="0 0 52 52" aria-hidden="true" focusable="false">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
      <rect width="52" height="52" rx="14" fill="url(#${gid})"/>
      <path d="M11 44c4-6 9-9 15-9s11 3 15 9" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>
      <text x="26" y="23" text-anchor="middle" dominant-baseline="middle" font-family="Outfit, system-ui, sans-serif" font-size="18" font-weight="800" fill="#fff" letter-spacing=".5">${safe(initials)}</text>
    </svg>`;
  }
  function caseIdentityHtml(c, from, to) {
    const code = x => (x === 'Germany' ? 'DE' : x === 'Indonesia' ? 'ID' : '');
    const name = c.companyName || t('mi_your_company');
    const country = x => `<span class="ci-country"><b>${code(x) || '—'}</b><span>${safe(countryLabel(x) || x || '—')}</span></span>`;
    return `<div class="ci-card">
      ${caseLogoSvg(name)}
      <div class="ci-body">
        <strong class="ci-name">${safe(name)}</strong>
        <div class="ci-route" aria-label="${safe(`${countryLabel(from) || from} → ${countryLabel(to) || to}`)}">${country(from)}<svg class="ci-arrow" width="18" height="10" viewBox="0 0 18 10" aria-hidden="true"><path d="M1 5h15M12 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${country(to)}</div>
        <span class="ci-goal">${t('ci_goal')}: <b>${safe(objectiveLabel(c.objective))}</b></span>
      </div>
    </div>`;
  }

  function renderMarket() {
    const wrap = byId('marketWorkspace');
    if (!wrap) return;
    const c = ensureCase();
    const tradeCtx = TB.resolveCaseTradeContext(c);
    if (byId('marketSector')) byId('marketSector').value = 'Automotive components';
    if (byId('marketDirection')) {
      byId('marketDirection').selectedIndex = tradeCtx.homeCountry === 'Indonesia' ? 1 : 0;
    }

    const groups = TB.caseProductGroups ? TB.caseProductGroups(c) : [];
    if (groups.length > 1 && (marketProductKey == null || !groups.some(g => g.key === marketProductKey))) marketProductKey = 'all';
    const allMode = groups.length > 1 && marketProductKey === 'all';
    const activeGroup = allMode ? groups[0] : (groups.find(g => g.key === marketProductKey) || groups[0] || null);
    if (!allMode) marketProductKey = activeGroup ? activeGroup.key : null;
    const intel = activeGroup ? TB.getMarketIntelligence(c, { productId: activeGroup.products[0].id }) : TB.getMarketIntelligence(c);
    const groupLabel = g => (typeof productsDescriptionL === 'function' ? productsDescriptionL(g.products) : g.products.map(p => p.label).join(', '));
    const needsProduct = !!intel.needsProductSelection || (!intel.productFocus && TB.isGenericProductLabel(c.productDescription));
    const needsCorridor = !!intel.needsCorridor || (!tradeCtx.complete && !needsProduct);
    const productRaw = needsProduct ? '' : (intel.productFocus || c.productDescription || '');
    const product = needsProduct ? '' : (localizedCaseProduct(c) || productRaw);
    const category = needsProduct ? '' : (localizedCaseCategory(c) || intel.productCategory || TB.categoryLabelForProduct(TB.primaryCaseProduct(c)) || '');
    const city = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
    const sourcing = intel.viewMode === 'supplier_landscape' || !!tradeCtx.sourcing;
    const focusCountry = tradeCtx.marketResearchCountry || tradeCtx.targetPartnerCountry || '';
    // Research-reported packs are present even when TAM/growth remain intentionally null
    const hasResearchPack = !needsProduct && !needsCorridor && (
      intel.dataStatus === 'research_reported' ||
      intel.overviewStatus === 'research_reported' ||
      !!(intel.bilateralTrade && intel.bilateralTrade.directions)
    );
    const researchMissing = !needsProduct && !needsCorridor && !hasResearchPack && (
      intel.unavailable ||
      intel.dataStatus === 'unavailable' ||
      intel.matched === false
    );
    // Goods corridor from canonical case context (never invent DE/ID defaults here).
    const goodsFrom = tradeCtx.exportOrigin || '';
    const goodsTo = tradeCtx.importDestination || '';
    const tradeDir = `${goodsFrom} → ${goodsTo}`;
    const inResearchScope = !needsProduct && TB.isCaseInResearchScope(c);
    const outsideScopeBanner = (!needsProduct && product && !inResearchScope)
      ? `<div class="notice scope-banner">${t('mi_outside_scope')}</div>`
      : '';
    const bt = intel.bilateralTrade;
    const corridorKey = goodsFrom === 'Germany' && goodsTo === 'Indonesia'
      ? 'germanyToIndonesia'
      : goodsFrom === 'Indonesia' && goodsTo === 'Germany'
        ? 'indonesiaToGermany'
        : null;
    const tradeChartHtml = (!needsProduct && !needsCorridor && bt && corridorKey)
      ? renderBilateralTradeChart(bt, corridorKey, `${t('mi_bilateral_trade')} · ${tradeDir}`)
      : '';

    const detailProduct = allMode ? product : (activeGroup && groups.length > 1 ? groupLabel(activeGroup) : product);
    const groupIntel = allMode ? groups.map(g => ({ g, gi: TB.getMarketIntelligence(c, { productId: g.products[0].id }) })) : [];
    const dist = distributionContent(c, intel, detailProduct || t('mi_selected_product'));
    if (allMode) {
      // Per-product distribution copy differs — ask for a product card, keep case-level notes.
      dist.productLead = null;
      dist.opportunities = [];
      dist.challenges = [];
      if (groupIntel.length) {
      }
    }
    const strategyTitle = sourcing ? t('mi_sourcing_strategy') : t('mi_entry_strategy');
    const destLabel = countryLabel(c.targetCountry) || c.targetCountry || '';
    const strategies = TB.isInvestmentPath(c)
      ? [
        { id: 'minority', title: lt('mi_strat_minority_title', 'Minority investment'), how: lt('mi_strat_minority_how', 'Acquire a non-controlling stake.') },
        { id: 'jv', title: lt('mi_strat_jv_title', 'Joint venture'), how: lt('mi_strat_jv_how', 'Create or join a shared entity.') },
        { id: 'fdi', title: lt('mi_strat_fdi_title', 'Direct investment'), how: lt('mi_strat_fdi_how', 'Establish foreign-owned presence.') }
      ]
      : TB.entryStrategiesForObjective(c.objective, c.targetCountry).map(s => ({
        ...s,
        title: s.titleKey ? lt(s.titleKey, s.title) : s.title,
        how: s.howKey ? lt(s.howKey, s.how, { dest: destLabel }) : s.how
      }));

    if (byId('marketPageTitle')) {
      byId('marketPageTitle').textContent = needsProduct
        ? t('mi_page_title_incomplete')
        : (needsCorridor
          ? t('mi_page_title_incomplete')
          : (sourcing
            ? t('mi_page_title_sourcing', { product, country: focusCountry })
            : t('mi_page_title', { product, country: focusCountry })));
    }
    if (byId('marketPageLead')) {
      const cityLine = city ? `<br>${t('mi_target_city')}: <strong>${safe(city)}</strong>` : '';
      const meta = needsProduct
        ? t('mi_product_missing_meta')
        : (needsCorridor
          ? t('mi_corridor_missing_meta')
          : `${safe(category)} · ${safe(product)} · ${safe(objectiveLabel(c.objective))}`);
      const arrowTarget = needsCorridor
        ? '—'
        : (sourcing
          ? t('mi_arrow_sourcing', { country: focusCountry })
          : safe(focusCountry));
      byId('marketPageLead').innerHTML = (needsProduct || needsCorridor)
        ? `<strong>${safe(c.companyName || t('mi_your_company'))} → ${arrowTarget}</strong><br>${meta}${cityLine}`
        : caseIdentityHtml(c, goodsFrom, goodsTo);
    }

    const guided = presentationGuided();
    const miGuidedIntro = (!needsProduct && !needsCorridor && guided)
      ? presentationBanner(t('mi_guided_intro', { product: safe(product), country: safe(focusCountry) }))
      : '';
    const miNext = (!needsProduct && !needsCorridor) ? guidedRecommendationCard() : '';

    const pending = t('mi_research_pending');
    const setupCta = `<button class="btn small" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button>`;
    const emptyPanel = msg => `<div class="mx-empty"><div class="mx-empty-art" aria-hidden="true"><i></i><i></i><i></i></div><p>${msg}</p>${needsProduct || needsCorridor ? setupCta : ''}</div>`;
    const secs = [
      ['mx-overview', t('mi_sec_overview')],
      ['mx-distribution', dist.sectionTitle],
      ['mx-strategy', strategyTitle]
    ];
    const secHead = (n, title, lead) => `<header class="mx-sec-head"><span class="mx-num">${String(n).padStart(2, '0')}</span><div><h3 class="mi-section-title">${safe(title)}</h3>${lead ? `<p class="mi-section-lead">${lead}</p>` : ''}</div></header>`;

    if (needsProduct || needsCorridor) {
      const unlocks = [['overview', 'mi_unlock_overview'], ['channels', 'mi_unlock_channels'], ['strategy', 'mi_unlock_strategy']];
      wrap.innerHTML = `<div class="mx mx-blocked"><div class="mx-emptycard" role="status">
        <span class="mx-emptycard-icon">${mxIcon('lock', 22)}</span>
        <h2>${t(needsProduct ? 'mi_empty_title_product' : 'mi_empty_title_corridor')}</h2>
        <p>${needsProduct ? t('mi_complete_product') : safe(tradeCtx.message || t('mi_corridor_incomplete'))}</p>
        <button class="btn" onclick="openOnboarding(true)">${t('mi_complete_setup')} <span aria-hidden="true">→</span></button>
        <div class="mx-unlocks"><p>${t('mi_empty_unlocks')}</p>
          <ul>${unlocks.map(([ic, key]) => `<li><span>${mxIcon(ic)}</span>${t(key)}</li>`).join('')}</ul></div>
      </div></div>`;
      return;
    }
    const tabs = [
      ['mx-overview', 'overview', t('mi_tab_overview')],
      ['mx-distribution', 'channels', t('mi_tab_channels')],
      ['mx-strategy', 'strategy', t('mi_tab_strategy')]
    ];
    if (!tabs.some(x => x[0] === marketTab)) marketTab = 'mx-overview';
    const act = id => (id === marketTab ? ' is-active' : '');
    // One section per page: each ends with a step counter and previous / next.
    const pager = id => {
      const i = secs.findIndex(s => s[0] === id);
      const prev = secs[i - 1], next = secs[i + 1];
      const btn = (s, dir) => `<button type="button" class="mx-pager-btn ${dir}" onclick="setMarketTab('${s[0]}', 'heading')">
          ${dir === 'prev' ? '<span aria-hidden="true">←</span>' : ''}<span><small>${t(dir === 'prev' ? 'mi_pager_prev' : 'mi_pager_next')}</small><b class="mx-pager-name">${safe(s[1])}</b></span>${dir === 'next' ? '<span aria-hidden="true">→</span>' : ''}</button>`;
      return `<div class="mx-pager" data-for="${id}">
        ${prev ? btn(prev, 'prev') : '<span></span>'}
        <span class="mx-pager-step">${t('mi_step_of', { n: i + 1, total: secs.length })}</span>
        ${next ? btn(next, 'next') : '<span></span>'}
      </div>`;
    };


    wrap.innerHTML = `<div class="mx" data-tab="${marketTab}">
      <nav class="mx-rail" aria-label="${t('mi_rail_title')}">
        <p class="mx-rail-title">${t('mi_rail_title')}</p>
        <ol>${secs.map(([id, label], i) => `<li><a href="#${id}" data-mx-target="${id}" class="${id === marketTab ? 'active' : (i < secs.findIndex(s => s[0] === marketTab) ? 'done' : '')}"${id === marketTab ? ' aria-current="step"' : ''} onclick="event.preventDefault();setMarketTab('${id}', 'heading')"><span>${String(i + 1).padStart(2, '0')}</span>${safe(label)}</a></li>`).join('')}</ol>
      </nav>

      <div class="mx-main">
      <div class="mx-pagers">${secs.map(([id]) => pager(id)).join('')}</div>
      <div class="mx-heads"><div class="mx-head" data-for="mx-overview">${secHead(1, t('mi_sec_overview'), needsProduct ? t('mi_product_missing_meta') : '')}</div><div class="mx-head" data-for="mx-distribution">${secHead(2, dist.sectionTitle, needsProduct ? t('mi_product_missing_meta') : '')}</div><div class="mx-head" data-for="mx-strategy">${secHead(3, strategyTitle, '')}</div></div>
      ${groups.length > 1 ? productStripHtml(c, groups, allMode ? null : activeGroup, corridorKey, groupLabel) : ''}
      <div class="mx-tabs" role="tablist" aria-label="${t('mi_tabs_label')}" onkeydown="marketTabKey(event)">
        ${tabs.map(([id, ic, label]) => `<button type="button" role="tab" class="mx-tab" id="tab-${id}" data-mx-tab="${id}" aria-controls="${id}" aria-selected="${id === marketTab}" tabindex="${id === marketTab ? 0 : -1}" onclick="setMarketTab('${id}')">${mxIcon(ic, 15)}<span>${safe(label)}</span></button>`).join('')}
      </div>
      ${needsProduct ? `<div class="notice mi-status-banner mx-banner">${t('mi_complete_product')} ${setupCta}</div>` : ''}
      ${!needsProduct && needsCorridor ? `<div class="notice mi-status-banner mx-banner">${safe(tradeCtx.message || t('mi_corridor_incomplete'))} ${setupCta}</div>` : ''}
      ${!needsProduct && !needsCorridor && researchMissing ? `<div class="notice mi-status-banner">${t('mi_status_banner', { product, country: focusCountry })}</div>` : ''}
      ${outsideScopeBanner}

      <section class="mx-sec mi-section${act('mx-overview')}" id="mx-overview" aria-labelledby="tab-mx-overview" style="--i:0">
        ${miGuidedIntro}
        ${guided ? miNext : ''}
        ${allMode ? compareProductsHtml(groupIntel, corridorKey, groupLabel, { dir: (typeof countryLabel === 'function' ? `${countryLabel(goodsFrom)} → ${countryLabel(goodsTo)}` : tradeDir), sourcing: ['find_manufacturer', 'find_supplier', 'find_tech_partner'].includes(c.objective) }) : `<div class="mx-panel mx-overview-chart">${!needsProduct && tradeChartHtml ? tradeChartHtml : emptyPanel(needsProduct ? t('mi_product_missing_meta') : (needsCorridor ? t('mi_corridor_missing_meta') : t('mi_research_pending')))}</div>`}
        ${!guided ? miNext : ''}
      </section>

      <section class="mx-sec mi-section${act('mx-distribution')}" id="mx-distribution" aria-labelledby="tab-mx-distribution" style="--i:1">
        ${needsProduct ? '' : (() => {
            const GL_ICONS = {
              fact: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
              idea: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
              importer: '<path d="M12 10.189V14"/><path d="M12 2v3"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"/><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
              distributor: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
              wholesaler: '<path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect width="12" height="12" x="6" y="10"/>',
              retailer: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
              workshop: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
              channel: '<circle cx="12" cy="12" r="9"/><path d="m10 8 4 4-4 4"/>',
              start: '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>',
              win: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
              watch: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
            };
            const glIcon = (k, size = 16) => `<span class="mx-gl-ic is-${k}" aria-hidden="true"><svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GL_ICONS[k]}</svg></span>`;
          if (allMode) {
            // Overview: one compact card per product, a few words per line; the full text is one click away.
            const shortL = o => {
              if (o && o.textKey) {
                const k = o.textKey + '_short';
                const v = lt(k, null, o.textVars);
                if (v && v !== k) return v;
              }
              return String(intelTextL(o) || '').split(/\s[—–]\s|[;.]\s/)[0].replace(/\.$/, '');
            };
            const cards = groupIntel.map(({ g, gi }) => {
              const gd = distributionContent(c, gi, groupLabel(g));
              const ch = gd.channels[0], opp = gd.opportunities[0], risk = gd.challenges[0];
              const rows = [
                ch && { k: 'start', label: 'mi_glance_start', text: ch.type, status: ch.status || 'team_assessment' },
                opp && { k: 'win', label: 'mi_glance_win', text: shortL(opp), status: opp.status },
                risk && { k: 'watch', label: 'mi_glance_watch', text: shortL(risk), status: risk.status }
              ].filter(Boolean);
              const st = [...new Set(rows.map(r => r.status).filter(Boolean))];
              const shared = st.length === 1 ? st[0] : '';
              return `<article class="mx-gl-card">
                <header class="mx-gl-head">${productIcon(g.key)}<h4>${safe(groupLabel(g))}</h4></header>
                ${rows.length ? `<ul class="mx-gl-list">${rows.map(r => `<li class="is-${r.k}">${glIcon(r.k)}<div><span class="mx-gl-label">${t(r.label)}</span><span class="mx-gl-text">${safe(r.text)}</span>${shared ? '' : intelStatusPill(r.status)}</div></li>`).join('')}</ul>` : `<p class="mx-gl-none">${pending}</p>`}
                <button type="button" class="mx-gl-more" data-key="${safe(g.key)}" onclick="setMarketProduct(this.dataset.key)">${t('mi_glance_details')}<span aria-hidden="true">→</span></button>
                ${shared ? `<p class="mx-gl-status">${intelStatusPill(shared)}</p>` : ''}
              </article>`;
            }).join('');
            return `<div class="mx-gl">${cards}</div>`;
          }
          const sourcedParts = dist.productLead ? [].concat(dist.productLead.sourced || []).filter(p => p && p.text) : [];
          const assess = dist.productLead && dist.productLead.assessment && dist.productLead.assessment.text ? dist.productLead.assessment : null;
          const chKind = raw => { const r = String(raw || '').toLowerCase();
            return r.includes('import') ? 'importer' : r.includes('distribut') ? 'distributor' : r.includes('wholesal') ? 'wholesaler' : r.includes('retail') ? 'retailer' : r.includes('workshop') || r.includes('repair') ? 'workshop' : 'channel'; };
          const sharedStatus = items => { const st = [...new Set(items.map(i => i.status).filter(Boolean))]; return st.length === 1 ? st[0] : ''; };
          // Each block opens and closes; which ones are open survives re-renders (product or language switch).
          const acc = (key, k, title, n, status, body) => `<details class="mx-acc is-${k}" data-acc="${key}"${mxAccOpen.has(key) ? ' open' : ''} ontoggle="mxAccToggle(this)">
            <summary>${glIcon(k, 18)}<span class="mx-acc-title">${title}${n ? ` <span class="mx-dist-count">${n}</span>` : ''}</span>${status ? `<span class="mx-acc-status">${intelStatusPill(status)}</span>` : ''}<span class="mx-acc-chev" aria-hidden="true"></span></summary>
            <div class="mx-acc-body">${body}</div>
          </details>`;
          const list = items => {
            const shared = sharedStatus(items);
            return { shared, html: `<ul class="mx-acc-list">${items.length ? items.map(o => `<li>${shared ? '' : intelStatusPill(o.status)}${safe(intelTextL(o))}</li>`).join('') : `<li class="none">${pending}</li>`}</ul>` };
          };
          const parts = [];
          if (!sourcing && sourcedParts.length) {
            const sh = sharedStatus(sourcedParts);
            parts.push(acc('fact', 'fact', t('mi_dd_fact'), 0, sh, sourcedParts.map(p => `<p>${sh ? '' : intelStatusPill(p.status)}${safe(p.text)}</p>`).join('')));
          }
          if (!sourcing && assess) parts.push(acc('idea', 'idea', t('mi_dd_meaning'), 0, assess.status, `<p>${safe(assess.text)}</p>`));
          const opp = list(dist.opportunities), risk = list(dist.challenges);
          parts.push(acc('win', 'win', t('mi_opportunities'), dist.opportunities.length, opp.shared, opp.html));
          parts.push(acc('watch', 'watch', t('mi_challenges'), dist.challenges.length, risk.shared, risk.html));
          const chTitle = sourcing ? t('mi_supplier_channels') : t('mi_dd_channels_title');
          parts.push(acc('channels', 'channel', chTitle, dist.channels.length, sourcing ? '' : (sharedStatus(dist.channels) || 'team_assessment'),
            `${sourcing ? '' : `<p class="mx-acc-help">${t('mi_dd_channels_help', { country: countryLabel(c.targetCountry) })}</p>`}
            <ol class="mx-dd-channels">${dist.channels.map(ch => `<li>${glIcon(chKind(ch.rawType || ch.type), 18)}<div><strong>${safe(ch.type)}</strong><span>${safe(ch.relevance || '')}</span></div></li>`).join('')}</ol>`));
          return `<div class="mx-accs">${parts.join('')}</div>`;
        })()}
      </section>

      <section class="mx-sec mi-section${act('mx-strategy')}" id="mx-strategy" aria-labelledby="tab-mx-strategy" style="--i:2">
        ${groups.length > 1 ? `<div class="mx-st-scope">
          <p><strong>${t('mi_st_scope', { n: groups.length })}</strong> ${t('mi_st_scope_note')}</p>
          <ul class="mx-st-chips">${groups.map(g => `<li>${productIcon(g.key, 16)}<span>${safe(groupLabel(g))}</span></li>`).join('')}</ul>
        </div>` : ''}
        <div class="mx-st-grid" role="radiogroup" aria-label="${t('mi_strategy_pick')}">
          ${strategies.map(s => {
            const on = c.entryStrategy === s.id;
            const pros = s.pros ? lt(`mi_strat_${s.id}_pros`, s.pros) : '';
            const risks = s.risks ? lt(`mi_strat_${s.id}_risks`, s.risks) : '';
            const check = s.investigate ? lt(`mi_strat_${s.id}_check`, s.investigate.join(', ')) : '';
            return `<button type="button" role="radio" class="strategy-opt mx-st-card${on ? ' selected' : ''}" onclick="selectEntryStrategy('${s.id}')" aria-checked="${on}">
              <span class="mx-st-top"><span class="mx-radio" aria-hidden="true"></span><span class="mx-st-name">${safe(s.title)}</span>${on ? `<span class="mx-st-badge">${t('mi_st_selected')}</span>` : ''}</span>
              <span class="mx-st-how">${safe(s.how)}</span>
              ${pros || risks ? `<span class="mx-st-pr">
                ${pros ? `<span class="mx-st-row is-win">${glIconStatic('win')}<span><b>${t('mi_st_pros')}</b>${safe(pros)}</span></span>` : ''}
                ${risks ? `<span class="mx-st-row is-watch">${glIconStatic('watch')}<span><b>${t('mi_st_risks')}</b>${safe(risks)}</span></span>` : ''}
              </span>` : ''}
              ${check ? `<span class="mx-st-check"><b>${t('mi_st_check')}</b> ${safe(check)}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
        ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('sales_route', 'ex_lead_route') : ''}
      </section>

      <div class="mx-next brief-box mi-footer-actions">
        <div>
          <h3>${t('mi_ready_next')}</h3>
          <p>${needsProduct ? t('mi_product_missing_meta') : `${safe(product)} · ${safe(focusCountry)}${city ? ` · ${safe(city)}` : ''}`}</p>
        </div>
        <div class="mi-brief-actions">
          <button class="btn outline" onclick="saveMarketStrategy()"><span class="mx-long">${t('mi_save_strategy')}</span><span class="mx-short">${t('mi_save_short')}</span></button>
          <button class="btn" onclick="continueFromMarket()"><span class="mx-long">${t('mi_continue_trade')}</span><span class="mx-short">${t('mi_next_short')}</span> <span aria-hidden="true">→</span></button>
        </div>
      </div>
      </div>
    </div>`;
  }

  function selectEntryStrategy(id) {
    const c = ensureCase();
    c.entryStrategy = id;
    c.marketResearch.status = 'in_progress';
    c.marketResearch.productFocus = TB.getMarketIntelligence(c).productFocus || c.productDescription || '';
    c.marketResearch.destinationCountry = c.targetCountry;
    touchCase(c); persist(); renderMarket(); toast(t('toast_mi_strategy'));
  }

  function saveMarketStrategy() {
    const c = ensureCase();
    const intel = TB.getMarketIntelligence(c);
    if (!c.entryStrategy) {
      toast(t('toast_mi_need_strategy'));
      return;
    }
    c.marketResearch.productFocus = intel.productFocus || c.productDescription || '';
    c.marketResearch.destinationCountry = c.targetCountry;
    c.marketResearch.status = 'in_progress';
    const line = `Entry strategy: ${strategyLabel(c.entryStrategy)} · ${c.marketResearch.productFocus} · ${c.targetCountry}`;
    if (!c.marketResearch.findings.includes(line)) c.marketResearch.findings.push(line);
    touchCase(c); persist(); toast(t('toast_mi_strategy_saved')); renderMarket();
  }

  function saveKeyFindings() { saveMarketStrategy(); }
  function saveMarketOverview() { saveMarketStrategy(); }
  function saveOpportunitiesAndRisks() { saveMarketStrategy(); }
  function saveMarketNotes() {}
  function addAllMeetingQuestions() {}
  function saveFinding(text) {
    const c = ensureCase();
    if (text && !c.marketResearch.findings.includes(text)) c.marketResearch.findings.push(text);
    touchCase(c); persist();
  }
  function addResearchQuestion(q) {
    const c = ensureCase();
    if (q && !c.marketResearch.questions.includes(q)) c.marketResearch.questions.push(q);
    touchCase(c); persist();
  }
  function addPartnerCriterion(crit) {
    const c = ensureCase();
    if (!c.partnerCriteria.includes(crit)) c.partnerCriteria.push(crit);
    touchCase(c); persist(); renderPartners();
  }
  function addMeetingQuestion(q) {
    const c = ensureCase();
    if (!c.tradePreparation.unresolvedQuestions.includes(q)) c.tradePreparation.unresolvedQuestions.push(q);
    touchCase(c); persist();
  }

  function continueFromMarket() {
    const c = ensureCase();
    if (TB.isInvestmentPath(c)) go('readiness');
    else go('trade');
  }

  function partnersPageTitleForObjective() {
    // Keep module naming consistent with Journey Guide / sidebar (Partner Discovery)
    return t('title_partners');
  }

  function partnerCitiesForCountry(country) {
    if (typeof TB.citiesForCountry === 'function') return TB.citiesForCountry(country);
    if (country === 'Germany') return ['Berlin', 'Frankfurt', 'Hamburg', 'Munich', 'Stuttgart'];
    if (country === 'Indonesia') return ['Jakarta', 'Bekasi', 'Bandung', 'Karawang', 'Surabaya'];
    return [];
  }

  function lockedPartnerCountry(c) {
    const caseObj = c || (typeof ensureCase === 'function' ? ensureCase() : null);
    const ctx = caseObj && TB.resolveCaseTradeContext
      ? TB.resolveCaseTradeContext(caseObj)
      : null;
    return ctx?.targetPartnerCountry
      || (window.state?.role === 'indonesian' ? 'Germany' : 'Indonesia');
  }

  function pdTypeLabel(type) {
    const map = {
      'Distribution partner': 'pd_type_distribution', 'Manufacturing partner': 'pd_type_manufacturing', Buyer: 'pd_type_buyer',
      'Technology supplier': 'pd_type_technology', 'Commercial agent': 'pd_type_agent', 'Service partner': 'pd_type_service'
    };
    return map[type] ? t(map[type]) : type;
  }

  function localizePartnerFilterChrome() {
    const setLabel = (forId, key, ariaKey) => {
      const lab = document.querySelector(`label[for="${forId}"]`);
      if (lab) lab.textContent = t(key);
      const el = byId(forId);
      if (el) el.setAttribute('aria-label', t(ariaKey || key));
    };
    setLabel('partnerCategory', 'pd_filter_category');
    setLabel('partnerProduct', 'pd_filter_product');
    setLabel('partnerType', 'pd_filter_type', 'pd_filter_role');
    setLabel('partnerCountry', 'pd_filter_country');
    setLabel('partnerCity', 'pd_filter_city');

    const typeEl = byId('partnerType');
    if (typeEl) {
      const cur = typeEl.value || 'all';
      const typeOpts = [
        ['all', 'pd_all_roles'],
        ['Distribution partner', 'pd_type_distribution'],
        ['Manufacturing partner', 'pd_type_manufacturing'],
        ['Buyer', 'pd_type_buyer'],
        ['Technology supplier', 'pd_type_technology'],
        ['Commercial agent', 'pd_type_agent'],
        ['Service partner', 'pd_type_service']
      ];
      typeEl.innerHTML = typeOpts.map(([value, key]) => `<option value="${value}">${t(key)}</option>`).join('');
      typeEl.value = Array.from(typeEl.options).some(o => o.value === cur) ? cur : 'all';
    }

    // Country is locked to the Partnership Case target corridor — not a free directory switch.
    const countryEl = byId('partnerCountry');
    const partnerCountry = lockedPartnerCountry();
    if (countryEl) {
      const label = partnerCountry === 'Germany'
        ? t('country_germany')
        : partnerCountry === 'Indonesia'
          ? t('country_indonesia')
          : (partnerCountry || '—');
      countryEl.innerHTML = partnerCountry
        ? `<option value="${partnerCountry}">${label}</option>`
        : `<option value="">—</option>`;
      countryEl.value = partnerCountry || '';
      countryEl.disabled = true;
      countryEl.title = t('pd_country_locked_hint');
      countryEl.setAttribute('aria-readonly', 'true');
      delete countryEl.dataset.userSet;
    }

    const cityEl = byId('partnerCity');
    if (cityEl) {
      const cur = cityEl.value || 'all';
      const cities = partnerCitiesForCountry(partnerCountry);
      cityEl.innerHTML = `<option value="all">${t('pd_whole_country')}</option>` +
        cities.map(city => `<option value="${city}">${city}</option>`).join('');
      cityEl.value = (cur === 'all' || cities.includes(cur)) ? cur : 'all';
    }
  }

  function fillPartnerFilterOptions(c) {
    localizePartnerFilterChrome();
    const catSel = byId('partnerCategory');
    const prodSel = byId('partnerProduct');
    if (catSel) {
      const cur = catSel.value || 'all';
      catSel.innerHTML = `<option value="all">${t('pd_all_categories')}</option>` +
        (TB.PRODUCT_CATEGORIES || []).map(cat => `<option value="${cat.id}">${safe(typeof categoryLabelL === 'function' ? categoryLabelL(cat.id, cat.label) : cat.label)}</option>`).join('');
      catSel.value = Array.from(catSel.options).some(o => o.value === cur) ? cur : 'all';
    }
    if (prodSel) {
      // Item 1: only the case's own products, plus "all case products" when there are several.
      const cur = prodSel.value || 'all';
      const caseProducts = (TB.caseProductEntries ? TB.caseProductEntries(c || ensureCase()) : []).filter(p => p.id && !p.custom);
      prodSel.innerHTML = (caseProducts.length > 1 ? `<option value="case_all">${t('pd_all_case_products', { n: caseProducts.length })}</option>` : '')
        + (caseProducts.length ? '' : `<option value="all">${t('pd_all_products')}</option>`)
        + caseProducts.map(p => `<option value="${p.id}">${safe(typeof productLabelL === 'function' ? productLabelL(p.id, p.label) : p.label)}</option>`).join('');
      prodSel.value = Array.from(prodSel.options).some(o => o.value === cur) ? cur : (prodSel.options[0]?.value || 'all');
    }
  }

  function syncPartnerFiltersFromCase(opts = {}) {
    const c = ensureCase();
    const primary = TB.primaryCaseProduct(c);
    const caseChanged = byId('partnerFilters') && byId('partnerFilters').dataset.caseId !== c.id;
    if (caseChanged) {
      ['partnerCity', 'partnerType', 'partnerCategory', 'partnerProduct', 'partnerCountry'].forEach(id => {
        const el = byId(id); if (el) delete el.dataset.userSet;
      });
      if (byId('partnerFilters')) byId('partnerFilters').dataset.caseId = c.id;
      opts = { ...opts, force: true };
    }
    if (byId('partnerSector')) byId('partnerSector').value = 'Automotive';
    // Always lock Country to case target before rebuilding city options.
    if (byId('partnerCountry')) delete byId('partnerCountry').dataset.userSet;
    fillPartnerFilterOptions(c);
    // City ranks results by default — whole country unless user narrowed the filter
    if (byId('partnerCity') && (opts.force || byId('partnerCity').dataset.userSet !== '1')) {
      byId('partnerCity').value = 'all';
    }
    if (byId('partnerType') && (opts.force || byId('partnerType').dataset.userSet !== '1')) {
      const preferred = TB.defaultPartnerTypeForObjective(c.objective);
      const typeEl = byId('partnerType');
      typeEl.value = Array.from(typeEl.options).some(o => o.value === preferred) ? preferred : 'all';
    }
    if (byId('partnerCategory') && (opts.force || byId('partnerCategory').dataset.userSet !== '1')) {
      byId('partnerCategory').value = (primary && primary.categoryId) || (primary && primary.family) || 'all';
      fillPartnerFilterOptions(c);
    }
    if (byId('partnerProduct') && (opts.force || byId('partnerProduct').dataset.userSet !== '1')) {
      const nCase = (TB.caseProductEntries ? TB.caseProductEntries(c) : []).filter(p => p.id && !p.custom).length;
      byId('partnerProduct').value = nCase > 1 ? 'case_all' : ((primary && primary.id) || 'all');
    }
    if (byId('partnerFilterHint')) {
      const ctx = TB.resolveCaseTradeContext(c);
      const city = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
      const countryRaw = ctx.targetPartnerCountry || lockedPartnerCountry(c) || '—';
      const country = typeof countryLabel === 'function' ? countryLabel(countryRaw) : countryRaw;
      const roles = (TB.partnerTypesForObjective(c.objective) || []).map(pdTypeLabel).join(', ');
      const cityHint = city
        ? ` · ${safe(t('pd_preferred_city_sort', { city, country }))}`
        : '';
      byId('partnerFilterHint').innerHTML = !ctx.targetPartnerCountry
        ? safe(t('pd_corridor_incomplete'))
        : `<strong class="pd-searching">${safe(t('pd_searching_in', { country }))}</strong>
           <span class="mi-meta">${safe(t('pd_searching_roles', { roles }))}${cityHint}</span>
           <button type="button" class="linklike" onclick="openOnboarding(true)">${safe(t('pd_change_in_setup'))}</button>`;
    }
  }

  window.goToPartnerDiscovery = function () {
    const c = ensureCase();
    const intel = TB.getMarketIntelligence(c);
    const hint = intel.potentialPartnersHint || {};
    // Reset Country too — otherwise a manual Country override can leave the wrong corridor cities.
    ['partnerCity', 'partnerType', 'partnerCategory', 'partnerProduct', 'partnerCountry'].forEach(id => {
      const el = byId(id); if (el) delete el.dataset.userSet;
    });
    syncPartnerFiltersFromCase({ force: true });
    if (!c.partnerCriteria.includes('product-family fit') && (intel.productFocus || c.productDescription)) {
      c.partnerCriteria.push('product-family fit');
    }
    c.marketResearch.lastPartnerHandoff = {
      country: hint.country || c.targetCountry,
      partnerTypes: hint.partnerTypes || TB.partnerTypesForObjective(c.objective) || [],
      product: intel.productFocus || c.productDescription,
      at: new Date().toISOString()
    };
    touchCase(c); persist();
    go('partners');
    toast(t('toast_mi_partners'));
  };

  function newPartnershipCase() {
    const name = prompt(t('prompt_new_case'), window.state.profile?.companyName || t('prompt_new_case_default'));
    if (name === null) return;
    createNewCaseFromProfile({ companyName: name.trim() || t('prompt_new_case_default') });
    go('market');
    toast(t('toast_case_ready'));
  }

  function syncCaseToTradeForm() {
    const c = ensureCase();
    if (byId('productName')) byId('productName').value = c.productDescription || '';
    if (byId('productUse')) byId('productUse').value = c.tradePreparation.productUse || '';
    if (byId('hsCodeInput')) byId('hsCodeInput').value = c.tradePreparation.hsCode || '';
    if (byId('tradeDirection')) byId('tradeDirection').selectedIndex = c.originCountry === 'Indonesia' ? 1 : 0;
  }

  function applicabilityLabel(a) {
    const map = {
      required: t('tp_app_required'),
      conditional: t('tp_app_conditional'),
      needs_verification: t('tp_app_needs_verification'),
      not_applicable: t('tp_app_not_applicable')
    };
    return map[a] || a;
  }

  let tpQSeq = 0;
  /** "?" tooltip for jargon, same look as Market Intelligence. */
  const tpQ = (term, text) => { const id = `tpq-${++tpQSeq}`; return `<span class="mx-q"><button type="button" class="mx-q-btn" aria-label="${safe(t('mi_q_label', { term }))}" aria-describedby="${id}">?</button><span class="mx-q-tip" role="tooltip" id="${id}">${safe(text)}</span></span>`; };

  /** Two states only: Completed (stored as 'ready') or Not completed (anything else). */
  const tpIsDone = status => status === 'ready';
  const tpDoneLabel = status => t(tpIsDone(status) ? 'tp_done_yes' : 'tp_done_no');

  function prepStatusToggle(itemId, current, labelId) {
    const done = tpIsDone(current);
    const btn = (val, on, key, icon) =>
      `<button type="button" class="tp-seg-btn${on ? ' on' : ''}${val === 'ready' ? ' is-done' : ''}" aria-pressed="${on}" onclick="setPrepItemStatus('${itemId}', '${val}')">${icon}${t(key)}</button>`;
    return `<div class="tp-seg" role="group"${labelId ? ` aria-labelledby="${labelId}"` : ` aria-label="${t('tp_col_status')}"`}>
      ${btn('not_started', !done, 'tp_done_no', '')}${btn('ready', done, 'tp_done_yes', window.tbIcon ? window.tbIcon('check', 14) : '')}
    </div>`;
  }

  function tariffDisplay(m) {
    if (!m || m.value == null) {
      const st = (m && m.status) || 'pending_research';
      if (st === 'unavailable') return t('tp_tariff_pending');
      return t('tp_tariff_pending');
    }
    return String(m.value);
  }

  let tpProductNames = new Map();

  /** Drawer state survives re-renders after status/note edits. */
  let tpDrawerState = null; // { kind: 'req'|'doc'|'cls', id }
  let tpReqFilters = { q: '' };

  /**
   * Presentation-only action metadata for Import Requirements.
   * Does not change applicability enums or invent legal conclusions.
   * category: official | partner | specialist | docs | shipment
   * primary: open_source | ask_partner | view_checklist | update_prep | view_shipment | review_details
   */
  const TP_KEY_REQ_IDS = ['id_sni', 'id_npb', 'id_ls'];

  const TP_ACTION_GROUPS = [
    { id: 'official', key: 'tp_act_grp_official', icon: 'external' },
    { id: 'partner', key: 'tp_act_grp_partner', icon: 'users' },
    { id: 'specialist', key: 'tp_act_grp_specialist', icon: 'search' },
    { id: 'docs', key: 'tp_act_grp_docs', icon: 'file' },
    { id: 'shipment', key: 'tp_act_grp_shipment', icon: 'truck' }
  ];

  const TP_ACTION_META = {
    id_nib_api: { category: 'partner', primary: 'ask_partner', askWhom: 'partner' },
    id_api: { category: 'partner', primary: 'ask_partner', askWhom: 'partner' },
    id_btki: { category: 'specialist', primary: 'view_checklist', dependsOnCls: true, askWhom: 'broker' },
    id_pi: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    id_ls: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    id_sni: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    id_npb: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    id_product_restrictions: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    id_pib: { category: 'shipment', primary: 'view_shipment', askWhom: 'broker' },
    id_product_specs: { category: 'docs', primary: 'update_prep', askWhom: 'partner' },
    de_eori: { category: 'partner', primary: 'ask_partner', askWhom: 'partner' },
    de_cn_taric: { category: 'specialist', primary: 'view_checklist', dependsOnCls: true, askWhom: 'broker' },
    de_customs_declaration: { category: 'shipment', primary: 'view_shipment', askWhom: 'broker' },
    de_ics2_ens: { category: 'shipment', primary: 'view_shipment', askWhom: 'broker' },
    de_duties_vat: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    de_gsp_rex: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    de_product_regs: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    de_type_approval: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    de_import_restrictions: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    de_conformity: { category: 'docs', primary: 'update_prep', askWhom: 'adviser' },
    de_iatf_iso: { category: 'partner', primary: 'ask_partner', askWhom: 'buyer' },
    brake_approval_id: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    filter_lartas_id: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    shock_lartas_id: { category: 'official', primary: 'open_source', dependsOnCls: true, askWhom: 'adviser' },
    brake_r90_de: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    filter_specs: { category: 'docs', primary: 'update_prep', askWhom: 'buyer' },
    shock_replacement_de: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    shock_modified_de: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    shock_electronic_de: { category: 'official', primary: 'open_source', askWhom: 'adviser' },
    suspension_compat: { category: 'docs', primary: 'update_prep', askWhom: 'buyer' }
  };

  const TP_ACTION_ICONS = {
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'
  };

  function tpActionIcon(id, size = 16) {
    const paths = TP_ACTION_ICONS[id] || TP_ACTION_ICONS.search;
    return `<svg class="tp-act-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  function tpActionMeta(item) {
    return TP_ACTION_META[item.id] || { category: 'official', primary: 'review_details' };
  }

  function tpActionTitle(item) {
    const key = 'tp_act_' + item.id;
    const translated = t(key);
    if (translated && translated !== key) return translated;
    return reqFieldL(item, 'shortLabel') || reqFieldL(item, 'name');
  }

  function tpActionCategoryId(item) {
    return tpActionMeta(item).category || 'official';
  }

  function tpPrimaryActionLabel(primary) {
    const map = {
      open_source: t('tp_cta_check_official'),
      ask_partner: t('tp_cta_ask_partner'),
      view_checklist: t('tp_cta_view_checklist'),
      update_prep: t('tp_cta_update_prep'),
      view_shipment: t('tp_cta_view_shipment'),
      review_details: t('tp_cta_review_details')
    };
    return map[primary] || map.review_details;
  }

  function tpClassificationReady(prep) {
    const products = (prep && prep.products) || [];
    if (!products.length) return false;
    return products.every(p => p.status === 'user_proposed' || p.status === 'verified_with_evidence');
  }

  function copyTpQuestion(id) {
    const c = ensureCase();
    const prep = TB.getTradePreparation(c);
    const item = (prep.requirements || []).find(x => x.id === id);
    const q = item ? reqFieldL(item, 'remainingQuestion') : '';
    if (!q) {
      toast(t('toast_clip'));
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(q).then(() => toast(t('toast_tp_question_copied'))).catch(() => toast(t('toast_clip')));
    } else {
      toast(t('toast_clip'));
    }
  }
  window.copyTpQuestion = copyTpQuestion;

  function ensureTpDrawerHost() {
    let back = byId('tpDrawerBack');
    if (back) return back;
    back = document.createElement('div');
    back.id = 'tpDrawerBack';
    back.className = 'tp-drawer-back';
    back.setAttribute('aria-hidden', 'true');
    back.onclick = e => { if (e.target === back) closeTpDrawer(); };
    document.body.appendChild(back);
    return back;
  }

  function closeTpDrawer() {
    tpDrawerState = null;
    const back = byId('tpDrawerBack');
    if (!back) return;
    back.classList.remove('show');
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = '';
  }

  const hsPlain = code => String(code || '').replace(/\./g, '');
  function openTpDrawer(kind, id) {
    tpDrawerState = { kind, id };
    renderTradeWorkspace();
    paintTpDrawer();
  }
  window.openTpDrawer = openTpDrawer;
  window.closeTpDrawer = closeTpDrawer;

  function tpCommercialPracticeSource(item) {
    const TD = window.TBTradeData;
    const commercial = TD && TD.DOC_COMMERCIAL_PRACTICE;
    const raw = item && item.verificationSource;
    const label = item ? reqFieldL(item, 'verificationSource') : '';
    return !!(commercial && (raw === commercial || label === commercial));
  }

  function tpSourceDateLine(item, labelKey) {
    if (!item) return '';
    if (item.lastVerificationDate) {
      return `<p class="mi-meta">${t(labelKey)}: ${safe(item.lastVerificationDate)}</p>`;
    }
    if (tpCommercialPracticeSource(item)) {
      return `<p class="mi-meta">${t(labelKey)}: ${t('tp_not_applicable')}</p>`;
    }
    return '';
  }

  function paintTpDrawer() {
    if (!tpDrawerState) { closeTpDrawer(); return; }
    const c = ensureCase();
    const prep = TB.getTradePreparation(c);
    const back = ensureTpDrawerHost();
    let title = '';
    let body = '';
    let foot = `<button type="button" class="btn outline" onclick="closeTpDrawer()">${t('tp_close_drawer')}</button>`;

    if (tpDrawerState.kind === 'req') {
      const item = (prep.requirements || []).find(x => x.id === tpDrawerState.id);
      if (!item) { closeTpDrawer(); return; }
      const meta = tpActionMeta(item);
      const actTitle = tpActionTitle(item);
      const abbr = item.abbreviation ? `<span class="tp-abbr">${safe(item.abbreviation)}</span> ` : '';
      title = `${abbr}${safe(actTitle)}`;
      const src = item.verificationSource
        ? (item.sourceUrl
          ? `<a href="${safe(item.sourceUrl)}" target="_blank" rel="noopener">${safe(item.verificationSource)} ↗</a>`
          : safe(item.verificationSource))
        : '—';
      const primary = meta.primary || 'review_details';
      let recommendedCta = '';
      if (primary === 'open_source' && item.sourceUrl) {
        recommendedCta = `<a class="btn small" href="${safe(item.sourceUrl)}" target="_blank" rel="noopener">${safe(tpPrimaryActionLabel(primary))} ↗</a>`;
      } else if (primary === 'ask_partner' && item.remainingQuestion) {
        recommendedCta = `<button type="button" class="btn small" onclick="copyTpQuestion('${item.id}')">${t('tp_cta_copy_question')}</button>`;
      } else {
        recommendedCta = `<p class="mi-meta">${safe(tpPrimaryActionLabel(primary))}</p>`;
      }
      const clsGap = meta.dependsOnCls && !tpClassificationReady(prep);
      body = `
        <div class="tp-drawer-action">
          <h4>${t('tp_drawer_recommended')}</h4>
          <p>${safe(actTitle)}</p>
          <div class="tp-drawer-cta">${recommendedCta}</div>
          ${clsGap ? `<p class="tp-dep-note">${t('tp_dep_cls')}</p>` : ''}
        </div>
        ${item.remainingQuestion ? `<div><h4>${t('tp_drawer_open_q')}${meta.askWhom ? ` <span class="tp-ask-tag">${safe(t('tp_ask_' + meta.askWhom))}</span>` : ''}</h4><p>${safe(reqFieldL(item, 'remainingQuestion'))}</p>
          <button type="button" class="btn small outline" onclick="copyTpQuestion('${item.id}')">${t('tp_cta_copy_question')}</button></div>` : ''}
        ${item.why ? `<div><h4>${t('tp_drawer_why')}</h4><p>${safe(reqFieldL(item, 'why'))}</p></div>` : ''}
        ${item.when ? `<div><h4>${t('tp_drawer_when')}</h4><p>${safe(reqFieldL(item, 'when'))}</p></div>` : ''}
        <div><h4>${t('tp_col_responsible')}</h4><p>${safe(reqFieldL(item, 'responsible'))}</p></div>
        ${item.what ? `<div><h4>${t('tp_drawer_what')}</h4><p>${safe(reqFieldL(item, 'what'))}</p></div>` : ''}
        ${item.researchNote ? `<div><h4>${t('tp_drawer_research')}</h4><p>${safe(reqFieldL(item, 'researchNote'))}</p></div>` : ''}
        <div><h4>${t('tp_drawer_source')}</h4><p>${src}</p>
          ${tpSourceDateLine(item, 'tp_research_reviewed')}
          <p class="mi-meta">${t('tp_research_date_note')}</p></div>
        <div><h4>${t('tp_col_applicability')}</h4>
          <p class="tp-app-muted">${safe(applicabilityLabel(item.applicability))}</p>
          ${item.gateNote ? `<p class="mi-meta">${item.dueState === 'not_due_yet' ? t('tp_not_due_yet') + ': ' : ''}${safe(item.gateNote)}</p>` : ''}
          ${(() => { const ek = 'tp_app_explain_' + item.applicability; const ev = t(ek); return ev && ev !== ek ? `<p class="mi-meta">${safe(ev)}</p>` : ''; })()}
        </div>
        <div><h4>${t('tp_drawer_prep')}</h4>
          <p class="mi-meta">${t('tp_prep_not_legal')}</p>
          <div class="formgroup"><span class="tp-seg-label" id="tpDrawerStatusLbl">${t('tp_col_status')}</span>
            ${prepStatusToggle(item.id, item.prepStatus, 'tpDrawerStatusLbl')}</div>
          <div class="formgroup"><label for="tpDrawerNotes">${t('tp_col_notes')}</label>
            <input id="tpDrawerNotes" class="tp-note" value="${safe(item.notes || '')}" placeholder="${t('tp_notes_ph')}" onchange="setPrepItemNotes('${item.id}', this.value)"></div>
        </div>`;
    } else if (tpDrawerState.kind === 'doc') {
      const pool = [].concat(prep.documentsByStage.A || [], prep.documentsByStage.B || [], prep.documentsByStage.C || []);
      const item = pool.find(x => x.id === tpDrawerState.id);
      if (!item) { closeTpDrawer(); return; }
      const nm = reqFieldL(item, 'name');
      const abbr = item.abbreviation && !String(nm).startsWith(item.abbreviation)
        ? `<span class="tp-abbr">${safe(item.abbreviation)}</span> `
        : (item.abbreviation ? `<span class="tp-abbr">${safe(item.abbreviation)}</span> ` : '');
      title = item.abbreviation && String(nm).startsWith(item.abbreviation)
        ? `<span class="tp-abbr">${safe(item.abbreviation)}</span> ${safe(String(nm).replace(new RegExp('^' + item.abbreviation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[—–-]\\s*'), ''))}`
        : `${abbr}${safe(nm)}`;
      const srcLabel = reqFieldL(item, 'verificationSource');
      const src = srcLabel
        ? (item.sourceUrl
          ? `<a href="${safe(item.sourceUrl)}" target="_blank" rel="noopener">${safe(srcLabel)} ↗</a>`
          : safe(srcLabel))
        : '—';
      body = `
        ${item.what ? `<div><h4>${t('tp_drawer_what')}</h4><p>${safe(reqFieldL(item, 'what'))}</p></div>` : ''}
        ${item.why ? `<div><h4>${t('tp_drawer_why')}</h4><p>${safe(reqFieldL(item, 'why'))}</p></div>` : ''}
        ${item.when ? `<div><h4>${t('tp_drawer_when')}</h4><p>${safe(reqFieldL(item, 'when'))}</p></div>` : ''}
        ${item.researchNote ? `<div><h4>${t('tp_drawer_research')}</h4><p>${safe(reqFieldL(item, 'researchNote'))}</p></div>` : ''}
        ${item.remainingQuestion ? `<div><h4>${t('tp_drawer_open_q')}</h4><p>${safe(reqFieldL(item, 'remainingQuestion'))}</p></div>` : ''}
        <div><h4>${t('tp_drawer_source')}</h4><p>${src}</p>
          ${tpSourceDateLine(item, 'tp_last_verified')}</div>
        <div><h4>${t('tp_col_responsible')}</h4><p>${safe(reqFieldL(item, 'responsible'))}</p></div>
        <div><h4>${t('tp_col_applicability')}</h4><p><span class="tp-pill ${safe(item.applicability)}">${safe(applicabilityLabel(item.applicability))}</span>
          ${item.gateNote ? `<span class="mi-meta"> · ${item.dueState === 'not_due_yet' ? t('tp_not_due_yet') + ': ' : ''}${safe(item.gateNote)}</span>` : ''}</p></div>
        <div><h4>${t('tp_drawer_prep')}</h4>
          <div class="formgroup"><span class="tp-seg-label" id="tpDrawerStatusLbl">${t('tp_col_status')}</span>
            ${prepStatusToggle(item.id, item.prepStatus, 'tpDrawerStatusLbl')}</div>
          <div class="formgroup"><label for="tpDrawerNotes">${t('tp_col_notes')}</label>
            <input id="tpDrawerNotes" class="tp-note" value="${safe(item.notes || '')}" placeholder="${t('tp_notes_ph')}" onchange="setPrepItemNotes('${item.id}', this.value)"></div>
        </div>`;
    } else if (tpDrawerState.kind === 'cls') {
      const p = (prep.products || []).find(x => x.id === tpDrawerState.id);
      if (!p) { closeTpDrawer(); return; }
      const name = p.custom ? p.label : productLabelL(p.id, p.label);
      const cat = typeof categoryLabelL === 'function' ? categoryLabelL(p.categoryId, p.categoryLabel) : p.categoryLabel;
      const canVerify = !!p.hasEvidence;
      const verified = p.status === 'verified_with_evidence';
      const hasCode = !!(p.hsCode && String(p.hsCode).trim());
      title = safe(name);
      const chosenCand = (p.hsCandidates || []).find(h => p.hsCode && String(p.hsCode).startsWith(h.code));
      foot = `<button type="button" class="btn" onclick="closeTpDrawer()">${t('tp_cls_done')}</button>`;
      const evidenceBlock = hasCode ? `
        <div class="tp-cls-ruling"><h4>${t('tp_cls_ruling_title')}</h4><p>${t('tp_cls_ruling_short')}</p></div>
        ${canVerify ? `<label class="tp-verify-check">
          <input type="checkbox" id="tpDrawerVerified" ${verified ? 'checked' : ''}
            onchange="setProductClsVerified('${safe(p.id)}', this.checked)">
          <span>${t('tp_cls_specialist_check')}</span>
        </label>` : ''}` : '';
      body = `
        <div class="tp-cls-chosen${hasCode ? ' on' : ''}">
          <span class="tp-cls-chosen-k">${t('tp_cls_chosen_k')}</span>
          ${chosenCand
            ? `<strong>${safe(hsFieldL(chosenCand.code, 'label', chosenCand.label))}</strong><b>${safe(hsPlain(chosenCand.code))}</b>`
            : (hasCode ? `<b>${safe(hsPlain(p.hsCode))}</b>` : `<span>${t('tp_cls_chosen_none')}</span>`)}
        </div>
        <div class="tp-cls-step formgroup"><h4><label for="tpDrawerUse">${t('tp_product_use')}</label></h4>
          <input id="tpDrawerUse" class="tp-note" value="${safe(p.productUse || '')}" placeholder="${t('tp_use_ph')}" onchange="setProductClsField('${safe(p.id)}', 'productUse', this.value)">
          <p class="mi-meta">${t('tp_product_use_help')}</p></div>
        ${evidenceBlock}
        <div class="tp-cls-step"><h4>${t('tp_cls_links_title')}</h4>
        <div class="tp-links">${(prep.classification.links || []).map(l => `<a href="${safe(l.url)}" target="_blank" rel="noopener">${safe(l.name)} ↗</a>`).join('')}</div></div>`;
    } else {
      closeTpDrawer();
      return;
    }

    back.innerHTML = `<aside class="tp-drawer" role="dialog" aria-modal="true" aria-labelledby="tpDrawerTitle" onclick="event.stopPropagation()">
      <div class="tp-drawer-head"><div><h3 id="tpDrawerTitle">${title}</h3></div>
        <button type="button" class="btn small outline" onclick="closeTpDrawer()" aria-label="${t('tp_close_drawer')}">✕</button></div>
      <div class="tp-drawer-body">${body}</div>
      <div class="tp-drawer-foot">${foot}</div>
    </aside>`;
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
  }

  const TP_ROW_CHEVRON = '<svg class="tp-row-chev" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /** Expanded task rows on the Import Requirements checklist (kept across re-renders). */
  const tpTaskOpen = new Set();
  let tpGeneralOpen = false;
  window.toggleTpTask = function (id) {
    if (tpTaskOpen.has(id)) tpTaskOpen.delete(id); else tpTaskOpen.add(id);
    const el = document.querySelector(`.tp-task[data-task="${id}"]`);
    if (!el) return;
    const open = tpTaskOpen.has(id);
    el.classList.toggle('is-open', open);
    const btn = el.querySelector('.tp-task-main');
    if (btn) btn.setAttribute('aria-expanded', String(open));
    const body = el.querySelector('.tp-task-body');
    if (body) body.hidden = !open;
  };
  window.setTpGeneralOpen = function (open) { tpGeneralOpen = !!open; };
  window.goToTradeDocumentStage = function (stage) {
    const target = document.getElementById(`tp-doc-stage-${String(stage).toLowerCase()}`);
    if (!target) {
      console.error(`Trade document stage ${stage} is not available.`);
      return;
    }
    if (target.tagName === 'DETAILS') target.open = true;
    const focusTarget = target.querySelector('.tp-task-check') || target.querySelector('summary, .tp-key-h');
    if (focusTarget) {
      if (focusTarget.matches('.tp-key-h')) focusTarget.tabIndex = -1;
      focusTarget.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
      focusTarget.focus({ preventScroll: true });
    }
  };

  /** Status of the same paper in the document list of the current partner. */
  function tpDocChip(itemId) {
    const c = ensureCase();
    return window.TBDocList ? window.TBDocList.chipHtml(c, c.selectedPartners[0], 'prep', itemId) : '';
  }

  /** One checklist row: tick box, plain title, why it matters; expands to who / when / link. */
  function tpTaskHtml(item, clsReady, kind = 'req') {
    const done = tpIsDone(item.prepStatus);
    const open = tpTaskOpen.has(item.id);
    const isDoc = kind === 'doc';
    const meta = isDoc ? {} : tpActionMeta(item);
    const name = isDoc ? reqFieldL(item, 'name') : tpActionTitle(item);
    const why = reqFieldL(item, 'why');
    const when = reqFieldL(item, 'when');
    const who = reqFieldL(item, 'responsible');
    const srcLabel = reqFieldL(item, 'verificationSource');
    const abbr = item.abbreviation ? `<span class="tp-abbr">${safe(item.abbreviation)}</span>` : '';
    const appliesSubset = Array.isArray(item.appliesTo) && item.appliesTo.length
      && item.appliesTo.length < tpProductNames.size && tpProductNames.size > 1;
    const applies = appliesSubset
      ? `<span class="tp-task-tag">${t('tp_applies_to')}: ${safe(item.appliesTo.map(id => tpProductNames.get(id) || id).join(', '))}</span>`
      : '';
    const prodChips = isDoc && appliesSubset
      ? item.appliesTo.map(id => `<span class="tp-task-chip">${safe(tpProductNames.get(id) || id)}</span>`).join('')
      : '';
    const optChip = isDoc && item.applicability === 'conditional' ? `<span class="tp-task-chip is-soft">${t('tp_doc_optional')}</span>` : '';
    const dep = meta.dependsOnCls && !clsReady ? `<span class="tp-task-tag is-warn">${t('tp_dep_cls_short')}</span>` : '';
    const ic = n => (window.tbIcon ? window.tbIcon(n, 16) : '');
    const link = item.sourceUrl
      ? `<a class="btn small outline tp-task-link" href="${safe(item.sourceUrl)}" target="_blank" rel="noopener">${safe(srcLabel || tpPrimaryActionLabel('open_source'))} ↗</a>`
      : '';
    return `<div class="tp-task${done ? ' is-done' : ''}${open ? ' is-open' : ''}" data-task="${item.id}">
      <div class="tp-task-row">
        <button type="button" class="tp-task-check" aria-pressed="${done}" aria-label="${safe(t('tp_task_toggle_aria', { name }))}" onclick="setPrepItemStatus('${item.id}', '${done ? 'not_started' : 'ready'}')">${ic('check')}</button>
        <button type="button" class="tp-task-main" aria-expanded="${open}" aria-controls="tp-task-b-${item.id}" onclick="toggleTpTask('${item.id}')">
          <span class="tp-task-title">${abbr}<span>${safe(name)}</span>${prodChips}${optChip}</span>
          ${why ? `<span class="tp-task-why">${safe(why)}</span>` : ''}
          ${done ? `<span class="tp-task-state">${t('tp_done_yes')}</span>` : ''}
          ${TP_ROW_CHEVRON}
        </button>
      </div>
      <div class="tp-task-body" id="tp-task-b-${item.id}"${open ? '' : ' hidden'}>
        <dl class="tp-task-facts">
          <div><dt>${ic('partners')}${t('tp_task_who')}</dt><dd>${safe(who || '—')}</dd></div>
          ${when ? `<div><dt>${ic('itinerary')}${t('tp_task_when')}</dt><dd>${safe(when)}</dd></div>` : ''}
        </dl>
        <div class="tp-task-tags"><span class="tp-task-tag">${safe(applicabilityLabel(item.applicability))}</span>${dep}${isDoc ? '' : applies}${tpDocChip(item.id)}</div>
        ${!isDoc && typeof window.tbRequirementLessonCard === 'function' ? window.tbRequirementLessonCard(item.id) : ''}
        ${typeof window.tbRequirementExpertLink === 'function' ? `<div class="lx-chip-row">${window.tbRequirementExpertLink(item.id)}</div>` : ''}
        <div class="tp-task-actions">
          ${link}
          <button type="button" class="btn small${done ? ' outline' : ''}" onclick="setPrepItemStatus('${item.id}', '${done ? 'not_started' : 'ready'}')">${done ? t('tp_task_mark_open') : `${ic('check')}${t('tp_task_mark_done')}`}</button>
          <button type="button" class="linklike tp-task-more" onclick="openTpDrawer('${isDoc ? 'doc' : 'req'}', '${item.id}')">${t('tp_task_more')}</button>
        </div>
      </div>
    </div>`;
  }

  function renderRequirementsUi(prep) {
    const items = prep.requirements || [];
    const clsReady = tpClassificationReady(prep);
    const relevant = items.filter(i => i.applicability !== 'not_applicable');
    const doneN = relevant.filter(i => tpIsDone(i.prepStatus)).length;
    const pct = relevant.length ? Math.round(doneN / relevant.length * 100) : 0;
    const country = countryLabel(prep.importDestination) || prep.importDestination || '';

    const keyItems = TP_KEY_REQ_IDS.map(id => items.find(i => i.id === id)).filter(Boolean);
    const others = items.filter(i => !TP_KEY_REQ_IDS.includes(i.id));
    const keyRel = keyItems.filter(i => i.applicability !== 'not_applicable').length;
    const otherRel = others.filter(i => i.applicability !== 'not_applicable').length;

    const head = `<div class="tp-req-head">
      <div class="tp-req-head-top">
        <h3>${t('tp_req_ready_title', { country: safe(country) })}</h3>
        <span class="tp-req-head-count">${t('tp_req_done_of', { done: doneN, total: relevant.length })}</span>
      </div>
      <div class="tp-req-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${relevant.length}" aria-valuenow="${doneN}"><i style="width:${pct}%"></i></div>
      ${keyItems.length ? `<p class="tp-req-head-sum"><span class="tp-req-sum-part">${window.tbIcon ? window.tbIcon('shield-check', 16) : ''}${t('tp_req_sum_key', { n: keyRel })}</span><span class="tp-req-dot" aria-hidden="true">·</span><span class="tp-req-sum-part">${window.tbIcon ? window.tbIcon('clipboard-list', 16) : ''}${t('tp_req_sum_general', { n: otherRel })}</span></p>` : ''}
    </div>`;

    const clsNote = !clsReady ? `<div class="tp-req-clsnote">
      <p>${window.tbIcon ? window.tbIcon('lightbulb', 18) : ''}<span>${t('tp_cls_first')}</span></p>
      <button type="button" class="btn small outline" onclick="setTradeTab('tp-classification', 'heading')">${t('tp_cls_first_cta')} →</button>
    </div>` : '';

    const q = (tpReqFilters.q || '').trim().toLowerCase();
    const match = item => {
      if (!q) return true;
      const blob = `${item.name || ''} ${item.abbreviation || ''} ${item.shortLabel || ''} ${tpActionTitle(item)}`.toLowerCase();
      return blob.includes(q);
    };
    const grouped = list => TP_ACTION_GROUPS.map(g => ({ ...g, items: list.filter(i => tpActionCategoryId(i) === g.id) }))
      .filter(g => g.items.length)
      .map(g => `<div class="tp-task-group">
        <h5>${tpActionIcon(g.icon, 15)}${t(g.key)}</h5>
        <div class="tp-tasks">${g.items.map(i => tpTaskHtml(i, clsReady)).join('')}</div>
      </div>`).join('');

    if (!keyItems.length) {
      return head + clsNote + `<div class="tp-req-list">${grouped(items)}</div>`;
    }

    const keyBlock = `<section class="tp-key" aria-labelledby="tp-key-h">
      <h4 class="tp-key-h" id="tp-key-h">${t('tp_key_req_title')}</h4>
      <div class="tp-tasks">${keyItems.map(i => tpTaskHtml(i, clsReady)).join('')}</div>
    </section>`;

    const shown = others.filter(match);
    const otherDone = others.filter(i => i.applicability !== 'not_applicable' && tpIsDone(i.prepStatus)).length;
    const generalBlock = others.length ? `<details class="tp-general"${tpGeneralOpen || q ? ' open' : ''} ontoggle="setTpGeneralOpen(this.open)">
      <summary><span class="tp-general-title">${window.tbIcon ? window.tbIcon('clipboard-list', 18) : ''}<span>${t('tp_general_title')}</span></span>
        <span class="tp-general-count">${otherDone}/${otherRel}</span></summary>
      <div class="tp-general-body">
        <div class="tp-general-search"><label class="sr-only" for="tpReqQ">${t('tp_filter_search')}</label>
          <input id="tpReqQ" type="search" value="${safe(tpReqFilters.q)}" placeholder="${t('tp_filter_search_ph')}" onchange="tpReqFilters.q=this.value;renderTradeWorkspace()" onkeydown="if(event.key==='Enter'){this.blur()}"></div>
        ${shown.length ? grouped(shown) : `<p class="mi-empty-inline">${t('tp_none_for_case')}</p>`}
      </div>
    </details>` : '';

    return head + clsNote + keyBlock + generalBlock;
  }

  /** Product classification cards (multi- and single-product). */
  function productClassificationHtml(prep) {
    const products = prep.products || [];
    const prog = { done: products.filter(p => p.status === 'verified_with_evidence' || p.status === 'user_proposed').length, total: products.length };
    const progress = products.length
      ? `<div class="tp-cls-progress">
          <strong>${prog.done}/${prog.total}</strong>
          <span>${t('tp_cls_progress_line')}</span>
          <span class="tp-stage-bar" aria-hidden="true"><i style="width:${prog.total ? Math.round(prog.done / prog.total * 100) : 0}%"></i></span>
        </div>`
      : '';
    const cards = products.map(p => {
      const name = p.custom ? p.label : productLabelL(p.id, p.label);
      const cat = typeof categoryLabelL === 'function' ? categoryLabelL(p.categoryId, p.categoryLabel) : p.categoryLabel;
      const chosen = h => !!(p.hsCode && String(p.hsCode).startsWith(h.code));
      const crit = p.id && typeof lt === 'function' ? lt('hs_' + p.id + '_criterion', '') : '';
      const hint = (p.hsCandidates || []).length > 1 && crit
        ? `<details class="tp-hint"><summary>${window.tbIcon ? window.tbIcon('lightbulb', 16) : ''}<span>${t('tp_cls_hint_toggle')}</span></summary><p>${safe(crit.replace(/\b(\d{4})\.(\d{2})\b/g, '$1$2'))}</p></details>`
        : '';
      const picks = (p.hsCandidates || []).map(h => {
        const on = chosen(h);
        return `<button type="button" class="tp-pick${on ? ' on' : ''}" aria-pressed="${on}" data-pid="${safe(p.id)}" data-code="${safe(h.code)}" onclick="setProductHs(this.dataset.pid, this.dataset.code)">
          <i class="tp-cand-radio" aria-hidden="true">${on && window.tbIcon ? window.tbIcon('check', 13) : ''}</i>
          <span class="tp-pick-label">${safe(hsFieldL(h.code, 'label', h.label))}</span>
          <b class="tp-pick-code">${safe(hsPlain(h.code))}</b>
        </button>`;
      }).join('') || `<span class="mi-meta">${t('tp_no_candidates')}</span>`;
      const done = p.status === 'verified_with_evidence' || p.status === 'user_proposed';
      return `<article class="tp-prod-card">
        <div class="tp-prod-head">
          <h4>${safe(name)}</h4>
          <p class="mi-meta">${safe(cat || '')}</p>
          <span class="tp-prep-chip${done ? ' is-ready' : ''}">${safe(t('tp_cls_' + p.status) || p.status)}</span>
        </div>
        <div class="tp-pick-block">
          <div class="tp-pick-q">${t('tp_cls_pick_q')}</div>
          ${hint}
          <div class="tp-picks" role="group" aria-label="${safe(t('tp_cls_pick_q'))} ${safe(name)}">${picks}</div>
        </div>
        <button type="button" class="tp-prod-more" onclick="openTpDrawer('cls', '${safe(p.id)}')">${t('tp_cls_details')}${TP_ROW_CHEVRON}</button>
      </article>`;
    }).join('');
    return `${progress}
      <div class="tp-card-grid">${cards}</div>`;
  }

  function renderDocumentsUi(prep) {
    const clsReady = tpClassificationReady(prep);
    const ic = (n, sz) => (window.tbIcon ? window.tbIcon(n, sz || 16) : '');
    const info = ['A', 'B', 'C'].map(stage => {
      const docs = prep.documentsByStage[stage] || [];
      const visible = docs.filter(d => !(d.applicability === 'not_applicable' && d.dueState === 'not_applicable'));
      const dormant = stage !== 'A' && visible.length > 0
        && visible.every(d => d.applicability === 'not_applicable' || d.dueState === 'not_due_yet');
      const counted = visible.filter(d => d.applicability !== 'not_applicable');
      return { stage, visible, dormant, total: counted.length, done: counted.filter(d => tpIsDone(d.prepStatus)).length };
    });
    // Current stage = the latest stage that is no longer waiting on a partner or a shipment.
    let cur = 0;
    info.forEach((s, i) => { if (!s.dormant && s.visible.length) cur = i; });
    const active = info.filter((s, i) => i <= cur && !(s.dormant && i !== cur));
    const doneN = active.reduce((n, s) => n + s.done, 0);
    const totalN = active.reduce((n, s) => n + s.total, 0);
    const pct = totalN ? Math.round(doneN / totalN * 100) : 0;
    const key = s => s.stage.toLowerCase();

    const selIdx = Math.max(0, info.findIndex(x => x.stage === tpDocStage));
    const tabs = info.map((s, i) => {
      const waiting = s.dormant && i !== cur;
      const state = waiting ? 'is-later' : (i < cur ? 'is-past' : (i === cur ? 'is-now' : 'is-later'));
      const sub = !waiting && i <= cur
        ? `${s.done}/${s.total}`
        : `${ic('lock', 14)}${t('tp_stage_later', { n: s.visible.length })}`;
      const on = i === selIdx;
      return `<button type="button" role="tab" id="tp-tl-tab-${s.stage}" class="tp-tl-step ${state}${on ? ' is-sel' : ''}" aria-selected="${on}" aria-controls="tp-tl-panel" tabindex="${on ? 0 : -1}" onclick="setTpDocStage('${s.stage}', true)">
        <span class="tp-tl-dot" aria-hidden="true">${state === 'is-past' && s.total && s.done === s.total ? ic('check', 14) : s.stage}</span>
        <span class="tp-tl-text"><strong>${t('tp_stage_short_' + key(s))}</strong><span>${sub}</span></span>
      </button>`;
    }).join('');

    const head = `<div class="tp-req-head">
      <div class="tp-req-head-top">
        <h3>${t('tp_docs_head_title')}</h3>
        <span class="tp-req-head-count">${t('tp_docs_ready_of', { done: doneN, total: totalN })}</span>
      </div>
      <div class="tp-req-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${totalN}" aria-valuenow="${doneN}"><i style="width:${pct}%"></i></div>
      <div class="tp-tl" role="tablist" aria-label="${safe(t('tp_docs_head_title'))}" onkeydown="tpDocStageKey(event)">${tabs}</div>
    </div>`;

    const sel = info[selIdx];
    const list = sel.visible.length
      ? `<div class="tp-tasks">${sel.visible.map(d => tpTaskHtml(d, clsReady, 'doc')).join('')}</div>`
      : `<p class="mi-empty-inline">${t('tp_none_for_case')}</p>`;
    const waitingSel = sel.dormant && selIdx !== cur;
    const title = selIdx === cur ? t('tp_docs_now_' + key(sel)) : t('tp_stage_short_' + key(sel));
    const note = waitingSel || selIdx > cur ? `<p class="tp-fold-note">${ic('lock', 16)}<span>${t('tp_stage_lock_' + key(sel))}</span></p>` : '';
    const ship = sel.stage === 'C'
      ? (prep.shippingPlanned
        ? `<p class="tp-fold-note"><button type="button" class="linklike" onclick="toggleShippingPlanned(false)">${t('tp_ship_planned_undo')}</button></p>`
        : `<button type="button" class="btn small outline tp-ship-btn" onclick="toggleShippingPlanned(true)">${ic('check')}${t('tp_ship_planned_btn')}</button>`)
      : '';

    const panel = `<section class="tp-key tp-tl-panel" id="tp-tl-panel" role="tabpanel" aria-labelledby="tp-tl-tab-${sel.stage}">
      <h4 class="tp-key-h">${title}</h4>
      ${note}${ship}
      ${list}
    </section>`;

    return head + panel;
  }

  let tpDocStage = 'A';
  window.setTpDocStage = function (stage, focus) {
    tpDocStage = stage;
    renderTradeWorkspace();
    if (focus) { const el = document.getElementById('tp-tl-tab-' + stage); if (el) el.focus(); }
  };
  window.tpDocStageKey = function (e) {
    const order = ['A', 'B', 'C'];
    const i = order.indexOf(tpDocStage);
    let n = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = order[(i + 1) % 3];
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = order[(i + 2) % 3];
    if (e.key === 'Home') n = 'A';
    if (e.key === 'End') n = 'C';
    if (n) { e.preventDefault(); window.setTpDocStage(n, true); }
  };

  function gspRexDaysRemaining(asOf = new Date()) {
    const end = Date.UTC(2026, 11, 31);
    const today = Date.UTC(asOf.getFullYear(), asOf.getMonth(), asOf.getDate());
    return Math.floor((end - today) / 86400000) + 1;
  }

  window.tpReqFilters = tpReqFilters;

  function saveProductClassification(productId, patch) {
    const c = ensureCase();
    TB.setProductClassification(c, productId, patch);
    touchCase(c); persist(); renderTradeWorkspace(); paintTpDrawer();
  }
  window.setProductHs = function (productId, code) {
    const cur = (ensureCase().tradePreparation.byProduct || {})[productId] || {};
    const keep = ['user_proposed', 'verified_with_evidence'].includes(cur.status);
    saveProductClassification(productId, { hsCode: code, status: keep ? cur.status : 'user_proposed' });
  };
  window.setProductHsCode = function (productId, value) {
    const code = String(value || '').trim();
    saveProductClassification(productId, code ? { hsCode: code } : { hsCode: null, status: 'unresolved' });
  };
  window.setProductClsStatus = function (productId, status) {
    const cur = (ensureCase().tradePreparation.byProduct || {})[productId] || {};
    if (status === 'verified_with_evidence' && !(TB.hasClassificationEvidence && TB.hasClassificationEvidence(cur))) {
      toast(t('tp_cls_evidence_required'));
      paintTpDrawer();
      return;
    }
    saveProductClassification(productId, { status });
  };
  window.setProductClsVerified = function (productId, checked) {
    const cur = (ensureCase().tradePreparation.byProduct || {})[productId] || {};
    if (checked) {
      if (!(TB.hasClassificationEvidence && TB.hasClassificationEvidence(cur))) {
        toast(t('tp_cls_evidence_required'));
        paintTpDrawer();
        return;
      }
      saveProductClassification(productId, { status: 'verified_with_evidence' });
      return;
    }
    const code = String(cur.hsCode || '').trim();
    saveProductClassification(productId, { status: code ? 'user_proposed' : 'unresolved' });
  };
  window.setProductClsField = function (productId, field, value) {
    const patch = {};
    patch[field] = value;
    saveProductClassification(productId, patch);
  };
  window.setProductClsFile = function (productId, input) {
    const name = input && input.files && input.files[0] ? input.files[0].name : '';
    saveProductClassification(productId, { evidenceFileName: name });
  };
  window.setTradeProductUse = function (value) {
    const c = ensureCase();
    const first = TB.caseProductEntries(c)[0];
    c.tradePreparation.productUse = String(value || '').slice(0, 200);
    if (first && first.id) TB.setProductClassification(c, first.id, { productUse: c.tradePreparation.productUse });
    touchCase(c); persist();
  };

  function renderPrepItemRows(items, kind) {
    if (!items.length) return `<p class="mi-empty-inline">${t('tp_none_for_case')}</p>`;
    const appliesHtml = item => {
      if (tpProductNames.size < 2 || !Array.isArray(item.appliesTo) || !item.appliesTo.length) return '';
      if (item.appliesTo.length >= tpProductNames.size) return '';
      return `<div class="tp-applies">${t('tp_applies_to')}: ${item.appliesTo.map(id => `<span>${safe(tpProductNames.get(id) || id)}</span>`).join('')}</div>`;
    };
    return `<div class="table-scroll" role="region" aria-label="${t('tp_col_name')}" tabindex="0"><table class="tp-table"><thead><tr>
      <th>${t('tp_col_name')}</th><th>${t('tp_col_responsible')}</th><th>${t('tp_col_applicability')}</th>
      <th>${t('tp_col_source')}</th><th>${t('tp_col_status')}</th><th>${t('tp_col_notes')}</th>
    </tr></thead><tbody>
      ${items.map(item => {
        const src = item.verificationSource
          ? (item.sourceUrl
            ? `<a href="${safe(item.sourceUrl)}" target="_blank" rel="noopener">${safe(item.verificationSource)}</a>`
            : safe(item.verificationSource))
          : '—';
        const gate = item.gateNote
          ? `<div class="mi-meta">${item.dueState === 'not_due_yet' ? t('tp_not_due_yet') + ': ' : ''}${safe(item.gateNote)}</div>`
          : '';
        const abbr = item.abbreviation
          ? `<span class="tp-abbr" title="${safe(item.shortLabel || item.what || item.name)}">${safe(item.abbreviation)}</span> `
          : '';
        const detailId = `tp-detail-${kind}-${item.id}`;
        const hasDetail = !!(item.what || item.why || item.when || item.researchNote || item.remainingQuestion);
        const openDetail = presentationGuided() && hasDetail;
        const askLine = presentationGuided() && item.remainingQuestion
          ? `<p class="pres-contact-note"><strong>${t('pres_next_action')}:</strong> ${safe(reqFieldL(item, 'remainingQuestion'))}</p>`
          : '';
        const detail = hasDetail ? `<details class="tp-detail" id="${detailId}"${openDetail ? ' open' : ''}>
          <summary aria-controls="${detailId}-body">${t('tp_explain')}</summary>
          <div class="tp-detail-body" id="${detailId}-body">
            ${item.what ? `<p><strong>${t('tp_what')}</strong> ${safe(reqFieldL(item, 'what'))}</p>` : ''}
            ${item.why ? `<p><strong>${t('tp_why')}</strong> ${safe(reqFieldL(item, 'why'))}</p>` : ''}
            ${item.when ? `<p><strong>${t('tp_when')}</strong> ${safe(reqFieldL(item, 'when'))}</p>` : ''}
            ${item.researchNote ? `<p><strong>${t('tp_research_says')}</strong> ${safe(reqFieldL(item, 'researchNote'))}</p>` : ''}
            ${item.remainingQuestion && !askLine ? `<p><strong>${t('tp_next_action')}:</strong> ${safe(reqFieldL(item, 'remainingQuestion'))}</p>` : ''}
            ${!item.remainingQuestion ? `<p class="mi-meta">${t('tp_next_action')}: ${safe(item.note || t('tp_app_needs_verification'))}</p>` : ''}
            ${tpSourceDateLine(item, 'tp_last_verified')}
          </div>
        </details>${askLine}` : (item.note ? `<div class="mi-meta">${safe(item.note)}</div>` : '');
        return `<tr>
          <td><strong>${abbr}${safe(reqFieldL(item, 'name'))}</strong>${appliesHtml(item)}${detail}${gate}</td>
          <td>${safe(reqFieldL(item, 'responsible'))}</td>
          <td><span class="tp-pill ${safe(item.applicability)}">${safe(applicabilityLabel(item.applicability))}</span></td>
          <td>${src}</td>
          <td>${prepStatusToggle(item.id, item.prepStatus)}</td>
          <td><input class="tp-note" value="${safe(item.notes || '')}" placeholder="${t('tp_notes_ph')}" onchange="setPrepItemNotes('${item.id}', this.value)"></td>
        </tr>`;
      }).join('')}
    </tbody></table></div>`;
  }

  function renderClassificationBox() { /* rendered inside renderTradeWorkspace */ }

  function markClassification(status) {
    const c = ensureCase();
    const TD = window.TBTradeData;
    const normalized = TD && typeof TD.normalizeClassificationStatus === 'function'
      ? TD.normalizeClassificationStatus(status)
      : status;
    c.tradePreparation.classificationStatus = normalized;
    const cls = (c.tradePreparation.checklist || []).find(x => x.id === 'cls');
    if (cls) {
      if (normalized === 'verified_with_evidence' || normalized === 'verified') cls.status = 'completed';
      else if (normalized === 'user_proposed' || normalized === 'needs_expert') cls.status = 'needs_expert';
      else cls.status = 'in_progress';
    }
    touchCase(c); persist(); renderChecks(); toast(t('toast_tp_classification'));
  }

  function applyHsCandidate(code) {
    const c = ensureCase();
    if (!code) return;
    c.tradePreparation.hsCode = code;
    if (['unverified', 'unresolved', 'research_candidate', null, undefined].includes(c.tradePreparation.classificationStatus)) {
      c.tradePreparation.classificationStatus = 'user_proposed';
    }
    touchCase(c); persist(); renderChecks(); toast(t('toast_tp_saved'));
  }

  function setPrepItemStatus(itemId, status) {
    const c = ensureCase();
    TB.setPrepItemStatus(c, itemId, status);
    touchCase(c); persist(); renderChecks(); paintTpDrawer();
  }

  function setPrepItemNotes(itemId, notes) {
    const c = ensureCase();
    TB.setPrepItemStatus(c, itemId, null, notes);
    touchCase(c); persist(); paintTpDrawer();
  }

  function setTaskStatus(taskId, status) {
    const c = ensureCase();
    const item = (c.tradePreparation.checklist || []).find(x => x.id === taskId);
    if (!item) return;
    item.status = status;
    if (status === 'in_progress') c.tradePreparation.status = 'in_progress';
    touchCase(c); persist(); renderChecks();
  }

  function setTaskNotes(taskId, notes) {
    const c = ensureCase();
    const item = (c.tradePreparation.checklist || []).find(x => x.id === taskId);
    if (!item) return;
    item.notes = notes;
    touchCase(c); persist();
  }

  function saveTradeClassification() {
    const c = ensureCase();
    const hs = (byId('tpHsCode')?.value || byId('hsCodeInput')?.value || '').trim() || null;
    const use = (byId('tpProductUse')?.value || byId('productUse')?.value || '').trim();
    c.tradePreparation.hsCode = hs;
    c.tradePreparation.productUse = use;
    if (byId('hsCodeInput')) byId('hsCodeInput').value = hs || '';
    if (byId('productUse')) byId('productUse').value = use;
    if (hs && ['unverified', 'unresolved', 'research_candidate'].includes(c.tradePreparation.classificationStatus)) {
      c.tradePreparation.classificationStatus = 'user_proposed';
    }
    c.tradePreparation.status = 'in_progress';
    const cls = (c.tradePreparation.checklist || []).find(x => x.id === 'cls');
    if (cls && hs) cls.status = 'needs_expert';
    touchCase(c); persist(); renderChecks(); toast(t('toast_tp_saved'));
  }

  function toggleShippingPlanned(checked) {
    const c = ensureCase();
    c.tradePreparation.shippingPlanned = !!checked;
    touchCase(c); persist(); renderChecks();
  }

  function saveTradeProgress() {
    const c = ensureCase();
    c.tradePreparation.status = 'in_progress';
    if (c.caseStatus === 'market_research') c.caseStatus = 'trade_prep';
    touchCase(c); persist(); toast(t('toast_tp_progress')); renderChecks();
  }

  function renderTradeWorkspace() {
    const wrap = byId('tradeWorkspace');
    if (!wrap) return;
    const c = ensureCase();
    syncCaseToTradeForm();

    if (TB.isInvestmentPath(c)) {
      if (byId('tradePageTitle')) byId('tradePageTitle').textContent = t('tp_invest_title');
      if (byId('tradePageLead')) {
        byId('tradePageLead').innerHTML = `<strong>${safe(c.companyName || t('mi_your_company'))}</strong><br>${t('tp_invest_lead')}`;
      }
      wrap.innerHTML = `<section class="card mi-section">
        <h3 class="mi-section-title">${t('tp_invest_title')}</h3>
        <p class="mi-section-lead">${t('tp_invest_body')}</p>
        <div class="tcheck-list">${(c.tradePreparation.checklist || []).map(item => {
          const meta = TB.investTaskMeta(item.id);
          return `<div class="tcheck-item" data-id="${item.id}">
            <div class="tcheck-row"><div class="tcheck-main">
              <div class="tcheck-title"><span>${safe(meta.title)}</span><span class="tcheck-sev ${meta.sev}">${meta.sev}</span></div>
              <select class="task-status" onchange="setTaskStatus('${item.id}', this.value)">
                ${['not_started','in_progress','needs_expert','completed','not_applicable'].map(s => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ')}</option>`).join('')}
              </select>
            </div></div>
            <div class="tcheck-why" style="display:block">${safe(meta.why)}</div>
          </div>`;
        }).join('')}</div>
        <div class="mi-actions"><button class="btn" onclick="go('readiness')">${t('tp_continue_readiness')} →</button></div>
      </section>`;
      return;
    }

    const prep = TB.getTradePreparation(c);
    const product = prep.needsProductSelection ? t('tp_product_missing') : (localizedCaseProduct(c) || prep.productLabel || t('tp_product_missing'));
    const corridorReady = !prep.needsCorridor && prep.exportOrigin && prep.importDestination;
    const fromLabel = countryLabel(prep.exportOrigin || c.originCountry) || prep.exportOrigin || '—';
    const toLabel = countryLabel(prep.importDestination || c.targetCountry) || prep.importDestination || '—';
    if (byId('tradePageTitle')) byId('tradePageTitle').textContent = t('trade_h1');
    if (byId('tradePageLead')) {
      byId('tradePageLead').innerHTML = prep.needsProductSelection
        ? t('tp_product_missing')
        : (prep.needsCorridor
          ? safe(prep.corridorMessage || t('tp_corridor_incomplete'))
          : caseIdentityHtml(c, prep.exportOrigin || c.originCountry, prep.importDestination || c.targetCountry));
    }

    const cls = prep.classification;
    tpProductNames = new Map((prep.products || []).map(p => [p.id, p.custom ? p.label : productLabelL(p.id, p.label)]));

    const tpGuided = presentationGuided();
    const tpNext = (!prep.needsProductSelection && corridorReady) ? guidedRecommendationCard() : '';

    if (prep.needsProductSelection || prep.needsCorridor) {
      wrap.innerHTML = `
        ${prep.needsProductSelection ? `<div class="notice mi-status-banner">${t('tp_complete_product')} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}
        ${prep.needsCorridor ? `<div class="notice mi-status-banner">${safe(prep.corridorMessage || t('tp_corridor_incomplete'))} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}`;
      return;
    }

    const secs = TRADE_STEPS.map(([id, , key]) => [id, t(key)]);
    if (!secs.some(s => s[0] === tradeTab)) tradeTab = 'tp-classification';
    const act = id => (id === tradeTab ? ' is-active' : '');
    const pager = id => {
      const i = secs.findIndex(s => s[0] === id);
      const prev = secs[i - 1], next = secs[i + 1];
      const btn = (s, dir) => `<button type="button" class="mx-pager-btn ${dir}" onclick="setTradeTab('${s[0]}', 'heading')">
          ${dir === 'prev' ? '<span aria-hidden="true">←</span>' : ''}<span><small>${t(dir === 'prev' ? 'mi_pager_prev' : 'mi_pager_next')}</small><b class="mx-pager-name">${safe(s[1])}</b></span>${dir === 'next' ? '<span aria-hidden="true">→</span>' : ''}</button>`;
      return `<div class="mx-pager">
        ${prev ? btn(prev, 'prev') : '<span></span>'}
        <span class="mx-pager-step">${t('mi_step_of', { n: i + 1, total: secs.length })}</span>
        ${next ? btn(next, 'next') : '<span></span>'}
      </div>`;
    };
    const secHead = (n, title, lead) => `<header class="mx-sec-head"><span class="mx-num">${String(n).padStart(2, '0')}</span><div><h3 class="mi-section-title">${safe(title)}</h3>${lead ? `<p class="mi-section-lead">${lead}</p>` : ''}</div></header>`;

    const clsBody = (prep.products || []).length
      ? productClassificationHtml(prep)
      : `<div class="tp-form-row">
          <div class="formgroup"><label for="tpHsCode">${t('tp_proposed_hs')}</label><input id="tpHsCode" value="${safe(cls.hsCode || '')}" placeholder="${t('tp_hs_ph')}"></div>
          <div class="formgroup"><label for="tpProductUse">${t('tp_product_use')}</label><input id="tpProductUse" value="${safe(cls.productUse || '')}" placeholder="${t('tp_use_ph')}"></div>
          <button class="btn" onclick="saveTradeClassification()">${t('tp_save_cls')}</button>
        </div>
        <p class="mi-meta" style="margin-top:8px">${t('tp_cls_binding_note')}</p>`;

    const docsBody = renderDocumentsUi(prep);
    const gaps = TB.tradeCompletionGaps ? TB.tradeCompletionGaps(c) : { complete: false, gaps: [] };
    const gapN = pre => (gaps.gaps || []).filter(g => String(g).startsWith(pre)).length;
    const openParts = [['cls:', 'tp_open_cls'], ['req:', 'tp_open_req'], ['doc:', 'tp_open_doc']]
      .map(([pre, key]) => [gapN(pre), key]).filter(([n]) => n > 0).map(([n, key]) => t(key, { n }));
    const openLine = gaps.complete || !openParts.length ? t('tp_complete_rule_met') : t('tp_still_open', { detail: openParts.join(' · ') });
    const footerProgress = (prep.products || []).length > 1
      ? safe(t('case_cls_progress', { done: TB.classificationProgress(c).done, total: prep.products.length }))
      : `${t('tp_cls_status')}: ${safe(t('tp_cls_' + cls.status) || cls.status.replace(/_/g, ' '))}`;

    const stratChosen = c.entryStrategy ? strategyLabel(c.entryStrategy, c) : '';
    const intro = `<div class="tp-intro">
      <p class="tp-intro-text">${stratChosen ? `<span class="tp-intro-strat">${t('tp_intro_chosen', { strategy: `<strong>${safe(stratChosen)}</strong>` })}</span> ` : ''}${t('tp_intro_goal', { country: `<strong>${safe(toLabel)}</strong>` })}</p>
    </div>`;

    wrap.innerHTML = `${intro}<div class="mx tp" data-tab="${tradeTab}">
      <nav class="mx-rail" aria-label="${t('tp_rail_title')}">
        <p class="mx-rail-title">${t('tp_rail_title')}</p>
        <ol>${secs.map(([id, label], i) => `<li><a href="#${id}" data-mx-target="${id}" class="${id === tradeTab ? 'active' : (i < secs.findIndex(s => s[0] === tradeTab) ? 'done' : '')}"${id === tradeTab ? ' aria-current="step"' : ''} onclick="event.preventDefault();setTradeTab('${id}', 'heading')"><span>${String(i + 1).padStart(2, '0')}</span>${safe(label)}</a></li>`).join('')}</ol>
      </nav>

      <div class="mx-main">
      <div class="mx-tabs" role="tablist" aria-label="${t('tp_tabs_label')}" onkeydown="tradeTabKey(event)">
        ${TRADE_STEPS.map(([id, ic, key]) => `<button type="button" role="tab" class="mx-tab" id="tab-${id}" data-mx-tab="${id}" aria-controls="${id}" aria-selected="${id === tradeTab}" tabindex="${id === tradeTab ? 0 : -1}" onclick="setTradeTab('${id}')">${mxIcon(ic, 15)}<span>${safe(t(key))}</span></button>`).join('')}
      </div>

      <section class="mx-sec mi-section${act('tp-classification')}" id="tp-classification" aria-labelledby="tab-tp-classification" style="--i:0">
        ${secHead(1, t('tp_sec_classification'), `${t('tp_cls_sec_lead')} ${tpQ(t('tp_hs_term'), t('tp_hs_tip'))}`)}
        ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('customs_code', 'ex_lead_cls') : ''}
        ${pager('tp-classification')}
        ${tpGuided ? tpNext : ''}
        ${clsBody}
      </section>

      <section class="mx-sec mi-section${act('tp-requirements')}" id="tp-requirements" aria-labelledby="tab-tp-requirements" style="--i:1">
        ${secHead(2, t('tp_sec_requirements'), tpGuided ? t('tp_req_lead_guided', { product: product, country: countryLabel(prep.importDestination) || prep.importDestination }) : t('tp_req_lead', { product: product, country: countryLabel(prep.importDestination) || prep.importDestination }))}
        ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('import_rules', 'ex_lead_req') : ''}
        ${pager('tp-requirements')}
        ${tpGuided ? `<p class="mi-meta">${t('tp_ask_partner_hint')}</p>` : ''}
        ${renderRequirementsUi(prep)}
      </section>

      <section class="mx-sec mi-section${act('tp-documents')}" id="tp-documents" aria-labelledby="tab-tp-documents" style="--i:2">
        ${secHead(3, t('tp_sec_documents'), t('tp_docs_lead'))}
        ${typeof window.tbExpertLine === 'function' ? window.tbExpertLine('doc_list', 'ex_lead_docs') : ''}
        ${pager('tp-documents')}
        ${docsBody}
      </section>

      <div class="brief-box mi-footer-actions tp-footer">
        <div>
          <h3 class="tp-footer-save">${t('tp_save_progress')}</h3>
          <h3 class="tp-footer-ready">${t('tp_ready_next')}</h3>
          <p class="muted" style="margin:4px 0 0">${safe(product)} · ${safe(fromLabel)} → ${safe(toLabel)} · ${footerProgress}</p>
          <p class="mi-meta" style="margin:6px 0 0">${safe(openLine)}</p>
        </div>
        <div class="mi-brief-actions">
          <button class="btn tp-save-btn" onclick="saveTradeProgress()">${t('tp_save_progress')}</button>
          <button class="btn outline tp-partner-cta" onclick="go('partners')">${t('tp_continue_partners')} →</button>
        </div>
      </div>
      </div>
    </div>`;
    if (tpDrawerState) paintTpDrawer();
  }

  function renderChecks() {
    const readyPct = byId('readyPercent');
    const readyBar = byId('readyBar');
    if (readyPct && readyBar && Array.isArray(window.state.checks)) {
      const p = Math.round(window.state.checks.length / checklistKeys.length * 100);
      readyPct.textContent = p + '%';
      readyBar.style.width = p + '%';
    }
    const c = ensureCase();
    const invest = TB.isInvestmentPath(c);
    const readychecks = byId('readychecks');
    if (readychecks) {
      if (invest) {
        readychecks.innerHTML = (c.tradePreparation.checklist || []).map(item => {
          const meta = TB.investTaskMeta(item.id);
          return `<div class="tcheck-item" data-id="${item.id}">
            <div class="tcheck-row">
              <div class="tcheck-main"><div class="tcheck-title"><span>${safe(meta.title)}</span><span class="tcheck-sev ${meta.sev}">${meta.sev}</span></div>
              <select class="task-status" onchange="setTaskStatus('${item.id}', this.value)">
                ${['not_started','in_progress','needs_expert','completed','not_applicable'].map(s => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ')}</option>`).join('')}
              </select></div></div></div>`;
        }).join('');
      } else if (typeof checklistKeys !== 'undefined') {
        if (!Array.isArray(window.state.checks)) window.state.checks = [];
        readychecks.innerHTML = checklistKeys.map((k, i) => `<label class="check"><input type="checkbox" ${window.state.checks.includes(i) ? 'checked' : ''} onchange="toggleCheck(${i},this.checked)"><span>${t(k)}</span></label>`).join('');
      }
    }
    if (currentPage === 'trade' || byId('tradeWorkspace')) renderTradeWorkspace();
  }

  function tradeResult() {
    saveTradeClassification();
  }

  /** Localised partner-fit reasons / summary / label. The engine keeps English (tested); the UI translates by reason id. */
  function fitReasonL(r, co, c, fit) {
    const country = countryLabel(co.country);
    const type = pdTypeLabel(co.type);
    const primary = (fit && fit.matchedProductId && TB.caseProductEntries(c).find(p => p.id === fit.matchedProductId))
      || (fit && fit.matchedProductId && TB.normalizeProductEntry({ id: fit.matchedProductId }))
      || TB.primaryCaseProduct(c);
    const product = primary ? (primary.custom ? (primary.customLabel || primary.label) : productLabelL(primary)) : t('mi_selected_product');
    const matchedCat = primary
      ? (typeof categoryLabelL === 'function'
        ? categoryLabelL(primary.categoryId || primary.family, TB.categoryLabelForProduct?.(primary) || '')
        : (TB.categoryLabelForProduct?.(primary) || ''))
      : '';
    const status = (/Verified$/.test(r.text) ? t('fr_verified') : t('fr_not_verified'));
    const pref = c.targetCity && c.targetCity !== 'all' ? c.targetCity : '';
    switch (r.id) {
      case 'country': return r.ok ? t('fr_country_ok', { country }) : t('fr_country_no', { country, target: countryLabel(TB.resolveCaseTradeContext(c).targetPartnerCountry) });
      case 'role': return t(r.ok ? 'fr_role_ok' : 'fr_role_no', { type });
      case 'product': {
        if (r.multi && r.caseProductTotal > 1 && Array.isArray(r.matchedProductIds) && r.matchedProductIds.length) {
          const names = r.matchedProductIds.map(id => {
            const entry = TB.caseProductEntries(c).find(p => p.id === id) || TB.normalizeProductEntry({ id });
            return entry
              ? (entry.custom ? (entry.customLabel || entry.label) : productLabelL(entry.id || id, entry.label || id))
              : id;
          }).join(', ');
          const vars = { n: r.matchedProductIds.length, total: r.caseProductTotal, products: names };
          if (r.level === 'exact') return t('fr_prod_exact_multi', vars);
          if (r.level === 'category') return t('fr_prod_cat_multi', vars);
        }
        if (r.level === 'exact') return t('fr_prod_exact', { product });
        if (r.level === 'category') return t('fr_prod_cat', { category: matchedCat || localizedCaseCategory(c) || '—' });
        return t('fr_prod_none', { product });
      }
      case 'city': return pref ? t(r.ok ? 'fr_city_pref_ok' : 'fr_city_pref_no', { city: pref }) : t('fr_city', { city: co.city, country });
      case 'import': return t('fr_import', { status });
      case 'warehouse': return t('fr_warehouse', { status });
      case 'manufacturing': return t('fr_mfr', { status });
      default: return r.text;
    }
  }
  function fitSummaryL(fit) {
    const first = fit.productMatch === 'exact' && fit.roleOk ? 'fs_exact'
      : fit.productMatch === 'category' && fit.roleOk ? 'fs_cat'
        : fit.countryOk && fit.roleOk ? 'fs_role' : 'fs_limited';
    const tail = /Import authorization/.test(fit.summary || '') ? 'fs_import' : 'fs_unverified';
    return `${t(first)} ${t(tail)}`;
  }
  function fitLabelL(fit) {
    return fit.productMatch === 'exact' ? t('fl_exact') : fit.productMatch === 'category' ? t('fl_category') : t('fl_none');
  }

  function productLabelsForCompany(co, fit) {
    const ids = (fit && fit.products) || TB.companyProducts(co) || [];
    let labels;
    if (!ids.length) {
      const cats = (fit && fit.productCategories) || TB.companyProductCategories(co) || [];
      labels = cats.map(cid => {
        const cat = (TB.PRODUCT_CATEGORIES || []).find(x => x.id === cid);
        return cat ? categoryLabelL(cat.id, cat.label) : cid;
      }).join(', ') || t('pd_products_unknown');
    } else {
      labels = ids.map(id => {
        const meta = TB.findProductMeta(id);
        return meta ? productLabelL(id, meta.label) : id.replace(/_/g, ' ');
      }).join(', ');
    }
    const note = (co && co.productCoverageNote) ? String(co.productCoverageNote).trim() : '';
    return note ? `${labels} — ${note}` : labels;
  }

  function renderPartnerShortlistBar(c) {
    const bar = byId('partnerShortlistBar');
    if (!bar) return;
    const icon = (n, s) => (typeof tbIcon === 'function' ? tbIcon(n, s) : '');
    const target = TB.resolveCaseTradeContext(c).targetPartnerCountry || '';
    const all = c.shortlistedPartners || [];
    const ids = all.filter(id => { const co = findCompanyById(id); return co && (!target || co.country === target); });
    const hidden = all.length - ids.length;
    const n = ids.length;
    const rows = ids.map(id => {
      const co = findCompanyById(id);
      if (!co) return '';
      const name = co.name.replace(' (FICTIONAL)', '');
      const active = String(c.selectedPartners[0]) === String(id) || String(c.selectedPartners[0]) === String(co.id);
      return `<li class="pd-side-row${active ? ' assessing' : ''}">
        ${typeof companyLogoHtml === 'function' ? companyLogoHtml(co, { className: 'company-logo company-logo-sm' }) : ''}
        <div class="pd-side-main"><button type="button" class="pd-side-name" onclick="openCompany(${co.id})"><strong>${safe(name)}</strong><span>${safe(co.city)}${active ? ` · ${safe(t('pd_assessing'))}` : ''}</span></button>
          ${partnerConnectActionHtml(co.id, { className: 'linklike pd-side-work' })}</div>
        <button type="button" class="pd-side-remove" aria-label="${safe(t('pd_side_remove', { name }))}" title="${safe(t('pd_remove_shortlist'))}" onclick="removePartnerShortlist(${co.id})">${icon('x', 18)}</button>
      </li>`;
    }).join('');
    const countLabel = n <= 3 ? `${n}/3` : String(n);
    bar.style.display = '';
    bar.innerHTML = `<div class="pd-side-head">${icon('bookmark', 20)}<strong>${safe(t('pd_side_title'))}</strong><span class="pd-side-count" aria-label="${safe(t('pd_side_count_aria', { n }))}">${countLabel}</span></div>
      ${n ? `<ul class="pd-side-list">${rows}</ul>` : `<p class="pd-side-empty">${safe(t('pd_side_empty'))}</p>`}
      ${hidden ? `<p class="pd-side-note">${safe(t('pd_shortlist_other_corridor', { n: hidden }))}</p>` : ''}
      <button type="button" class="btn pd-side-cta"${n ? ` onclick="assessPartnerReadiness(${ids[0]})"` : ' disabled aria-disabled="true"'}>${safe(t('pd_side_assess'))} ${icon('arrow-right', 18)}</button>`;
  }

  /** Case-product coverage of one company: tick = listed, dashed = same category only, dash = not listed. */
  function caseProductCoverage(co, c) {
    return (TB.caseProductEntries(c) || []).filter(p => p.id && !p.custom).map(p => ({
      p,
      level: typeof TB.productMatchLevel === 'function' ? TB.productMatchLevel(co, c, p) : 'none'
    }));
  }
  function coverageChipsHtml(cov) {
    if (!cov || !cov.length) return '';
    const icon = (n, s) => (typeof tbIcon === 'function' ? tbIcon(n, s) : '');
    return `<ul class="pd-covs" aria-label="${safe(t('pd_cov_label'))}">${cov.map(({ p, level }) => {
      const label = productLabelL(p.id, p.label);
      const state = level === 'exact' ? 'yes' : level === 'category' ? 'near' : 'no';
      const srText = t(state === 'yes' ? 'pd_cov_yes' : state === 'near' ? 'pd_cov_near' : 'pd_cov_no');
      return `<li class="pd-cov is-${state}">${state === 'yes' ? icon('check', 15) : state === 'near' ? icon('circle-dashed', 15) : icon('minus', 15)}<span>${safe(label)}</span><span class="sr-only">— ${safe(srText)}</span></li>`;
    }).join('')}</ul>`;
  }
  window.partnerCoverageChipsHtml = (co, c) => coverageChipsHtml(caseProductCoverage(co, c));
  window.pdTypeLabel = pdTypeLabel;

  function renderPartners() {
    const c = ensureCase();
    const tradeCtx = TB.resolveCaseTradeContext(c);
    const caseKey = `${c.id || ''}|${c.objective || ''}`;
    if (caseKey !== pdRoleFilterCaseKey) {
      pdRoleFilterCaseKey = caseKey;
      pdIgnoreRoleFilter = false;
    }
    syncPartnerFiltersFromCase();
    const primary = TB.primaryCaseProduct(c);
    const product = primary ? (localizedCaseProduct(c) || (primary.custom ? (primary.customLabel || primary.label) : productLabelL(primary))) : (c.productDescription || t('tp_product_missing'));
    const category = primary ? (localizedCaseCategory(c) || TB.categoryLabelForProduct(primary) || '') : '';
    const cityPref = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
    const partnerCountry = tradeCtx.targetPartnerCountry || '';
    const partnerCountryLabel = partnerCountry ? countryLabel(partnerCountry) : '—';

    if (byId('partnersPageTitle')) byId('partnersPageTitle').textContent = partnersPageTitleForObjective();
    if (byId('partnersPageLead')) {
      byId('partnersPageLead').innerHTML = caseIdentityHtml(c, c.originCountry, partnerCountry || c.targetCountry);
    }
    const pdGuided = presentationGuided();
    const dirToggleHost = byId('partnerDirectoryToggle');
    if (dirToggleHost) {
      // One directory (public sources). The former research/demo toggle filtered nothing.
      dirToggleHost.innerHTML = `${pdGuided
        ? `<div class="pres-guided-banner notice mi-status-banner" style="margin-top:10px" role="note">${t('pd_guided_intro')}</div>${guidedRecommendationCard()}`
        : ''}`;
    }

    // Always use case corridor target — Country control is read-only.
    // Do not fall back to role defaults when the corridor is incomplete.
    const filterCountry = tradeCtx.targetPartnerCountry || '';
    if (byId('partnerCountry')) byId('partnerCountry').value = filterCountry || '';
    const roleTypes = TB.partnerTypesForObjective(c.objective) || null;
    const applyRoleFilter = !!(roleTypes && roleTypes.length && !pdIgnoreRoleFilter);
    const caseFilterProducts = TB.caseProductEntries(c).filter(p => p.id && !p.custom);
    const productFilter = byId('partnerProduct')?.value || 'all';

    if (!filterCountry) {
      const roleBanner = byId('partnerRoleBanner');
      if (roleBanner) roleBanner.innerHTML = '';
      if (byId('pdListHead')) byId('pdListHead').innerHTML = '';
      if (byId('partnerShortlistBar')) byId('partnerShortlistBar').innerHTML = '';
      if (byId('companyGrid')) {
        byId('companyGrid').innerHTML = `<div class="notice">${safe(tradeCtx.message || t('pd_corridor_incomplete'))} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>`;
      }
      return;
    }

    // Specific product id → exact products[] only. case_all / all → exact or category.
    const focusProductId = (productFilter && productFilter !== 'all' && productFilter !== 'case_all')
      ? productFilter
      : null;
    const fitOpts = focusProductId ? { focusProductId } : undefined;

    // Real visitors see only researched companies; the example case (fictional directory) sees the fictional ones.
    const demoDirectory = window.state.partnerDirectoryMode === 'demo';
    const countryPool = companies.filter(co =>
      co.country === filterCountry && (demoDirectory || (!co.fictional && co.directory !== 'demo'))
    );
    const totalInCountry = countryPool.length;

    let rows = countryPool.filter(co => {
      if (applyRoleFilter && typeof TB.companyMatchesPartnerRole === 'function'
        ? !TB.companyMatchesPartnerRole(co, c.objective)
        : (applyRoleFilter && !roleTypes.includes(co.type))) return false;
      if (typeof TB.partnerMatchesProductFilter === 'function') {
        return TB.partnerMatchesProductFilter(co, c, productFilter);
      }
      // Fallback if an older case-engine build is cached without the helper
      const prods = TB.companyProducts(co) || [];
      if (focusProductId) return prods.includes(focusProductId);
      if (productFilter === 'case_all') {
        return caseFilterProducts.some(p => {
          const cats = TB.companyProductCategories(co) || [];
          const meta = TB.findProductMeta(p.id);
          return prods.includes(p.id)
            || !!(meta && meta.family && cats.includes(meta.family))
            || !!(meta && meta.categoryId && cats.includes(meta.categoryId));
        });
      }
      return true;
    });

    rows = rows.map(co => ({ co, fit: TB.partnerFit(co, c, fitOpts) }))
      .sort((a, b) => {
        // Exact product > category; preferred city boost; then rank
        const pa = a.fit.productMatch === 'exact' ? 2 : a.fit.productMatch === 'category' ? 1 : 0;
        const pb = b.fit.productMatch === 'exact' ? 2 : b.fit.productMatch === 'category' ? 1 : 0;
        if (pb !== pa) return pb - pa;
        const ca = cityPref && a.co.city === cityPref ? 1 : 0;
        const cb = cityPref && b.co.city === cityPref ? 1 : 0;
        if (cb !== ca) return cb - ca;
        return b.fit.rank - a.fit.rank;
      });

    renderPartnerShortlistBar(c);

    // The role filter follows the case goal; no banner (removed on request).
    const roleBanner = byId('partnerRoleBanner');
    if (roleBanner) roleBanner.innerHTML = '';

    const icon = (n, s) => (typeof tbIcon === 'function' ? tbIcon(n, s) : '');
    // Coverage of the case's own products, from the engine's match level — no invented score.
    const covOf = co => caseProductCoverage(co, c);
    const scored = rows.map(r => {
      const cov = covOf(r.co);
      return { ...r, cov, exactN: cov.filter(x => x.level === 'exact').length, catN: cov.filter(x => x.level === 'category').length };
    });
    const bestExact = scored.reduce((m, r) => Math.max(m, r.exactN), 0);
    // "Best match" only when one partner clearly covers more of the case's products than all others.
    const leaders = scored.filter(r => r.exactN === bestExact);
    const bestRow = scored.length > 1 && bestExact > 0 && leaders.length === 1 ? leaders[0] : null;

    // Summary + product chips (the chips drive the hidden #partnerProduct select).
    const head = byId('pdListHead');
    if (head) {
      const prodSel = byId('partnerProduct');
      const opts = prodSel ? Array.from(prodSel.options) : [];
      const roles = (TB.partnerTypesForObjective(c.objective) || []).map(pdTypeLabel).join(', ');
      head.innerHTML = `<div class="pd-summary"><p><strong>${safe(t('pd_summary_n', { n: rows.length, country: partnerCountryLabel }))}</strong>${roles ? `<span> · ${safe(roles)}</span>` : ''}</p>
        <button type="button" class="linklike" onclick="openOnboarding(true)">${safe(t('pd_change_in_setup'))}</button></div>
        ${opts.length > 1 ? `<div class="pd-chips" role="group" aria-label="${safe(t('pd_chips_label'))}">${opts.map(o => {
          const on = o.value === prodSel.value;
          return `<button type="button" class="pd-chip${on ? ' on' : ''}" aria-pressed="${on}" onclick="setPdProductChip('${safe(o.value)}')">${safe(o.textContent)}</button>`;
        }).join('')}</div>` : ''}`;
    }

    const grid = byId('companyGrid');
    if (!grid) return;
    grid.className = 'companies mi-partner-grid pd-grid';
    grid.innerHTML = scored.length ? scored.map(row => {
      const { co, cov, exactN, catN } = row;
      const shortlisted = TB.isShortlisted(c, co.id);
      const name = co.name.replace(' (FICTIONAL)', '');
      const y = cov.length;
      let badge = '';
      if (y > 1 && exactN) badge = t('pd_badge_n_of', { n: exactN, total: y });
      else if (exactN) badge = t('pd_badge_exact');
      else if (catN) badge = t('pd_badge_category');
      const best = row === bestRow;
      const badges = `${best ? `<span class="pd-badge pd-badge-best">${icon('star', 15)}${safe(t('pd_badge_best'))}</span>` : ''}${badge ? `<span class="pd-badge${exactN ? ' is-match' : ''}">${safe(badge)}</span>` : ''}`;
      const chips = coverageChipsHtml(cov);
      return `<article class="card mi-partner-card companycard pd-card${shortlisted ? ' shortlisted' : ''}${best ? ' is-best' : ''}" aria-label="${safe(name)}">
        ${badges ? `<div class="pd-badges">${badges}</div>` : ''}
        <div class="company">
          ${typeof companyLogoHtml === 'function' ? companyLogoHtml(co) : `<div class="company-logo">${safe(co.initials)}</div>`}
          <div class="info">
            <strong>${safe(name)}</strong>
            <small>${icon('map-pin', 15)}<span>${safe(co.city)}, ${safe(countryLabel(co.country))} · ${safe(pdTypeLabel(co.type))}</span></small>
          </div>
        </div>
        ${chips}
        ${co.productCoverageNote ? `<p class="pd-desc">${safe(co.productCoverageNote)}</p>` : ''}
        <div class="pd-card-actions">
          <button type="button" class="btn small pd-sl-btn${shortlisted ? ' on' : ''}" aria-pressed="${shortlisted}" onclick="togglePartnerShortlist(${co.id})">${icon(shortlisted ? 'bookmark-check' : 'bookmark', 18)}${safe(shortlisted ? t('pd_card_shortlisted') : t('pd_card_shortlist'))}</button>
          <button type="button" class="linklike pd-view" onclick="openCompany(${co.id})">${safe(t('view_entreprise'))} ${icon('arrow-right', 16)}</button>
          ${shortlisted ? partnerConnectActionHtml(co.id, { className: 'btn small outline pd-work', icon: true }) : ''}
        </div>
      </article>`;
    }).join('') : `<div class="empty">${t('no_profiles')}</div>`;
  }

  window.setPdProductChip = function setPdProductChip(value) {
    const sel = byId('partnerProduct');
    if (!sel) return;
    sel.value = value;
    sel.dataset.userSet = '1';
    renderPartners();
    const btn = Array.from(document.querySelectorAll('#pdListHead .pd-chip')).find(b => b.getAttribute('aria-pressed') === 'true');
    if (btn) btn.focus();
  };

  function togglePartnerShortlist(id) {
    const c = ensureCase();
    if (TB.isShortlisted(c, id)) TB.removeShortlistedPartner(c, id);
    else TB.shortlistPartner(c, id);
    // Keep legacy dashboard saved list in sync for counts
    if (!window.state.saved) window.state.saved = [];
    if (TB.isShortlisted(c, id)) {
      if (!window.state.saved.includes(id)) window.state.saved.push(id);
    } else {
      window.state.saved = window.state.saved.filter(x => x !== id);
    }
    touchCase(c); persist();
    toast(TB.isShortlisted(c, id) ? t('toast_pd_shortlisted') : t('toast_pd_removed'));
    renderPartners();
  }

  function removePartnerShortlist(id) {
    const c = ensureCase();
    TB.removeShortlistedPartner(c, id);
    if (window.state.saved) window.state.saved = window.state.saved.filter(x => x !== id);
    touchCase(c); persist();
    toast(t('toast_pd_removed'));
    renderPartners();
  }

  function selectPartnerForCase(id, opts = {}) {
    const c = ensureCase();
    const co = findCompanyById(id);
    const storeId = co ? co.id : (Number.isFinite(Number(id)) && String(Number(id)) === String(id).trim() ? Number(id) : id);
    const prev = c.selectedPartners[0];
    if (prev != null && String(prev) !== String(storeId) && !opts.force) {
      const prevCo = findCompanyById(prev);
      const ok = confirm(t('pd_replace_confirm', {
        current: prevCo ? prevCo.name.replace(' (FICTIONAL)', '') : String(prev),
        next: co ? co.name.replace(' (FICTIONAL)', '') : String(id)
      }));
      if (!ok) return false;
    }
    TB.shortlistPartner(c, storeId);
    c.selectedPartners = [storeId];
    const country = co?.country || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
    const readinessOpts = TB.readinessOptsFor(co, c);
    if (!c.partnerReadiness[storeId] && !c.partnerReadiness[id]) {
      c.partnerReadiness[storeId] = TB.defaultPartnerReadiness(country, readinessOpts);
    } else {
      const existing = c.partnerReadiness[storeId] || c.partnerReadiness[id];
      c.partnerReadiness[storeId] = TB.migratePartnerReadiness(existing, country, readinessOpts);
      if (c.partnerReadiness[id] && String(id) !== String(storeId)) delete c.partnerReadiness[id];
    }
    touchCase(c); persist();
    toast(t('toast_pd_selected'));
    return true;
  }

  function assessPartnerReadiness(id) {
    if (!selectPartnerForCase(id)) return;
    go('readiness');
    // Re-render after navigation so the linked partner is never shown as empty
    if (typeof renderPartnerReadiness === 'function') renderPartnerReadiness();
  }

  function openCepaForPartner(id) {
    const company = companies.find(x => x.id === id);
    const c = ensureCase();
    c.selectedPartners = [id];
    if (company?.sector) c.sector = company.sector;
    touchCase(c); persist();
    if (TB.isInvestmentPath(c)) go('readiness');
    else go('trade');
    toast(t('toast_case_partner'));
  }

  function openCepaFromMarket() { continueFromMarket(); }

  function startOrOpenCase(opts = {}) {
    const c = ensureCase();
    if (opts.partnerId != null) c.selectedPartners = [opts.partnerId];
    if (opts.product != null) {
      const incoming = String(opts.product);
      const incomingGeneric = TB.isGenericProductLabel(incoming);
      const currentGeneric = TB.isGenericProductLabel(c.productDescription);
      // Never replace a specific case product with generic "Automotive components"
      if (!incomingGeneric && (currentGeneric || !(c.caseProducts && c.caseProducts.length))) {
        c.productDescription = incoming;
      }
    }
    if (opts.sector != null) c.sector = opts.sector;
    if (opts.directionIndex != null) {
      c.originCountry = opts.directionIndex === 0 ? 'Germany' : 'Indonesia';
      c.targetCountry = opts.directionIndex === 0 ? 'Indonesia' : 'Germany';
    }
    touchCase(c); persist();
    syncCaseToTradeForm();
    go(TB.isInvestmentPath(c) ? 'readiness' : 'trade');
  }

  function meetingPackHtml(company) {
    const c = ensureCase();
    const qs = [
      ...(c.tradePreparation.unresolvedQuestions || []).slice(0, 4),
      ...criticalTradeOpen().slice(0, 3).map(o => (TB.isInvestmentPath(c) ? TB.investTaskMeta(o.id) : TB.tradeTaskMeta(o.id)).ask)
    ].filter(Boolean);
    return `<div class="meeting-pack">
      <h4>${t('mp_from_case')}</h4>
      <div><strong>${safe(c.companyName || t('mi_your_company'))}</strong> ↔ <strong>${safe(company?.name || t('nav_partners'))}</strong></div>
      <div>${t('mp_product_rel', { product: safe(c.productDescription || c.sector || t('fu_none')), relationship: safe(strategyLabel(c.entryStrategy) || String(c.objective).replace(/_/g, ' ')) })}</div>
      <div>${t('mp_findings', { n: (c.marketResearch.findings || []).length, entry: safe(strategyLabel(c.entryStrategy) || t('mi_select_strategy')) })}</div>
      <div style="margin-top:8px"><strong>${t('mp_open_qs')}</strong><ul>${(qs.length ? qs : [t('mp_default_q')]).slice(0, 5).map(q => `<li>${safe(q)}</li>`).join('')}</ul></div>
      <div><strong>${t('mp_docs')}</strong><ul><li>${t('mp_doc_onepager')}</li><li>${t('mp_doc_tech')}</li><li>${t('mp_doc_terms')}</li>${TB.isInvestmentPath(c) ? `<li>${t('mp_doc_invest')}</li>` : `<li>${t('mp_doc_hs')}</li>`}</ul></div>
      <p class="muted" style="margin:0">${t('mp_request_note')}</p>
    </div>`;
  }

  let pendingMeetingId = null;
  function openMeeting(id) {
    const c = ensureCase();
    c.selectedPartners = [id];
    touchCase(c); persist();
    const open = criticalTradeOpen();
    pendingMeetingId = id;
    window.pendingMeetingId = id;
    const company = companies.find(x => x.id === id);
    byId('gateTitle').textContent = t('gate_preview_title');
    byId('gateLead').textContent = open.length
      ? t('gate_preview_open', { n: open.length })
      : t('gate_preview_ready', { name: company?.name || t('nav_partners') });
    const gateList = byId('gateList');
    gateList.className = '';
    gateList.innerHTML = `${meetingPackHtml(company)}${open.length ? `<ul class="gate-list">${open.slice(0, 5).map(o => `<li><strong>${o.sev}</strong> — ${safe((TB.isInvestmentPath(c) ? TB.investTaskMeta(o.id) : TB.tradeTaskMeta(o.id)).title)}</li>`).join('')}</ul>` : ''}`;
    byId('gateFinish').textContent = TB.isInvestmentPath(c) ? t('gate_finish_invest') : t('gate_finish_trade');
    byId('gateAnyway').textContent = t('gate_continue_request');
    byId('gateback').classList.add('show');
  }

  function goCepaFromGate() {
    byId('gateback').classList.remove('show');
    const c = ensureCase();
    if (pendingMeetingId) c.selectedPartners = [pendingMeetingId];
    go(TB.isInvestmentPath(c) ? 'readiness' : 'trade');
  }

  function confirmMeetingAnyway() {
    byId('gateback').classList.remove('show');
    if (pendingMeetingId) showMeetingModal(pendingMeetingId);
    pendingMeetingId = null;
  }

  function submitMeeting() {
    let date = byId('meetingDate').value;
    if (!date || date < new Date().toISOString().slice(0, 10)) { toast(t('toast_date')); return; }
    let obj = byId('meetingObjective').value.trim();
    if (!obj) { toast(t('toast_obj')); return; }
    const c = ensureCase();
    const openGaps = criticalTradeOpen().map(o => o.id);
    const meeting = {
      id: Date.now(),
      caseId: c.id,
      companyId: meetingCompany,
      date, time: byId('meetingTime').value,
      objective: obj,
      status: 'Requested',
      notes: '',
      decisions: '',
      tasks: [],
      pack: {
        product: c.productDescription,
        strategy: c.entryStrategy,
        questions: [...(c.tradePreparation.unresolvedQuestions || [])],
        findings: [...(c.marketResearch.findings || [])].slice(0, 5)
      },
      cepaOpen: openGaps
    };
    window.state.meetings.push(meeting);
    c.meetings = c.meetings || [];
    c.meetings.push(meeting.id);
    c.selectedPartners = [meetingCompany];
    touchCase(c); persist();
    closeModal(); go('meetings'); toast(t('toast_meeting'));
  }

  function confirmMeeting(id) {
    const m = window.state.meetings.find(x => x.id === id);
    if (!m) return;
    m.status = 'Confirmed';
    // Do not invent format — legacy meetings without format stay ineligible for trip planning
    const c = ensureCase();
    if (c.meetingPack && (c.meetingPack.status === 'Requested' || c.meetingPack.status === 'Draft')) {
      c.meetingPack.status = 'Confirmed';
    }
    touchCase(c); persist();
    renderMeetings();
    toast(t('toast_cm_meet_confirmed'));
  }

  function meetStatusL(status) {
    const key = 'cm_meet_status_' + String(status || '').toLowerCase();
    const v = t(key);
    return v === key ? String(status || '') : v;
  }

  /** Proposed → Confirmed → (Plan trip, in person only) → Completed → Follow-up. */
  function meetPathHtml(m) {
    if (m.status === 'Cancelled') return '';
    const steps = ['proposed', 'confirmed'].concat(m.format === 'in_person' ? ['trip'] : [], ['completed', 'followup']);
    const st = m.status === 'Confirmed' ? (m.format === 'in_person' ? 'trip' : 'completed')
      : m.status === 'Completed' ? 'followup' : 'confirmed';
    const cur = steps.indexOf(st);
    return `<ol class="cm-path" aria-label="${safe(t('cm_path_label'))}">${steps.map((k, i) =>
      `<li class="${i < cur ? 'is-done' : i === cur ? 'is-now' : ''}"${i === cur ? ' aria-current="step"' : ''}><span>${safe(t('cm_path_' + k))}</span></li>`).join('')}</ol>`;
  }

  /** The single next-step button for a meeting. */
  function meetNextHtml(m, format) {
    if (m.status === 'Draft' || m.status === 'Requested' || m.status === 'Proposed') {
      return `<button class="btn small" onclick="confirmMeeting(${m.id})">${t('cm_meet_confirm')}</button>`;
    }
    if (m.status === 'Confirmed' && !format) {
      return `<button class="btn small" onclick="setMeetingFormat(${m.id},'in_person')">${t('cm_meet_set_in_person')}</button>
        <button class="btn small outline" onclick="setMeetingFormat(${m.id},'online')">${t('cm_meet_set_online')}</button>`;
    }
    if (m.status === 'Confirmed' && format === 'in_person') {
      return `<button class="btn small" onclick="go('itinerary')">${t('cm_next_plan_trip')}</button>
        <button type="button" class="linklike" onclick="setMeetingStatus(${m.id},'Completed')">${t('cm_meet_complete')}</button>`;
    }
    if (m.status === 'Confirmed') {
      return `<button class="btn small" onclick="setMeetingStatus(${m.id},'Completed')">${t('cm_meet_complete')}</button>
        <button type="button" class="linklike" onclick="joinMeetingCall(${m.id})">${t('cm_join_demo_call')}</button>`;
    }
    if (m.status === 'Completed') {
      return `<button class="btn small" onclick="openPartnerTab('meetings','results')">${t('cm_next_followup')}</button>`;
    }
    return '';
  }

  function renderMeetings() {
    const list = byId('meetingList');
    if (!list) return;
    const c = ensureCase();
    const rows = window.state.meetings.filter(m => TB.meetingBelongsToCase(m, c.id));
    const previous = TB.previousDirectionMeetings(c, window.state.meetings);
    const previousHtml = previous.length ? `<details class="meet-previous"><summary>${t('cm_meet_previous', { n: previous.length })}</summary>
      ${previous.map(m => {
        const co = findCompanyById(m.companyId);
        return `<div class="listrow"><div><strong>${safe(m.title || co?.name || t('cm_meet_untitled'))}</strong>
          <small>${safe(m.date)} ${safe(m.time || '')}${co ? ` · ${safe(co.name)} · ${safe(t('trip_partner_based', { place: `${co.city}, ${countryLabel(co.country)}` }))}` : ''}</small></div>
          <button class="btn small outline" onclick="deleteMeeting(${m.id})">${t('remove')}</button></div>`;
      }).join('')}</details>` : '';
    list.innerHTML = (rows.length ? rows.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(m => {
      const co = findCompanyById(m.companyId);
      const format = m.format || '';
      const formatLabel = format === 'online' ? t('cm_meet_online')
        : format === 'in_person' ? t('cm_meet_in_person')
          : t('cm_meet_format_unknown');
      const tripOk = TB.isTripEligibleMeeting(m);
      return `<div class="listrow cm-meet">
        <div class="cm-meet-main">
          <div class="cm-meet-top"><strong>${safe(m.title || co?.name || t('cm_meet_untitled'))}</strong><span class="cm-meet-status is-${safe(String(m.status || '').toLowerCase())}">${safe(meetStatusL(m.status))}</span></div>
          <small>${safe(m.date)} ${safe(m.time || '')}${co ? ` · ${safe(t('trip_partner_based', { place: co.city }))}` : ''} · ${formatLabel}</small>
          ${m.zonesLabel ? `<div class="mi-meta">${safe(m.zonesLabel)}</div>` : ''}
          ${m.agenda || m.objective ? `<p class="cm-meet-agenda">${safe(m.agenda || m.objective)}</p>` : ''}
          ${meetPathHtml(m)}
          ${!format && m.status === 'Confirmed' ? `<p class="mi-meta" style="margin:6px 0 0">${t('cm_meet_set_format')}</p>` : ''}
          ${m.link ? `<a class="cm-meet-link" href="${safe(m.link)}" target="_blank" rel="noopener">${t('cm_meet_open_link')}</a>` : ''}
          ${m.location ? `<div class="cm-meet-loc">${t('cm_meet_location')}: ${safe(m.location)}</div>` : ''}
          ${m.notes ? `<p class="cm-meet-agenda">${t('notes_label')}: ${safe(m.notes)}</p>` : ''}
        </div>
        <div class="cm-meet-actions">
          ${meetNextHtml(m, format)}
          <details class="cm-meet-more">
            <summary>${t('cm_meet_more')}</summary>
            <div class="cm-meet-more-list">
              ${tripOk ? `<button type="button" class="linklike" onclick="openFactoryPrep(${m.id})">${t('cm_meet_factory')}</button>` : ''}
              ${m.status !== 'Cancelled' && m.status !== 'Completed' ? `<button type="button" class="linklike" onclick="setMeetingStatus(${m.id},'Cancelled')">${t('cm_meet_cancel')}</button>` : ''}
              <button type="button" class="linklike is-danger" onclick="deleteMeeting(${m.id})">${t('remove')}</button>
            </div>
          </details>
        </div>
      </div>`;
    }).join('') : `<div class="empty">${t('no_meetings')}</div>`) + previousHtml;
  }

  function setMeetingFormat(id, format) {
    const m = window.state.meetings.find(x => x.id === id);
    if (!m) return;
    if (format !== 'online' && format !== 'in_person') return;
    m.format = format;
    persist();
    renderMeetings();
    if (typeof renderTripPlanning === 'function' && currentPage === 'itinerary') renderTripPlanning();
    toast(t('toast_cm_meet_format', { format: format === 'online' ? t('cm_meet_online') : t('cm_meet_in_person') }));
  }

  function addNote(id) {
    const m = window.state.meetings.find(x => x.id === id);
    if (!m) return;
    let note = prompt(t('prompt_meeting_notes'), m.notes || '');
    if (note !== null) {
      m.notes = note.slice(0, 4000);
      const c = ensureCase();
      if (!c.followUpTasks) c.followUpTasks = [];
      c.followUpTasks.push({ id: Date.now(), meetingId: id, text: m.notes.slice(0, 200), status: 'open' });
      touchCase(c); persist(); renderMeetings(); toast(t('toast_follow'));
    }
  }

  function makeTrip() {
    if (typeof saveTripPlan === 'function') {
      saveTripPlan();
      return;
    }
    if (typeof renderTripPlanning === 'function') renderTripPlanning();
  }

  // —— Onboarding: User → Company → Objective (replacement parts) ——
  const stages = [
    { id: 'first_time', labelKey: 'ob_exp_first_time' },
    { id: 'some_experience', labelKey: 'ob_exp_some_experience' },
    { id: 'experienced', labelKey: 'ob_exp_experienced' },
    { id: 'exploring', labelKey: 'ob_exp_exploring' }
  ];
  function stageLabel(s) {
    return s ? t(s.labelKey) : '';
  }

  function emptyOnboardingDraft(p = {}) {
    const role = p.role || window.state.role || 'german';
    const products = (p.products || []).map(TB.normalizeProductEntry).filter(Boolean);
    return {
      contactName: p.contactName || '',
      contactEmail: p.contactEmail || '',
      // The interface language the user is looking at wins over an older saved preference.
      preferredLanguage: window.state.lang || p.preferredLanguage || 'en',
      companyName: p.companyName || '',
      role,
      homeCity: p.homeCity || '',
      businessTypes: Array.isArray(p.businessTypes) ? p.businessTypes.slice() : (p.companyRole === 'importer' ? ['distributor'] : ['manufacturer']),
      sector: 'Automotive',
      products,
      caseProductIds: (p.caseProductIds || products.map(x => x.id)).slice(),
      customProduct: p.customProduct || '',
      goal: p.goal || null,
      targetCity: p.targetCity || 'all',
      stage: p.stage || p.marketExperience || 'first_time',
      marketExperience: p.marketExperience || p.stage || 'first_time',
      companyRole: p.companyRole || 'exporter',
      componentType: p.componentType || '',
      productDescription: p.productDescription || ''
    };
  }

  window.onboardToggleBusinessType = function (id) {
    const cur = new Set(onboardingDraft.businessTypes || []);
    const removingLast = cur.has(id) && cur.size === 1;
    if (cur.has(id)) cur.delete(id); else cur.add(id);
    onboardingDraft.businessTypes = [...cur];
    const objs = TB.objectivesForBusinessTypes(onboardingDraft.businessTypes);
    if (!objs.some(o => o.id === onboardingDraft.goal)) onboardingDraft.goal = objs[0]?.id || null;
    renderOnboarding();
    if (removingLast || !(onboardingDraft.businessTypes || []).length) {
      toast(t('toast_biz_type'));
    }
  };

  window.onboardToggleProduct = function (productId, categoryId) {
    const meta = TB.findProductMeta(productId) || { id: productId, categoryId, label: productId, family: 'general_auto' };
    let products = draftProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx >= 0) {
      products.splice(idx, 1);
      onboardingDraft.caseProductIds = (onboardingDraft.caseProductIds || []).filter(id => id !== productId);
    } else {
      const entry = TB.normalizeProductEntry({
        id: meta.id,
        label: meta.label,
        categoryId: meta.categoryId || categoryId,
        family: meta.family,
        custom: !!meta.custom,
        customLabel: meta.custom ? (onboardingDraft.customProduct || '') : ''
      });
      products.push(entry);
      onboardingDraft.caseProductIds = [...new Set([...(onboardingDraft.caseProductIds || []), productId])];
    }
    onboardingDraft.products = products;
    onboardingDraft.componentType = products[0]?.family || '';
    onboardingDraft.productDescription = TB.productsToDescription(products);
    renderOnboarding();
  };

  window.onboardToggleCaseProduct = function (productId) {
    const cur = new Set(onboardingDraft.caseProductIds || []);
    if (cur.has(productId)) cur.delete(productId); else cur.add(productId);
    if (!cur.size && draftProducts().length) cur.add(draftProducts()[0].id);
    onboardingDraft.caseProductIds = [...cur];
    renderOnboarding();
  };

  window.onboardSelectObjective = function (id) {
    onboardingDraft.goal = id;
    renderOnboarding();
  };

  window.onboardSetLang = function (lang) {
    onboardingDraft.preferredLanguage = lang;
    if (typeof setLang === 'function') setLang(lang);
    renderOnboarding();
  };

  window.onboardSetCountry = function (role) {
    if (!['german', 'indonesian'].includes(role)) return;
    onboardingDraft.role = role;
    onboardingDraft.targetCity = 'all';
    // Home country drives presentation: Indonesia → Guided, Germany → Compact
    if (window.TBPresentation && typeof window.TBPresentation.syncPresentationFromHomeCountry === 'function') {
      window.TBPresentation.syncPresentationFromHomeCountry(role, { silent: true, skipPersist: true });
    }
    if (typeof updatePresentationHint === 'function') updatePresentationHint();
    renderOnboarding();
  };

  const OB_ICONS = {
    braking: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M17.5 5.2a8.5 8.5 0 0 1 2.9 4.3"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
    filtration: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
    suspension: '<path d="M12 2.5v3M12 18.5v3"/><path d="M7 5.5h10L7 9h10L7 12.5h10L7 16h10"/><path d="M8 18.5h8"/>',
    engine: '<path d="M5 9h3l1.5-2h5L16 9h3v8H5z"/><path d="M2.5 11v4M21.5 11v4M9 12.5h6"/>',
    transmission: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>',
    electrical: '<path d="M13 2.5 5.5 13.5H11l-1 8 7.5-11H12z"/>',
    cooling: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    other: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
  };
  function obIcon(id, size = 20) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${OB_ICONS[id] || OB_ICONS.other}</svg>`;
  }

  /** Live Partnership Case preview in the onboarding aside — fills in as the user answers. */
  window.renderOnboardPreview = function () {
    const node = byId('onboardPreview');
    if (!node) return;
    const d = onboardingDraft || {};
    const home = d.role === 'indonesian' ? 'Indonesia' : 'Germany';
    const target = home === 'Germany' ? 'Indonesia' : 'Germany';
    const code = c => (c === 'Germany' ? 'DE' : 'ID');
    const caseProducts = draftCaseProducts();
    const targetCity = d.targetCity && d.targetCity !== 'all' ? d.targetCity : '';
    const rows = [
      [t('ob_contact'), d.contactName],
      [t('ob_company'), d.companyName],
      [t('ob_biz_types').replace(/\s*\(.*\)\s*$/, ''), (d.businessTypes || []).map(id => t('ob_bt_' + id)).join(', ')],
      [t('ob_case_products'), productsDescriptionL(caseProducts)],
      [t('ob_sum_goal'), d.goal ? objectiveLabel(d.goal) : '']
    ];
    const has = v => !!String(v || '').trim();
    const filled = rows.filter(r => has(r[1])).length;
    node.innerHTML = `
      <div class="obx-preview-head"><span>${t('ob_preview_title')}</span><span class="obx-count">${filled}/${rows.length}</span></div>
      <div class="obx-route" role="img" aria-label="${t('ob_corridor')}: ${safe(countryLabel(home))} → ${safe(countryLabel(target))}">
        <div class="obx-node"><b>${code(home)}</b><span>${safe(countryLabel(home))}</span><small>${safe(d.homeCity || '—')}</small></div>
        <div class="obx-line" aria-hidden="true"><i></i></div>
        <div class="obx-node end"><b>${code(target)}</b><span>${safe(countryLabel(target))}</span><small>${safe(targetCity || '—')}</small></div>
      </div>
      <dl class="obx-rows">${rows.map(([k, v]) => `<div class="${has(v) ? 'on' : ''}"><dt>${safe(k)}</dt><dd>${has(v) ? safe(v) : '<span class="obx-skel"></span>'}</dd></div>`).join('')}</dl>
      ${filled ? '' : `<p class="obx-empty">${t('ob_preview_empty')}</p>`}`;
  };

  // Demo button: local copies only, never on the deployed site.
  const DEMO_ALLOWED = ['127.0.0.1', 'localhost'].includes(location.hostname);
  window.renderOnboarding = function () {
    const d = onboardingDraft;
    const stepCount = 3;
    byId('onboardStepLabel').textContent = t('ob_step', { n: onboardingStep + 1, total: stepCount });
    const prog = byId('onboardProgress');
    prog.setAttribute('aria-valuenow', String(onboardingStep + 1));
    prog.setAttribute('aria-valuemax', String(stepCount));
    prog.classList.add('obx-rail');
    prog.style.gridTemplateColumns = '';
    const tick = '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>';
    prog.innerHTML = [0, 1, 2].map(i => `<span class="${i < onboardingStep ? 'done' : ''}${i === onboardingStep ? ' current' : ''}"><b>${i < onboardingStep ? tick : i + 1}</b><em>${t('ob_rail_' + (i + 1))}</em></span>`).join('');

    const products = draftProducts();
    const caseProducts = draftCaseProducts();
    const objectives = TB.objectivesForBusinessTypes(d.businessTypes || []);
    const targetCountry = d.role === 'indonesian' ? 'Germany' : 'Indonesia';
    const live = 'renderOnboardPreview()';
    let idx = 0;
    const st = () => `style="--i:${idx++}"`;
    let body = '';

    if (onboardingStep === 0) {
      body = `<header class="obx-head" ${st()}><div class="onboard-kicker">${t('ob_sec_a')}</div>
        <h1 id="onboardingTitle">${t('ob_t_user')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_user')}</p></header>
        <div class="obx-grid2" ${st()}>
          <div class="obx-field"><label for="onboardContactName">${t('ob_full_name')}</label><input id="onboardContactName" maxlength="80" autocomplete="name" value="${safe(d.contactName)}" placeholder="e.g. Katrin Vossberg" oninput="onboardingDraft.contactName=this.value;${live}"></div>
          <div class="obx-field"><label for="onboardContactEmail">${t('ob_email')}</label><input id="onboardContactEmail" type="email" maxlength="120" autocomplete="email" value="${safe(d.contactEmail)}" placeholder="name@company.example" oninput="onboardingDraft.contactEmail=this.value"></div>
        </div>
        <div class="obx-field" ${st()}><label id="onboardLangLabel">${t('ob_pref_lang')}</label>
          <div class="obx-seg" role="radiogroup" aria-labelledby="onboardLangLabel">
            ${[['en', 'English'], ['de', 'Deutsch'], ['id', 'Bahasa Indonesia']].map(([code, label]) =>
              `<button type="button" role="radio" aria-checked="${d.preferredLanguage === code}" class="onboard-chip ${d.preferredLanguage === code ? 'selected' : ''}" onclick="onboardSetLang('${code}')"><span class="obx-code">${code.toUpperCase()}</span>${label}</button>`).join('')}
          </div>
        </div>
        <div class="onboard-choice-note" ${st()}>${t('ob_no_account')}</div>
        ${DEMO_ALLOWED ? `<section class="obx-demo" aria-labelledby="obDemoTitle" ${st()}>
          <div><h2 id="obDemoTitle">${t('ob_demo_title')}</h2><p>${t('ob_demo_lead')}</p></div>
          <div class="obx-demo-actions">
            <button type="button" class="btn small outline" onclick="loadDemoCase('de_id')">${t('ob_demo_de_id')}</button>
            <button type="button" class="btn small outline" onclick="loadDemoCase('id_de')">${t('ob_demo_id_de')}</button>
          </div>
        </section>` : ''}`;
    } else if (onboardingStep === 1) {
      body = `<header class="obx-head" ${st()}><div class="onboard-kicker">${t('ob_sec_b')}</div>
        <h1 id="onboardingTitle">${t('ob_t_company')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_company')}</p></header>
        <div class="obx-grid2 wide-first" ${st()}>
          <div class="obx-field"><label for="onboardCompany">${t('ob_company')}</label><input id="onboardCompany" maxlength="80" autocomplete="organization" value="${safe(d.companyName)}" placeholder="${d.role === 'german' ? 'e.g. Berlin BrakeTech GmbH' : 'e.g. Bandung Filters'}" oninput="onboardingDraft.companyName=this.value;${live};onboardSyncNext()"></div>
          <div class="obx-field"><label for="onboardHomeCity">${t('ob_city')}</label><input id="onboardHomeCity" maxlength="60" value="${safe(d.homeCity)}" placeholder="${d.role === 'german' ? 'e.g. Berlin' : 'e.g. Bandung'}" oninput="onboardingDraft.homeCity=this.value;${live}"></div>
        </div>
        <div class="obx-field" ${st()}><label id="onboardCountryLabel">${t('ob_country')}</label>
          <div class="obx-radios two" role="radiogroup" aria-labelledby="onboardCountryLabel">
            ${[['german', 'Germany', 'DE', t('ob_role_de_s')], ['indonesian', 'Indonesia', 'ID', t('ob_role_id_s')]].map(([role, country, code, sub]) =>
              `<button type="button" role="radio" class="onboard-option obx-radio ${d.role === role ? 'selected' : ''}" aria-checked="${d.role === role}" onclick="onboardSetCountry('${role}')"><span class="obx-mono">${code}</span><span class="obx-radio-text"><strong>${countryLabel(country)}</strong><small>${sub}</small></span><span class="obx-dot" aria-hidden="true"></span></button>`).join('')}
          </div>
        </div>
        <div class="obx-field" ${st()}><label id="onboardBizLabel">${t('ob_biz_types')}</label>
          <div class="onboard-chiprow" role="group" aria-labelledby="onboardBizLabel">
            ${TB.BUSINESS_TYPES.map(bt => {
              const selected = (d.businessTypes || []).includes(bt.id);
              return `<button type="button" class="onboard-chip ${selected ? 'selected' : ''}" aria-pressed="${selected}" onclick="onboardToggleBusinessType('${bt.id}')">${t('ob_bt_' + bt.id)}</button>`;
            }).join('')}
          </div>
          ${!(d.businessTypes || []).length ? `<p class="onboard-field-error" id="onboardBizHint" role="status">${t('ob_biz_required')}</p>` : ''}
        </div>
        <div class="obx-field" ${st()}><label class="onboard-select-label">${t('ob_product_cats')}</label>
          <div class="obx-cats">
            ${(TB.listOnboardingCategories ? TB.listOnboardingCategories() : TB.PRODUCT_CATEGORIES).map(cat => {
              const n = cat.products.filter(p => products.some(x => x.id === p.id)).length;
              return `<section class="obx-cat ${n ? 'has' : ''}" aria-label="${safe(categoryLabelL(cat.id, cat.label))}">
                <div class="obx-cat-head"><span class="obx-cat-icon">${obIcon(cat.id)}</span><strong>${safe(categoryLabelL(cat.id, cat.label))}</strong>${n ? `<span class="obx-badge">${n}</span>` : ''}</div>
                <div class="onboard-chiprow compact">
                  ${cat.products.map(p => {
                    const on = products.some(x => x.id === p.id);
                    return `<button type="button" class="onboard-chip ${on ? 'selected' : ''}" aria-pressed="${on}" onclick="onboardToggleProduct('${p.id}','${cat.id}')">${safe(productLabelL(p.id, p.label))}</button>`;
                  }).join('')}
                </div>
              </section>`;
            }).join('')}
          </div>
        </div>
        ${(products.some(p => p.id === 'custom' || p.custom) || (d.businessTypes || []).length) ? `
          <div class="obx-field" ${st()}><label for="onboardCustomProduct">${t('ob_custom_product')}</label>
            <input id="onboardCustomProduct" maxlength="120" value="${safe(d.customProduct || '')}" placeholder="e.g. Cabin pollen filters"
              oninput="onboardingDraft.customProduct=this.value; const p=(onboardingDraft.products||[]).find(x=>x.id==='custom'); if(p){p.customLabel=this.value;p.label=this.value||'Custom product'; onboardingDraft.productDescription=TBCase.productsToDescription(onboardingDraft.products);} ${live}">
          </div>` : ''}`;
    } else {
      const exp = stages.find(s => s.id === d.marketExperience) || stages[0];
      body = `<header class="obx-head" ${st()}><div class="onboard-kicker">${t('ob_sec_c')}</div>
        <h1 id="onboardingTitle">${t('ob_t_objective')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_objective')}</p></header>
        ${!(d.businessTypes || []).length ? `<div class="notice" ${st()}>${t('ob_need_biz_type')}</div>` : `
        <div class="obx-radios" role="radiogroup" aria-labelledby="onboardingTitle" ${st()}>
          ${objectives.map(o => `<button type="button" role="radio" class="onboard-option obx-radio ${d.goal === o.id ? 'selected' : ''}" aria-checked="${d.goal === o.id}" onclick="onboardSelectObjective('${o.id}')">
            <span class="obx-mono">${obIcon('target', 18)}</span><span class="obx-radio-text"><strong>${safe(objectiveLabel(o.id) || o.label)}</strong><small>${t('ob_obj_hint')}</small></span><span class="obx-dot" aria-hidden="true"></span></button>`).join('') || `<div class="notice">${t('ob_need_biz_type')}</div>`}
        </div>`}
        <div class="obx-field" ${st()}><label id="onboardCaseProdLabel">${t('ob_case_products')}</label>
          <div class="onboard-chiprow" role="group" aria-labelledby="onboardCaseProdLabel">
            ${products.length ? products.map(p => {
              const on = (d.caseProductIds || []).includes(p.id);
              return `<button type="button" class="onboard-chip ${on ? 'selected' : ''}" aria-pressed="${on}" onclick="onboardToggleCaseProduct('${p.id}')">${safe(p.custom ? (p.customLabel || p.label) : productLabelL(p.id, p.label))}</button>`;
            }).join('') : `<span class="muted">${t('ob_no_products_yet')}</span>`}
          </div>
          <p class="obx-help">${t('ob_case_products_hint')}</p>
        </div>
        <div class="obx-field" ${st()}><label for="onboardExperience">${t('ob_experience')}</label>
          <select class="onboard-select" id="onboardExperience" onchange="onboardingDraft.stage=this.value;onboardingDraft.marketExperience=this.value">
            ${stages.filter(s => s.id !== 'exploring').map(s => `<option value="${s.id}" ${d.marketExperience === s.id ? 'selected' : ''}>${stageLabel(s)}</option>`).join('')}
          </select>
        </div>
        <div class="onboard-summary obx-summary-mobile" ${st()}>
          <div class="srow"><span>${t('ob_company')}</span><strong>${safe(d.companyName || '—')}</strong></div>
          <div class="srow"><span>${t('ob_country')}</span><strong>${countryLabel(d.role === 'german' ? 'Germany' : 'Indonesia')} → ${countryLabel(targetCountry)}</strong></div>
          <div class="srow"><span>${t('ob_biz_types')}</span><strong>${safe((d.businessTypes || []).map(id => t('ob_bt_' + id)).join(', ') || '—')}</strong></div>
          <div class="srow"><span>${t('ob_sum_goal')}</span><strong>${safe(objectiveLabel(d.goal) || '—')}</strong></div>
          <div class="srow"><span>${t('ob_case_products')}</span><strong>${safe(productsDescriptionL(caseProducts) || '—')}</strong></div>
          <div class="srow"><span>${t('ob_experience')}</span><strong>${safe(stageLabel(exp))}</strong></div>
        </div>`;
    }

    const bodyNode = byId('onboardBody');
    const stepChanged = bodyNode.dataset.step !== String(onboardingStep);
    bodyNode.dataset.step = String(onboardingStep);
    bodyNode.classList.toggle('obx-enter', stepChanged);
    if (stepChanged) bodyNode.scrollTop = 0;
    bodyNode.innerHTML = body;
    renderOnboardPreview();
    byId('onboardBack').disabled = onboardingStep === 0;
    byId('onboardNext').innerHTML = (onboardingStep === 2 ? t('ob_create_case') : t('ob_continue')) + ' <span aria-hidden="true">→</span>';
    onboardSyncNext();
  };

  /**
   * Continue is blocked until the step meets TBCase.isSetupComplete's rules. A setup finished
   * without a company name was treated as incomplete on the next load and reopened every time.
   */
  window.onboardSyncNext = function () {
    const d = onboardingDraft;
    const needCompany = !String(d.companyName || '').trim();
    const needBiz = !(d.businessTypes || []).length;
    const needProducts = !draftProducts().length;
    const needGoal = !d.goal;
    const blocked = (onboardingStep === 1 && (needCompany || needBiz || needProducts)) || (onboardingStep === 2 && (needGoal || !draftCaseProducts().length));
    byId('onboardNext').disabled = blocked;
    if (blocked) {
      let why = '';
      if (onboardingStep === 1 && needCompany) why = t('ob_company_required');
      else if (onboardingStep === 1 && needBiz) why = t('ob_biz_required');
      else if (onboardingStep === 1 && needProducts) why = t('toast_products');
      else if (onboardingStep === 2 && needGoal) why = t('toast_goal');
      else if (onboardingStep === 2) why = t('toast_case_products');
      byId('onboardNext').title = why;
      byId('onboardNext').setAttribute('aria-description', why);
    } else {
      byId('onboardNext').removeAttribute('title');
      byId('onboardNext').removeAttribute('aria-description');
    }
  };

  // Top-bar language buttons inside Company Setup update the draft too, so completing setup keeps that language.
  const setLangBeforeOnboarding = window.setLang;
  if (typeof setLangBeforeOnboarding === 'function') {
    window.setLang = function (lang) {
      const out = setLangBeforeOnboarding.apply(this, arguments);
      if (onboardingDraft && byId('onboarding')?.classList.contains('show')) {
        onboardingDraft.preferredLanguage = lang;
        renderOnboarding();
      }
      return out;
    };
  }

  function hasOwnSetup() {
    return !!(window.state.onboardingComplete || (window.state.cases || []).some(c => c.companyName));
  }

  // Same path as a user finishing Setup; a new case is added, existing cases are kept.
  function applyDemoSetup(demo) {
    onboardingEditMode = false;
    onboardingDraft = { ...emptyOnboardingDraft({}), ...demo, preferredLanguage: window.state.lang || 'en' };
    completeOnboarding(false);
  }

  window.loadDemoCase = function (direction) {
    if (!DEMO_ALLOWED) return;
    const demo = TB.demoSetupDraft(direction);
    if (!demo) return;
    // Ask before anything entered so far is replaced: a finished Setup, a named case, or typed answers.
    const typed = ['contactName', 'contactEmail', 'companyName'].some(k => String((onboardingDraft || {})[k] || '').trim());
    if ((hasOwnSetup() || typed) && !window.confirm(t('ob_demo_confirm'))) return;
    applyDemoSetup(demo);
  };

  // Landing page "Try with an example company": the fictional demo case with fictional data in
  // every step, also on the live site, but only for a visitor with no setup and no named case,
  // so nothing they entered is replaced.
  window.loadExampleCase = function (direction) {
    const demo = TB.demoSetupDraft(direction);
    if (!demo || hasOwnSetup()) { window.openOnboarding(); return; }
    // The example uses the fictional partner directory: sample partnership data never lands on a real company.
    if (typeof window.useCompanyDirectory === 'function') window.useCompanyDirectory('demo');
    applyDemoSetup(demo);
    const c = activeCase();
    const partner = c && TB.pickDemoPartner(window.companies, c);
    if (!partner) return;
    TB.seedDemoCase(c, partner);
    touchCase(c);
    persist();
    if (typeof render === 'function') render();
    if (typeof window.renderJourneyGuide === 'function') window.renderJourneyGuide();
    // Discovery first: open a profile, assess readiness, then send the connection request there.
    go('partners');
  };

  const CONNECT_WAIT_MS = 3000;
  let connectTimer = null;

  function connectPartnerName(partner) {
    return String((partner && partner.name) || '').replace(/\s*\(FICTIONAL\)\s*$/i, '');
  }

  function closeConnectModal() {
    const back = byId('cxback');
    if (!back) return;
    back.classList.remove('show');
    back.setAttribute('aria-hidden', 'true');
  }

  function showConnectModal(mode, partnerName, partnerId) {
    const back = byId('cxback');
    const title = byId('cxTitle');
    const body = byId('cxBody');
    const actions = byId('cxActions');
    const bar = byId('cxWait');
    const noteWrap = byId('cxNoteWrap');
    const note = byId('cxNote');
    if (!back || !title || !body || !actions) return;
    const compose = mode === 'compose';
    const accepted = mode === 'accepted';
    const pending = mode === 'pending';
    title.textContent = t(compose ? 'cx_send_title' : accepted ? 'cx_accepted_title' : 'cx_wait_title', { partner: partnerName });
    body.textContent = t(compose ? 'cx_send_body' : accepted ? 'cx_accepted_body' : 'cx_wait_body', { partner: partnerName });
    if (noteWrap) noteWrap.hidden = !compose;
    if (compose && note) {
      note.value = t('cx_send_note', { partner: partnerName });
      const label = byId('cxNoteLabel');
      if (label) label.textContent = t('cx_send_note_label');
    }
    if (bar) {
      bar.hidden = !pending;
      const span = bar.querySelector('span');
      if (span && pending) {
        span.style.animation = 'none';
        void span.offsetWidth;
        span.style.animation = '';
      }
    }
    actions.replaceChildren();
    if (compose) {
      const send = document.createElement('button');
      send.type = 'button';
      send.className = 'btn';
      send.id = 'cxSend';
      send.textContent = t('cx_send_btn');
      send.onclick = () => sendPartnerConnect(partnerId, note ? note.value : '');
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'btn outline';
      skip.id = 'cxSkip';
      skip.textContent = t('cx_send_skip');
      skip.onclick = closeConnectModal;
      actions.append(send, skip);
    } else if (accepted) {
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn';
      open.id = 'cxOpen';
      open.textContent = t('cx_open_ws');
      open.onclick = () => {
        closeConnectModal();
        if (typeof window.workWithPartner === 'function') window.workWithPartner(partnerId);
      };
      const stay = document.createElement('button');
      stay.type = 'button';
      stay.className = 'btn outline';
      stay.id = 'cxClose';
      stay.textContent = t('cx_close');
      stay.onclick = closeConnectModal;
      actions.append(open, stay);
    }
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
    if (compose) byId('cxSend').focus();
    else if (accepted) byId('cxOpen').focus();
    else { title.tabIndex = -1; title.focus(); }
  }

  /** User clicks Send: store the request, then wait for the fictional partner. */
  function sendPartnerConnect(partnerId, note) {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    const partner = (window.companies || []).find(x => Number(x.id) === Number(partnerId));
    if (!c || !partner || !TB.beginPartnerConnect) return;
    TB.beginPartnerConnect(c, partnerId, null, note);
    touchCase(c);
    persist();
    armConnectWait(c, partner);
  }

  /** Compose screen: the user has not sent the request yet. */
  function promptPartnerConnect(c, partner) {
    if (!c || !partner) return;
    if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
    showConnectModal('compose', connectPartnerName(partner), Number(partner.id));
  }

  /** Pending connection: show the wait, then accept after 3 seconds. */
  function armConnectWait(c, partner) {
    if (!c || !partner || !TB.partnerConnectOf) return;
    const id = Number(partner.id);
    const rec = TB.partnerConnectOf(c, id);
    if (!rec || rec.status !== 'pending') return;
    if (connectTimer) clearTimeout(connectTimer);
    const name = connectPartnerName(partner);
    showConnectModal('pending', name, id);
    connectTimer = setTimeout(() => {
      connectTimer = null;
      const cur = typeof activeCase === 'function' ? activeCase() : null;
      if (!cur || !TB.partnerConnectOf(cur, id) || TB.partnerConnectOf(cur, id).status !== 'pending') return;
      TB.acceptPartnerConnect(cur, id);
      touchCase(cur);
      persist();
      if (typeof render === 'function') render();
      showConnectModal('accepted', name, id);
    }, CONNECT_WAIT_MS);
  }

  function resumePartnerConnect() {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    if (!c || !c.selectedPartners || !c.selectedPartners.length) return;
    const id = Number(c.selectedPartners[0]);
    const partner = (window.companies || []).find(x => Number(x.id) === id);
    if (!partner || !TB.partnerConnectOf) return;
    const rec = TB.partnerConnectOf(c, id);
    if (rec && rec.status === 'pending') armConnectWait(c, partner);
  }

  /** Button for Discovery, the profile and Readiness: send, wait, or open the workspace. */
  function partnerConnectActionHtml(partnerId, opts = {}) {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    if (!c || partnerId == null || !TB.partnerConnectOf) return '';
    const id = Number(partnerId);
    const rec = TB.partnerConnectOf(c, id);
    const cls = opts.className || 'btn small outline';
    const icon = typeof tbIcon === 'function' ? tbIcon : () => '';
    if (rec && rec.status === 'accepted') {
      return `<button type="button" class="${cls}" onclick="workWithPartner(${id})">${opts.icon ? icon('partnership', 16) + ' ' : ''}${safe(t(opts.acceptedKey || 'ps_choose_btn'))}</button>`;
    }
    if (rec && rec.status === 'pending') {
      return `<button type="button" class="${cls}" onclick="resumePartnerConnectFor(${id})">${safe(t('cx_pending_btn'))}</button>`;
    }
    return `<button type="button" class="${cls}" onclick="promptPartnerConnect(${id})">${opts.icon ? icon('partnership', 16) + ' ' : ''}${safe(t('cx_send_btn'))}</button>`;
  }

  window.partnerConnectActionHtml = partnerConnectActionHtml;
  window.partnerConnectStatus = function (partnerId) {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    return (c && TB.partnerConnectOf) ? TB.partnerConnectOf(c, partnerId) : null;
  };
  window.sendPartnerConnect = sendPartnerConnect;
  window.promptPartnerConnect = function (partnerId) {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    const partner = (window.companies || []).find(x => Number(x.id) === Number(partnerId));
    if (c && partner) promptPartnerConnect(c, partner);
  };
  window.resumePartnerConnectFor = function (partnerId) {
    const c = typeof activeCase === 'function' ? activeCase() : null;
    const partner = (window.companies || []).find(x => Number(x.id) === Number(partnerId));
    if (c && partner) armConnectWait(c, partner);
  };

  window.openOnboarding = function (edit = false) {
    onboardingEditMode = Boolean(edit && window.state.onboardingComplete);
    document.querySelector('.onboard-skip').textContent = onboardingEditMode ? t('ob_cancel') : t('ob_skip');
    if (byId('modalback').classList.contains('show')) closeModal();
    onboardingDraft = emptyOnboardingDraft(window.state.profile || {});
    onboardingStep = 0;
    byId('onboarding').classList.add('show');
    byId('onboarding').setAttribute('aria-hidden', 'false');
    document.body.classList.add('onboarding-open');
    if (typeof closeMobileNav === 'function') closeMobileNav();
    else byId('sidebar')?.classList.remove('open');
    renderOnboarding();
    byId('onboardNext').focus();
  };

  window.onboardPrevious = function () {
    if (onboardingStep > 0) { onboardingStep--; renderOnboarding(); }
  };

  window.onboardNext = function () {
    if (onboardingStep === 1 && !String(onboardingDraft.companyName || '').trim()) { toast(t('ob_company_required')); byId('onboardCompany')?.focus(); return; }
    if (onboardingStep === 1 && !(onboardingDraft.businessTypes || []).length) { toast(t('toast_biz_type')); return; }
    if (onboardingStep === 1 && !draftProducts().length) { toast(t('toast_products')); return; }
    if (onboardingStep === 2 && !onboardingDraft.goal) { toast(t('toast_goal')); return; }
    if (onboardingStep === 2 && !draftCaseProducts().length) { toast(t('toast_case_products')); return; }
    if (onboardingStep < 2) { onboardingStep++; renderOnboarding(); return; }
    completeOnboarding(false);
  };

  window.completeOnboarding = function (skipped) {
    const d = { ...onboardingDraft };
    const previousHome = activeCase()?.originCountry || '';
    const nextHome = d.role === 'indonesian' ? 'Indonesia' : 'Germany';
    if (previousHome && previousHome !== nextHome && window.TBPresentation?.clearViewOverride) {
      window.TBPresentation.clearViewOverride();
    }
    if (d.customProduct) {
      d.products = (d.products || []).map(p => p.id === 'custom' || p.custom
        ? { ...p, customLabel: d.customProduct, label: d.customProduct || p.label, custom: true }
        : p);
    }
    const products = (d.products || []).map(TB.normalizeProductEntry).filter(Boolean);
    const caseProductIds = d.caseProductIds || products.map(p => p.id);
    const caseProducts = products.filter(p => caseProductIds.includes(p.id));
    const objective = skipped
      ? (d.role === 'indonesian' ? 'find_manufacturer' : 'find_distributor')
      : mapGoalToObjective(d.goal, d.role);
    const companyRole = (d.businessTypes || []).includes('distributor') ? 'importer'
      : (d.businessTypes || []).includes('wholesaler') ? 'wholesaler' : 'exporter';

    window.state.role = d.role;
    window.state.lang = d.preferredLanguage || window.state.lang || 'en';
    if (typeof setLang === 'function') setLang(window.state.lang);
    if (window.TBPresentation && typeof window.TBPresentation.syncPresentationFromHomeCountry === 'function') {
      window.TBPresentation.syncPresentationFromHomeCountry(d.role, { silent: true });
    }
    window.state.profile = {
      role: d.role,
      goal: d.goal || objective,
      sector: 'Automotive',
      targetCity: d.targetCity || 'all',
      companyName: (d.companyName || '').trim(),
      homeCity: (d.homeCity || '').trim(),
      products,
      caseProductIds,
      productDescription: TB.productsToDescription(caseProducts) || TB.productsToDescription(products),
      componentType: (caseProducts[0] && caseProducts[0].family) || d.componentType || '',
      contactName: (d.contactName || '').trim(),
      contactEmail: (d.contactEmail || '').trim(),
      preferredLanguage: d.preferredLanguage || 'en',
      businessTypes: (d.businessTypes || []).slice(),
      companyRole,
      stage: d.stage || 'first_time',
      marketExperience: d.marketExperience || d.stage || 'first_time',
      customProduct: d.customProduct || ''
    };
    window.state.onboardingComplete = true;
    window.state.onboardingSkipped = skipped;
    byId('role').value = window.state.role;

    const finalCaseProducts = caseProducts.length ? caseProducts : (products.length ? products.slice(0, 1) : []);
    const seed = {
      role: d.role,
      companyName: window.state.profile.companyName || '',
      companyRole,
      businessTypes: window.state.profile.businessTypes,
      contactName: window.state.profile.contactName,
      contactEmail: window.state.profile.contactEmail,
      preferredLanguage: window.state.profile.preferredLanguage,
      objective,
      sector: 'Automotive',
      industry: 'Automotive Replacement Parts',
      products,
      caseProducts: finalCaseProducts,
      componentType: window.state.profile.componentType || (finalCaseProducts[0] && finalCaseProducts[0].family) || '',
      productCategory: (finalCaseProducts[0] && finalCaseProducts[0].categoryId) || '',
      productDescription: window.state.profile.productDescription || TB.productsToDescription(finalCaseProducts) || '',
      marketExperience: window.state.profile.marketExperience,
      originCountry: d.role === 'indonesian' ? 'Indonesia' : 'Germany',
      targetCountry: d.role === 'indonesian' ? 'Germany' : 'Indonesia',
      targetCity: window.state.profile.targetCity || 'all',
      stage: window.state.profile.stage,
      caseStatus: 'market_research'
    };
    const c = TB.createCase(seed);
    if (!window.state.cases) window.state.cases = [];
    const blank = window.state.cases.find(x =>
      !x.productDescription && !x.companyName && !(x.products || []).length && !(x.caseProducts || []).length);
    if (onboardingEditMode && activeCase()) {
      const cur = activeCase();
      const directionChanged = cur.originCountry !== c.originCountry || cur.targetCountry !== c.targetCountry;
      if (directionChanged) TB.detachCasePartner(cur, window.state.meetings);
      Object.assign(cur, {
        companyName: c.companyName,
        companyRole: c.companyRole,
        businessTypes: c.businessTypes,
        contactName: c.contactName,
        contactEmail: c.contactEmail,
        preferredLanguage: c.preferredLanguage,
        objective: c.objective,
        path: c.path,
        sector: c.sector,
        industry: c.industry,
        componentType: c.componentType,
        productCategory: c.productCategory,
        products: c.products,
        caseProducts: c.caseProducts,
        productDescription: c.productDescription,
        marketExperience: c.marketExperience,
        originCountry: c.originCountry,
        targetCountry: c.targetCountry,
        targetCity: c.targetCity,
        stage: c.stage,
        caseStatus: 'market_research',
        tradePreparation: {
          ...cur.tradePreparation,
          checklist: c.path !== cur.path ? c.tradePreparation.checklist : cur.tradePreparation.checklist
        }
      });
      touchCase(cur);
    } else if (blank) {
      Object.assign(blank, c, { id: blank.id, tradePreparation: c.tradePreparation });
      window.state.activeCaseId = blank.id;
      touchCase(blank);
    } else {
      window.state.cases.push(c);
      window.state.activeCaseId = c.id;
      touchCase(c);
    }
    persist();
    closeOnboarding();
    syncOnboardingPreferences();
    syncCasePersona();
    ['partnerCity', 'partnerType', 'partnerCategory', 'partnerProduct'].forEach(id => {
      const el = byId(id); if (el) delete el.dataset.userSet;
    });
    syncPartnerFiltersFromCase({ force: true });
    go('market');
    toast(skipped ? t('toast_skip') : t('toast_case_ready'));
  };

  /**
   * Country-specific first panel on a company profile (Task 1: designs per country).
   * Indonesian view (guided): who to approach — role and seniority, derived from company type, never a named person.
   * German view (compact): sources and legal basis first — what is checked and what is not.
   * Justification lives in the Cultural Intelligence module (Hofstede power distance / uncertainty avoidance).
   */
  window.companyCulturePanelHtml = function (company) {
    const why = `<button type="button" class="linklike" onclick="go('culture')">${t('cp_view_why')}</button>`;
    if (presentationGuided()) {
      const inIndonesia = company.country === 'Indonesia';
      const isDistributor = /Distribution|Buyer|agent/i.test(company.type || '');
      const rows = inIndonesia
        ? [
          [t('cp_who_decision'), t('cp_role_id_director'), t('cp_role_top')],
          [t('cp_who_working'), isDistributor ? t('cp_role_id_purchasing') : t('cp_role_id_export'), t('cp_role_mid')]
        ]
        : [
          [t('cp_who_decision'), isDistributor ? t('cp_role_de_purchasing') : t('cp_role_de_head'), t('cp_role_dept')],
          [t('cp_who_working'), t('cp_role_de_kam'), t('cp_role_mid')]
        ];
      return `<section class="cp-culture cp-culture-id" aria-labelledby="cpWhoTitle">
        <div class="cp-culture-head"><span class="cp-view-chip">${t('cp_view_id')}</span>${why}</div>
        <h2 id="cpWhoTitle">${t('cp_who_title')}</h2>
        <p class="mi-meta">${t('cp_who_lead')}</p>
        <table class="cp-who"><thead><tr><th scope="col"></th><th scope="col">${t('cp_role_role')}</th><th scope="col">${t('cp_role_seniority')}</th></tr></thead>
          <tbody>${rows.map(([k, role, level]) => `<tr><th scope="row">${safe(k)}</th><td>${safe(role)}</td><td><span class="cp-level">${safe(level)}</span></td></tr>`).join('')}</tbody></table>
        <p class="cp-why">${inIndonesia ? t('cp_who_why') : t('cp_who_why_de')}</p>
      </section>`;
    }
    const ev = company.evidence || {};
    const checks = [
      ['cp_src_company', ev.companyIdentified],
      ['cp_src_product', ev.productActivitySupported],
      ['cp_src_registration', ev.businessRegistrationChecked],
      ['cp_src_certs', ev.certificatesChecked],
      ['cp_src_auth', ev.importExportAuthChecked]
    ];
    const sources = (company.sources || []).filter(src => src && src.url);
    return `<section class="cp-culture cp-culture-de" aria-labelledby="cpSrcTitle">
      <div class="cp-culture-head"><span class="cp-view-chip">${t('cp_view_de')}</span>${why}</div>
      <h2 id="cpSrcTitle">${t('cp_src_title')}</h2>
      <p class="cp-src-lead">${t('cp_src_lead2')}</p>
      <ul class="cp-checks">${checks.map(([key, ok]) => `<li class="${ok ? 'ok' : 'no'}"><span>${t(key)}</span><strong>${ok ? t('cp_src_found') : t('cp_src_open')}</strong></li>`).join('')}</ul>
      ${sources.length ? `<p class="cp-sources"><b>${t('cp_sources_list')}:</b> ${sources.map(src => `<a href="${safe(src.url)}" target="_blank" rel="noopener">${safe(src.name || src.url)}</a>`).join(' · ')}</p>` : ''}
      <p class="cp-why">${t('cp_src_legal')}</p>
    </section>`;
  };


  /**
   * Profile → Partnership Readiness bridge. Mirrors readiness-v2.js exactly:
   * the quick check (screening items) grouped by answer source, then full due diligence.
   * Reads saved answers only; never writes readiness state.
   */
  window.companyReadinessPreviewHtml = function (company) {
    const c = ensureCase();
    const icon = (n, s) => (typeof tbIcon === 'function' ? tbIcon(n, s) : '');
    const catalog = TB.partnerReadinessCatalog(company.country, TB.readinessOptsFor(company, c))
      .filter(m => m.category !== 'post_appointment');
    const saved = (c.partnerReadiness || {})[company.id] || (c.partnerReadiness || {})[Number(company.id)];
    const savedItems = new Map(((saved && saved.items) || []).map(i => [i.id, i]));
    const answered = m => !!TB.assessmentResponseFromItem(savedItems.get(m.id));
    const quick = catalog.filter(m => TB.assessmentStageForItem(m.id) === 'screening');
    const order = (TB.ANSWER_SOURCE_ORDER || ['research', 'check', 'partner']).filter(x => x !== 'later');
    const groups = order.map(src => ({ src, items: quick.filter(m => TB.answerSourceForItem(m.id, { category: m.category }) === src) }))
      .filter(g => g.items.length);
    const quickDone = quick.filter(answered).length;
    const fullDone = catalog.filter(answered).length;
    const steps = groups.map((g, i) => {
      const done = g.items.filter(answered).length;
      const complete = done === g.items.length;
      return `<li class="cp-rp-step${complete ? ' is-done' : ''}">
        <span class="cp-rp-num" aria-hidden="true">${complete ? icon('check', 16) : i + 1}</span>
        <span class="cp-rp-step-text"><strong>${safe(t('pr_group_' + g.src))}</strong><small>${safe(t('cp_rp_step_' + g.src))}</small></span>
        <span class="cp-rp-count">${done}/${g.items.length}</span>
      </li>`;
    }).join('') + `<li class="cp-rp-step"><span class="cp-rp-num" aria-hidden="true">${groups.length + 1}</span>
        <span class="cp-rp-step-text"><strong>${safe(t('rx_review_title'))}</strong><small>${safe(t('cp_rp_step_review'))}</small></span></li>`;
    const started = fullDone > 0;
    return `<section class="cp-rp card" aria-labelledby="cpRpTitle">
      <h2 id="cpRpTitle">${safe(t('cp_rp_title'))}</h2>
      <p class="cp-rp-lead">${safe(started
        ? t('cp_rp_lead_started', { done: quickDone, total: quick.length })
        : t('cp_rp_lead', { total: quick.length }))}</p>
      <div class="cp-rp-stagehead"><span>${safe(t('rx_quick'))} · ${quick.length}</span></div>
      <ol class="cp-rp-steps">${steps}</ol>
      <button type="button" class="btn cp-rp-cta" onclick="assessPartnerReadiness(${company.id})">${safe(t(started ? 'cp_rp_cta_continue' : 'cp_rp_cta'))} ${icon('arrow-right', 18)}</button>
      <p class="cp-rp-note">${safe(t('cp_rp_note_full', { full: t('rx_full'), n: catalog.length, done: fullDone }))}</p>
    </section>`;
  };

  // Patch company profile CEPA / select partner
  const _companyCepaGapsHtml = window.companyCepaGapsHtml;
  window.companyCepaGapsHtml = function (company) {
    const c = ensureCase();
    const fit = TB.partnerFit(company, c);
    const shortlisted = TB.isShortlisted(c, company.id);
    const cats = (fit.productCategories || []).map(cid => {
      const cat = (TB.PRODUCT_CATEGORIES || []).find(x => x.id === cid);
      return cat ? cat.label : cid;
    }).join(', ') || t('pd_products_unknown');
    const markets = (company.markets || []).length
      ? company.markets.slice(0, 6).map(safe).join(', ')
      : t('pd_not_verified');
    const bt = TB.companyBusinessTypes(company) || [];
    const isManufacturer = bt.includes('manufacturer') || company.type === 'Manufacturing partner';
    const isDistributor = bt.includes('distributor') || bt.includes('wholesaler')
      || /Distribution|Buyer|agent/i.test(company.type || '');
    const missingQs = [];
    if (fit.productMatch !== 'exact') missingQs.push(t('pd_q_product'));
    if (isManufacturer) {
      missingQs.push(t('pd_q_capacity'), t('pd_q_export'), t('pd_q_cert'));
    }
    if (isDistributor) {
      missingQs.push(t('pd_q_import'), t('pd_q_coverage'));
      if (!company.warehouse) missingQs.push(t('pd_q_warehouse'));
    }

    return `<div class="card pd-profile-fit">
      <div class="mi-split-cols">
        <div>
          <h4 class="mi-subhead">${t('pd_sec_company')}</h4>
          <p style="margin:0;line-height:1.5">
            ${safe(company.city)}, ${safe(countryLabel(company.country))}<br>
            <b>${t('pd_coverage')}:</b> ${safe(markets)}<br>
            ${company.website ? `<a href="${safe(company.website)}" target="_blank" rel="noopener">${t('pd_website')}</a>` : `<span class="muted">${t('pd_website_none')}</span>`}
          </p>
        </div>
        <div>
          <h4 class="mi-subhead">${t('pd_sec_products')}</h4>
          <p style="margin:0"><b>${t('pd_categories')}:</b> ${safe(cats)}</p>
          <p style="margin:6px 0 0"><b>${t('pd_products')}:</b> ${safe(productLabelsForCompany(company, fit))}</p>
        </div>
      </div>
      ${missingQs.length ? `<p class="notice pd-next-questions"><b>${t('pd_next_questions')}:</b> ${safe(missingQs.join(' · '))}</p>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn small outline" onclick="togglePartnerShortlist(${company.id});openCompany(${company.id})">${shortlisted ? t('pd_remove_shortlist') : t('pd_shortlist_btn')}</button>
        <button class="btn small outline" onclick="go('partners')">${t('pd_back_discovery')}</button>
      </div></div>`;
  };

  // Override render wrapper additions
  const prevRender = window.render;
  window.render = function () {
    prevRender();
    renderCaseBar();
    if (currentPage === 'market') renderMarket();
    if (currentPage === 'trade') { renderTradeCaseStrip(); renderChecks(); }
    if (currentPage === 'partners') { syncPartnerFiltersFromCase(); renderPartners(); }
    if (currentPage === 'readiness') {
      if (typeof renderPartnerReadiness === 'function') renderPartnerReadiness();
      if (TB.isInvestmentPath(ensureCase())) renderChecks();
    }
    if (currentPage === 'meetings' && typeof renderComms === 'function') renderComms();
    if (currentPage === 'itinerary') {
      if (typeof renderTripPlanning === 'function') renderTripPlanning();
      else if (typeof renderTripMap === 'function') renderTripMap();
    }
    if (currentPage === 'followup' && typeof renderFollowUp === 'function') renderFollowUp();
    if (typeof window.renderJourneyGuide === 'function') window.renderJourneyGuide();
  };

  // Init migration — mutate the same state object the page script closed over
  (function initUpgrade() {
    const s = window.state || {};
    migrateInto(s);
    window.state = s;
    persist = function () {
      localStorage.setItem(STORAGE, JSON.stringify(window.state));
      try { localStorage.setItem(LEGACY, JSON.stringify(window.state)); } catch (e) {}
    };
    window.persist = persist;
    if (s.onboardingComplete) ensureCase();
    persist();
  })();

  // Expose
  Object.assign(window, {
    ensureCase, activeCase, touchCase, setActiveCase, createNewCaseFromProfile, newPartnershipCase,
    criticalTradeOpen, cepaStats, casePartner, renderCaseBar, renderTradeCaseStrip,
    renderMarket, renderMarketCaseCta: renderMarketCaseStrip, selectEntryStrategy,
    saveFinding, addResearchQuestion, addPartnerCriterion, addMeetingQuestion,
    saveKeyFindings, addAllMeetingQuestions, saveMarketOverview, saveOpportunitiesAndRisks, saveMarketNotes, saveMarketStrategy,
    continueFromMarket, goToPartnerDiscovery, syncCaseToTradeForm, renderChecks, renderTradeWorkspace, tradeResult,
    strategyLabel, renderPartners, selectPartnerForCase, assessPartnerReadiness, togglePartnerShortlist, removePartnerShortlist, setPartnerDirectoryMode,
    syncPartnerFiltersFromCase, fillPartnerFilterOptions, localizePartnerFilterChrome, partnerCitiesForCountry, lockedPartnerCountry,
    openCepaForPartner, openCepaFromMarket,
    startOrOpenCase, openMeeting, goCepaFromGate, confirmMeetingAnyway, submitMeeting,
    confirmMeeting, setMeetingFormat, renderMeetings, addNote, makeTrip, markClassification, applyHsCandidate,
    setTaskStatus, setTaskNotes, setPrepItemStatus, setPrepItemNotes,
    saveTradeClassification, saveTradeProgress, toggleShippingPlanned, persist
  });

  // Re-bind partner filters — mark user overrides so case sync does not wipe them
  ['partnerSector', 'partnerCity', 'partnerType', 'partnerCategory', 'partnerProduct'].forEach(id => {
    const el = byId(id);
    if (!el) return;
    el.onchange = () => {
      el.dataset.userSet = '1';
      if (id === 'partnerCategory') fillPartnerFilterOptions(ensureCase());
      renderPartners();
    };
    el.oninput = el.onchange;
  });
  // Country is locked to the case target — ignore manual changes if the control is re-enabled.
  const partnerCountryEl = byId('partnerCountry');
  if (partnerCountryEl) {
    partnerCountryEl.onchange = () => {
      syncPartnerFiltersFromCase({ force: true });
      renderPartners();
    };
  }
  byId('marketSector').onchange = () => {
    const c = ensureCase();
    c.sector = 'Automotive';
    touchCase(c); persist(); renderMarket();
  };
  byId('marketDirection').onchange = () => {
    const c = ensureCase();
    const gi = byId('marketDirection').selectedIndex === 0;
    if (c.originCountry !== (gi ? 'Germany' : 'Indonesia')) TB.detachCasePartner(c, window.state.meetings);
    c.originCountry = gi ? 'Germany' : 'Indonesia';
    c.targetCountry = gi ? 'Indonesia' : 'Germany';
    if (window.state) window.state.role = gi ? 'german' : 'indonesian';
    if (window.TBPresentation && typeof window.TBPresentation.syncPresentationFromHomeCountry === 'function') {
      window.TBPresentation.syncPresentationFromHomeCountry(c.originCountry, { silent: true });
    }
    touchCase(c); persist(); syncCasePersona(); renderMarket();
  };

  // Refresh UI once overrides are live
  if (window.state.onboardingComplete) {
    syncOnboardingPreferences();
    render();
    resumePartnerConnect();
  } else if (byId('onboarding')?.classList.contains('show')) {
    renderOnboarding();
  }
})();
