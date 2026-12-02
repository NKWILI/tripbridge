/* TripBridge workspace upgrades — Partnership Case, Market MI, CEPA/Invest, Meeting Pack */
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
        if (!s.profile.targetCity || s.profile.targetCity === 'all') {
          s.profile.targetCity = active.targetCity || 'Jakarta';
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
    if (window.TBCompanies) {
      window.companies = window.TBCompanies.setDirectoryMode(s.partnerDirectoryMode);
    }
    return s;
  }

  function caseNextAction(c) {
    if (!c) return { page: 'dashboard', label: 'Open workspace' };
    TB.ensureCaseShape(c);
    const base = TB.nextAction(c);
    const caseMeetings = (window.state.meetings || []).filter(m => !m.caseId || m.caseId === c.id);
    const hasTripEligible = caseMeetings.some(m => TB.isTripEligibleMeeting(m));
    const hasCompleted = caseMeetings.some(m => m.status === 'Completed');
    if (hasCompleted && (!(c.followUpTasks || []).length || !c.followUpMilestone)) {
      return { page: 'followup', label: 'Record follow-up' };
    }
    if (hasTripEligible && !(c.tripPlan && c.tripPlan.generated)) {
      return { page: 'itinerary', label: 'Build trip agenda' };
    }
    if (c.selectedPartners.length) {
      const gaps = TB.readinessGaps(c, c.selectedPartners[0]);
      const unknown = gaps.some(g => g.status === 'unknown');
      if (unknown && base.page === 'meetings') return { page: 'readiness', label: 'Evaluate partner readiness' };
    }
    return base;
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
    if (c?.caseProducts?.length && typeof productsDescriptionL === 'function') {
      return productsDescriptionL(c.caseProducts);
    }
    const primary = TB.primaryCaseProduct?.(c);
    if (primary && typeof productLabelL === 'function') return productLabelL(primary, c.productDescription);
    return c?.productDescription || '';
  }

  function localizedCaseCategory(c) {
    const primary = TB.primaryCaseProduct?.(c);
    const catId = primary?.categoryId || TB.findProductMeta?.(primary?.id)?.categoryId;
    const fb = TB.categoryLabelForProduct?.(primary) || '';
    return typeof categoryLabelL === 'function' ? categoryLabelL(catId, fb) : fb;
  }

  function renderCaseStrip(nodeId) {
    const node = byId(nodeId);
    if (!node) return;
    const c = ensureCase();
    const partner = casePartner();
    const stats = cepaStats();
    const next = caseNextAction(c);
    const product = c.productDescription || c.sector || 'Product TBD';
    const city = c.targetCity && c.targetCity !== 'all' ? c.targetCity : c.targetCountry;
    const tradeLbl = TB.isInvestmentPath(c)
      ? (stats.pct ? `Investment prep: ${stats.pct}%` : 'Investment prep: Not started')
      : (c.tradePreparation.classificationStatus === 'unverified' ? 'Trade prep: Classification unverified' : `Trade prep: ${stats.pct}%`);
    node.innerHTML = `<div class="case-strip">
      <div style="flex:1;min-width:220px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
          <span class="case-chip">Partnership Case</span>
          <select class="case-select" onchange="setActiveCase(this.value)" aria-label="Active case">
            ${window.state.cases.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${safe(x.companyName || x.sector || x.id)} · ${safe(x.productDescription || x.sector || '')}</option>`).join('')}
          </select>
          <button class="btn small outline" style="background:transparent;color:#fff;border-color:#ffffff55" onclick="newPartnershipCase()">+ New case</button>
        </div>
        <strong>${safe(product)}</strong>
        <span class="muted"> · ${safe(c.originCountry)} → ${safe(c.targetCountry)} · ${safe(city)} · Partner: ${partner ? safe(partner.name) : 'Not selected'} · ${tradeLbl}</span>
      </div>
      <button class="btn secondary" onclick="go('${next.page}')">${safe(next.label)} →</button>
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

  function renderBilateralTradeChart(bt, corridorKey, title) {
    const dir = bt && bt.directions && bt.directions[corridorKey];
    if (!dir || !Array.isArray(dir.series) || !dir.series.length) return '';
    const max = Math.max(...dir.series.map(p => p.valueUsd || 0), 1);
    const bars = dir.series.map(p => {
      const pct = Math.max(6, Math.round(((p.valueUsd || 0) / max) * 100));
      return `<div class="mi-trade-bar" title="${p.year}: ${safe(formatTradeUsd(p.valueUsd))}">
        <div class="mi-trade-bar-fill" style="height:${pct}%"></div>
        <span class="mi-trade-bar-year">${p.year}</span>
        <span class="mi-trade-bar-val">${safe(formatTradeUsd(p.valueUsd))}</span>
      </div>`;
    }).join('');
    return `<div class="mi-trade-chart-block"><h4 class="mi-subhead">${safe(title)}</h4>
      <div class="mi-trade-chart" role="img" aria-label="${t('mi_trade_chart')}">${bars}</div></div>`;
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
    if (window.TBCompanies) window.companies = window.TBCompanies.setDirectoryMode(s.partnerDirectoryMode);
    persist();
    renderPartners();
  }

  function verifiedSourcesHtml(intel) {
    const sources = (intel.sources || []).filter(s => s && s.status === 'verified' && s.url);
    if (!sources.length) return '';
    return `<div class="mi-sources" aria-label="${t('mi_official_sources')}">${sources.slice(0, 4).map(s =>
      `<a href="${safe(s.url)}" target="_blank" rel="noopener">${safe(s.name)}</a>`).join('')}</div>`;
  }

  function distributionContent(c, intel, product) {
    const sourcing = ['find_manufacturer', 'find_supplier', 'find_tech_partner'].includes(c.objective);
    if (sourcing) {
      return {
        sectionTitle: c.objective === 'find_supplier' ? t('mi_sec_sourcing_bulk') : t('mi_sec_sourcing'),
        lead: t('mi_dist_sourcing_lead', { product, country: c.targetCountry, home: c.originCountry }),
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
      type: typeof channelTypeL === 'function' ? channelTypeL(ch.type) : ch.type,
      relevance: ch.relevanceKey
        ? lt(ch.relevanceKey, ch.relevance, ch.relevanceVars || {})
        : ch.relevance
    }));
    return {
      sectionTitle: t('mi_sec_distribution'),
      lead: t('mi_dist_mfr_lead', { product, country: countryLabel(c.targetCountry) }),
      channels,
      opportunities: (intel.opportunities || []).filter(o => o.status !== 'unavailable').slice(0, 3),
      challenges: (intel.risks || []).filter(r => r.status !== 'unavailable').slice(0, 3)
    };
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

    const intel = TB.getMarketIntelligence(c);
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
    const size = compactMetric(intel.marketSize, { kind: 'marketSize', hasResearchPack });
    const growth = compactMetric(intel.growthRate, { kind: 'growth', hasResearchPack });
    const demandRaw = intel.marketDemand;
    const demand = demandRaw?.text
      ? compactMetric({ value: demandRaw.text, status: demandRaw.status || 'verified' })
      : (hasResearchPack
        ? { text: t('mi_metric_see_research'), intentional: true }
        : { text: t('mi_research_pending'), pending: true });
    // Goods corridor from canonical case context (never invent DE/ID defaults here).
    const goodsFrom = tradeCtx.exportOrigin || '';
    const goodsTo = tradeCtx.importDestination || '';
    const tradeMetric = goodsTo === 'Indonesia' ? intel.importsFromGermany : intel.importsFromIndonesia;
    let trade = compactMetric(tradeMetric, { hasResearchPack });
    const tradeDir = `${goodsFrom} → ${goodsTo}`;
    // Prefer bilateral series when the compact corridor metric is empty but research exists
    if (!(trade.verified || trade.illustrative || trade.researchReported) && intel.bilateralTrade) {
      const corridorKeyFallback = goodsFrom === 'Germany' && goodsTo === 'Indonesia'
        ? 'germanyToIndonesia'
        : goodsFrom === 'Indonesia' && goodsTo === 'Germany'
          ? 'indonesiaToGermany'
          : null;
      const series = corridorKeyFallback && intel.bilateralTrade.directions
        && intel.bilateralTrade.directions[corridorKeyFallback]
        && intel.bilateralTrade.directions[corridorKeyFallback].series;
      if (Array.isArray(series) && series.length) {
        const latest = series.reduce((a, b) => (b.year > a.year ? b : a), series[0]);
        trade = {
          text: `${formatTradeUsd(latest.valueUsd)} (${latest.year})`,
          researchReported: true,
          note: intel.bilateralTrade.scopeNote || ''
        };
      }
    }
    const showTrade = trade.verified || trade.illustrative || trade.researchReported;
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
    const tradeSeriesNote = bt && bt.directions && bt.directions[corridorKey] && bt.directions[corridorKey].series
      ? `<ul class="mi-list compact" style="margin-top:10px">${bt.directions[corridorKey].series.map(p =>
          `<li><span class="mi-dot"></span><div><strong>${p.year}</strong> · ${safe(formatTradeUsd(p.valueUsd))}</div></li>`).join('')}</ul>`
      : '';
    const statLimits = (!needsProduct && bt)
      ? `<p class="mi-meta mi-stat-limitations">${t('mi_stat_limitations')}${bt.scopeNote ? ` ${safe(bt.scopeNote)}` : ''}${bt.source && bt.source.url ? ` <a href="${safe(bt.source.url)}" target="_blank" rel="noopener">${safe(bt.source.name || bt.source.document || 'Source')}</a>` : ''}</p>`
      : '';
    const marketContextHtml = (!needsProduct && Array.isArray(intel.marketContext) && intel.marketContext.length)
      ? `<div style="margin-top:14px"><h4 class="mi-subhead">${t('mi_market_context')}</h4><ul class="mi-list compact">${intel.marketContext.map(n =>
          `<li><span class="mi-dot"></span><div>${safe(intelTextL(n))}</div></li>`).join('')}</ul></div>`
      : '';

    const namedCompetitors = (intel.competitors || []).filter(comp =>
      comp.name && (comp.status === 'verified' || comp.status === 'research_reported'));
    const dist = distributionContent(c, intel, product || t('mi_selected_product'));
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
      byId('marketPageLead').innerHTML = `<strong>${safe(c.companyName || t('mi_your_company'))} → ${arrowTarget}</strong><br>${meta}${cityLine}`;
    }

    const guided = presentationGuided();
    const miGuidedIntro = (!needsProduct && !needsCorridor && guided)
      ? presentationBanner(t('mi_guided_intro', { product: safe(product), country: safe(focusCountry) }))
      : '';
    const miNext = (!needsProduct && !needsCorridor) ? guidedRecommendationCard() : '';

    wrap.innerHTML = `
      ${needsProduct ? `<div class="notice mi-status-banner">${t('mi_complete_product')} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}
      ${!needsProduct && needsCorridor ? `<div class="notice mi-status-banner">${safe(tradeCtx.message || t('mi_corridor_incomplete'))} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}
      ${!needsProduct && !needsCorridor && researchMissing ? `<div class="notice mi-status-banner">${t('mi_status_banner', { product, country: focusCountry })}</div>` : ''}
      ${outsideScopeBanner}
      ${miGuidedIntro}
      ${guided ? miNext : ''}

      <section class="card mi-section">
        <h3 class="mi-section-title">1. ${t('mi_sec_overview')}</h3>
        <p class="mi-section-lead">${needsProduct ? t('mi_product_missing_meta') : `${safe(product)} · ${sourcing ? t('mi_overview_sourcing_lead', { country: focusCountry, home: c.originCountry }) : safe(city ? `${city}, ${focusCountry}` : focusCountry)}`}</p>
        <div class="mi-metric-grid mi-metric-grid-4">
          <div class="mi-metric-card"><span>${t('mi_market_size')}</span><strong>${safe(needsProduct ? t('mi_research_pending') : size.text)}</strong>${size.intentional ? `<small class="mi-meta">${t('mi_size_not_inferred_note')}</small>` : ''}</div>
          <div class="mi-metric-card"><span>${sourcing ? t('mi_supply_signal') : t('mi_market_demand')}</span><strong>${safe(needsProduct ? t('mi_research_pending') : demand.text)}</strong>${demand.researchReported ? `<small class="mi-meta">${t('mi_research_reported')}</small>` : ''}</div>
          <div class="mi-metric-card"><span>${t('mi_market_growth')}</span><strong>${safe(needsProduct ? t('mi_research_pending') : growth.text)}</strong>${growth.researchReported ? `<small class="mi-meta">${t('mi_research_reported')}</small>` : (growth.intentional ? `<small class="mi-meta">${t('mi_growth_see_series_note')}</small>` : '')}</div>
          <div class="mi-metric-card"><span>${t('mi_trade_trends')}</span><strong>${needsProduct ? t('mi_research_pending') : (showTrade ? safe(`${tradeDir}: ${trade.text}`) : (hasResearchPack ? t('mi_metric_see_research') : t('mi_research_pending')))}</strong>${trade.researchReported ? `<small class="mi-meta">${t('mi_research_reported')}</small>` : ''}</div>
        </div>
        ${!needsProduct && tradeChartHtml ? `${tradeChartHtml}${tradeSeriesNote}${statLimits}` : ''}
        ${marketContextHtml}
        ${!needsProduct && !researchMissing ? verifiedSourcesHtml(intel) : ''}
        ${!guided ? miNext : ''}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">2. ${sourcing ? t('mi_sec_competitors_supply') : t('mi_sec_competitors')}</h3>
        ${needsProduct ? `<p class="mi-empty-inline">${t('mi_product_missing_meta')}</p>` : (namedCompetitors.length ? `
          <p class="mi-meta">${namedCompetitors.some(c => c.status === 'research_reported') ? t('mi_competitor_research_note') : ''}</p>
          <div class="table-scroll" role="region" aria-label="${t('mi_sec_competitors')}" tabindex="0"><table class="mi-table">
            <thead><tr><th>${t('mi_brand')}</th><th>${t('mi_products')}</th><th>${t('mi_positioning')}</th><th>${t('mi_pricing')}</th></tr></thead>
            <tbody>
              ${namedCompetitors.map(comp => `
                <tr>
                  <td><strong>${safe(comp.name)}</strong>${comp.status === 'research_reported' ? `<br><small class="mi-meta">${t('mi_research_reported')}</small>` : ''}</td>
                  <td>${safe(comp.products || '—')}</td>
                  <td>${safe(comp.positioning || comp.note || '—')}</td>
                  <td>${comp.pricing == null ? t('mi_research_pending') : safe(String(comp.pricing))}</td>
                </tr>`).join('')}
            </tbody>
          </table></div>` : `<p class="mi-empty-inline">${t('mi_competitors_empty')}</p>`)}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">3. ${safe(dist.sectionTitle)}</h3>
        <p class="mi-section-lead">${needsProduct ? t('mi_product_missing_meta') : safe(dist.lead)}</p>
        ${needsProduct ? '' : `<div class="mi-split-cols">
          <div>
            <h4 class="mi-subhead">${sourcing ? t('mi_supplier_channels') : t('mi_channels')}</h4>
            <ul class="mi-list compact">${dist.channels.map(ch => `<li><span class="mi-dot"></span><div><strong>${safe(ch.type)}</strong><div class="mi-meta">${safe(ch.relevance)}</div></div></li>`).join('')}</ul>
          </div>
          <div>
            <h4 class="mi-subhead">${t('mi_opportunities')}</h4>
            <ul class="mi-list compact">${dist.opportunities.length
              ? dist.opportunities.map(o => `<li><span class="mi-dot"></span><div>${safe(intelTextL(o))}</div></li>`).join('')
              : `<li><span class="mi-dot muted"></span><div>${t('mi_research_pending')}</div></li>`}</ul>
            <h4 class="mi-subhead" style="margin-top:14px">${t('mi_challenges')}</h4>
            <ul class="mi-list compact">${dist.challenges.length
              ? dist.challenges.map(r => `<li><span class="mi-dot warn"></span><div>${safe(intelTextL(r))}</div></li>`).join('')
              : `<li><span class="mi-dot muted"></span><div>${t('mi_research_pending')}</div></li>`}</ul>
          </div>
        </div>`}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">4. ${strategyTitle}</h3>
        <p class="mi-section-lead">${t('mi_entry_lead_simple')}</p>
        <div class="mi-cards mi-cards-3">
          ${strategies.map(s => `
            <button type="button" class="strategy-opt ${c.entryStrategy === s.id ? 'selected' : ''}" onclick="selectEntryStrategy('${s.id}')" aria-pressed="${c.entryStrategy === s.id}">
              <h4>${safe(s.title)}</h4>
              <p>${safe(s.how)}</p>
            </button>`).join('')}
        </div>
        <p class="mi-meta" style="margin-top:12px">${t('mi_selected_strategy')}: <strong>${c.entryStrategy ? safe(strategyLabel(c.entryStrategy)) : t('mi_select_strategy')}</strong></p>
      </section>

      <div class="brief-box mi-footer-actions">
        <div>
          <h3>${t('mi_ready_next')}</h3>
          <p class="muted" style="margin:4px 0 0;font-size:13px">${needsProduct ? t('mi_product_missing_meta') : `${safe(product)} · ${safe(focusCountry)}${city ? ` · ${safe(city)}` : ''}`}</p>
        </div>
        <div class="mi-brief-actions">
          <button class="btn" onclick="saveMarketStrategy()">${t('mi_save_strategy')}</button>
          <button class="btn outline" onclick="continueFromMarket()">${t('mi_continue_trade')} →</button>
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
    if (country === 'Germany') return ['Berlin', 'Hamburg', 'Munich', 'Stuttgart'];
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
      const cur = prodSel.value || 'all';
      const catId = catSel?.value || 'all';
      const products = (TB.PRODUCT_CATEGORIES || [])
        .filter(cat => catId === 'all' || cat.id === catId)
        .flatMap(cat => cat.products.map(p => ({ ...p, categoryId: cat.id })));
      prodSel.innerHTML = `<option value="all">${t('pd_all_products')}</option>` +
        products.filter(p => p.id !== 'custom').map(p => `<option value="${p.id}">${safe(typeof productLabelL === 'function' ? productLabelL(p.id, p.label) : p.label)}</option>`).join('');
      prodSel.value = Array.from(prodSel.options).some(o => o.value === cur) ? cur : 'all';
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
      byId('partnerProduct').value = (primary && primary.id) || 'all';
    }
    if (byId('partnerFilterHint')) {
      const ctx = TB.resolveCaseTradeContext(c);
      const city = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
      const typeLabel = byId('partnerType')?.selectedOptions?.[0]?.textContent || '';
      const countryRaw = ctx.targetPartnerCountry || lockedPartnerCountry(c) || '—';
      const country = typeof countryLabel === 'function' ? countryLabel(countryRaw) : countryRaw;
      byId('partnerFilterHint').textContent = !ctx.targetPartnerCountry
        ? t('pd_corridor_incomplete')
        : (city
          ? t('pd_filter_hint_city', { city, country, role: typeLabel })
          : t('pd_filter_hint', { country, role: typeLabel }));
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

  function prepStatusOptions(current) {
    return ['not_started', 'in_progress', 'ready', 'needs_expert', 'not_applicable']
      .map(s => `<option value="${s}" ${current === s ? 'selected' : ''}>${t('tp_status_' + s)}</option>`)
      .join('');
  }

  function tariffDisplay(m) {
    if (!m || m.value == null) {
      const st = (m && m.status) || 'pending_research';
      if (st === 'unavailable') return t('tp_tariff_pending');
      return t('tp_tariff_pending');
    }
    return String(m.value);
  }

  function renderPrepItemRows(items, kind) {
    if (!items.length) return `<p class="mi-empty-inline">${t('tp_none_for_case')}</p>`;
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
            ${item.remainingQuestion ? `<p><strong>${t('tp_still_check')}</strong> ${safe(reqFieldL(item, 'remainingQuestion'))}</p>` : ''}
            ${item.lastVerificationDate ? `<p class="mi-meta">${t('tp_last_verified')}: ${safe(item.lastVerificationDate)}</p>` : ''}
            <p class="mi-meta">${t('tp_next_action')}: ${safe(reqFieldL(item, 'remainingQuestion') || item.note || t('tp_app_needs_verification'))}</p>
          </div>
        </details>${askLine}` : (item.note ? `<div class="mi-meta">${safe(item.note)}</div>` : '');
        return `<tr>
          <td><strong>${abbr}${safe(reqFieldL(item, 'name'))}</strong>${detail}${gate}</td>
          <td>${safe(reqFieldL(item, 'responsible'))}</td>
          <td><span class="tp-pill ${safe(item.applicability)}">${safe(applicabilityLabel(item.applicability))}</span></td>
          <td>${src}</td>
          <td><select class="tp-select" onchange="setPrepItemStatus('${item.id}', this.value)">${prepStatusOptions(item.prepStatus)}</select></td>
          <td><input class="tp-note" value="${safe(item.notes || '')}" placeholder="${t('tp_notes_ph')}" onchange="setPrepItemNotes('${item.id}', this.value)"></td>
        </tr>`;
      }).join('')}
    </tbody></table></div>`;
  }

  function renderCepaStatusBoard() { /* rendered inside renderTradeWorkspace */ }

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
    touchCase(c); persist(); renderChecks();
  }

  function setPrepItemNotes(itemId, notes) {
    const c = ensureCase();
    TB.setPrepItemStatus(c, itemId, null, notes);
    touchCase(c); persist();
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
    const product = prep.productLabel || t('tp_product_missing');
    const category = prep.productCategory || '—';
    const city = prep.targetCity && prep.targetCity !== 'all' ? prep.targetCity : null;
    const corridorReady = !prep.needsCorridor && prep.exportOrigin && prep.importDestination;
    const arrow = !corridorReady
      ? `${safe(c.companyName || t('mi_your_company'))} → —`
      : (prep.sourcing
        ? `${safe(c.companyName || t('mi_your_company'))} → ${t('tp_arrow_sourcing', { country: prep.exportOrigin })}`
        : `${safe(c.companyName || t('mi_your_company'))} → ${safe(prep.importDestination)}`);

    if (byId('tradePageTitle')) byId('tradePageTitle').textContent = t('trade_h1');
    if (byId('tradePageLead')) {
      const meta = prep.needsProductSelection
        ? t('tp_product_missing')
        : (prep.needsCorridor
          ? t('tp_corridor_incomplete')
          : `${safe(product)} · ${safe(category)} · ${safe(objectiveLabel(c.objective))}`);
      const cityLine = city ? `<br>${t('mi_target_city')}: <strong>${safe(city)}</strong>` : '';
      const goodsLine = corridorReady
        ? `<br>${t('tp_goods_flow', { origin: prep.exportOrigin, dest: prep.importDestination })}`
        : '';
      byId('tradePageLead').innerHTML = `<strong>${arrow}</strong><br>${meta}${cityLine}${goodsLine}`;
    }

    const cls = prep.classification;
    const cepa = prep.cepa;
    const cepaFull = (window.TBTradeData && typeof window.TBTradeData.resolveCepa === 'function')
      ? window.TBTradeData.resolveCepa()
      : cepa;
    const stageLabels = { A: t('tp_stage_a'), B: t('tp_stage_b'), C: t('tp_stage_c') };

    const tpGuided = presentationGuided();
    const tpIntro = (!prep.needsProductSelection && corridorReady && tpGuided)
      ? presentationBanner(t('tp_guided_intro', { product: safe(product) }))
      : '';
    const tpNext = (!prep.needsProductSelection && corridorReady) ? guidedRecommendationCard() : '';

    wrap.innerHTML = `
      ${prep.needsProductSelection ? `<div class="notice mi-status-banner">${t('tp_complete_product')} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}
      ${prep.needsCorridor ? `<div class="notice mi-status-banner">${safe(prep.corridorMessage || t('tp_corridor_incomplete'))} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>` : ''}
      ${tpIntro}
      ${tpNext}

      <section class="card mi-section">
        <h3 class="mi-section-title">1. ${t('tp_sec_classification')}</h3>
        <p class="mi-section-lead">${tpGuided ? t('tp_cls_lead_guided') : t('tp_cls_lead')}</p>
        <div class="mi-metric-grid mi-metric-grid-4">
          <div class="mi-metric-card"><span>${t('tp_product')}</span><strong>${safe(localizedCaseProduct(c) || cls.productName || t('tp_product_missing'))}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_category')}</span><strong>${safe(localizedCaseCategory(c) || cls.productCategory || '—')}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_origin')}</span><strong>${safe(cls.originCountry)}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_import_dest')}</span><strong>${safe(cls.importDestination)}</strong></div>
        </div>
        <div class="mi-metric-grid" style="margin-top:12px">
          <div class="mi-metric-card"><span>${t('tp_hs')}</span><strong>${safe(cls.hsCode || t('tp_hs_unassigned'))}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_cls_status')}</span><strong>${safe(t('tp_cls_' + cls.status) || cls.status.replace(/_/g, ' '))}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_cls_message')}</span><strong>${safe(cls.message)}</strong></div>
        </div>
        ${(cls.hsCandidates || []).length ? `
          <h4 class="mi-subhead" style="margin-top:14px">${t('tp_hs_candidates')}</h4>
          <p class="mi-meta">${safe(cls.sixDigitNote || t('tp_hs_six_digit_note'))}</p>
          <div class="tp-hs-grid">
            ${cls.hsCandidates.map(h => `
              <div class="tp-hs-card">
                <div class="tp-hs-code">${safe(h.code)} <span class="tp-pill needs_verification">${t('tp_cls_research_candidate')}</span></div>
                <strong>${safe(hsFieldL(h.code, 'label', h.label))}</strong>
                <p class="mi-meta">${safe(hsFieldL(h.code, 'scope', h.scope))}</p>
                <button type="button" class="btn small outline" onclick="applyHsCandidate('${safe(h.code)}')">${t('tp_use_candidate')}</button>
              </div>`).join('')}
          </div>` : ''}
        <div class="tp-form-row">
          <div class="formgroup"><label for="tpHsCode">${t('tp_proposed_hs')}</label><input id="tpHsCode" value="${safe(cls.hsCode || '')}" placeholder="${t('tp_hs_ph')}"></div>
          <div class="formgroup"><label for="tpProductUse">${t('tp_product_use')}</label><input id="tpProductUse" value="${safe(cls.productUse || '')}" placeholder="${t('tp_use_ph')}"></div>
          <div class="formgroup"><label>${t('tp_cls_status')}</label>
            <select id="tpClsStatus" class="field" onchange="markClassification(this.value)">
              ${['unresolved','research_candidate','user_proposed','verified_with_evidence'].map(s =>
                `<option value="${s}" ${cls.status === s ? 'selected' : ''}>${t('tp_cls_' + s)}</option>`).join('')}
            </select>
          </div>
          <button class="btn" onclick="saveTradeClassification()">${t('tp_save_cls')}</button>
        </div>
        <p class="mi-meta" style="margin-top:8px">${t('tp_cls_verify_rule')}</p>
        <div class="tp-links">${(cls.links || []).map(l => `<a href="${safe(l.url)}" target="_blank" rel="noopener">${safe(l.name)} ↗</a>`).join('')}</div>
        ${cls.familyHints ? `<p class="mi-meta" style="margin-top:12px">${safe(cls.familyHints.productNotes)}</p>` : ''}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">2. ${t('tp_sec_requirements')}</h3>
        <p class="mi-section-lead">${tpGuided ? t('tp_req_lead_guided', { product: product, country: prep.importDestination }) : t('tp_req_lead', { product: product, country: prep.importDestination })}</p>
        ${tpGuided ? `<p class="mi-meta">${t('tp_ask_partner_hint')}</p>` : ''}
        ${renderPrepItemRows(prep.requirements, 'req')}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">3. ${t('tp_sec_documents')}</h3>
        <p class="mi-section-lead">${t('tp_docs_lead')}</p>
        <label class="check" style="margin-bottom:12px"><input type="checkbox" ${prep.shippingPlanned ? 'checked' : ''} onchange="toggleShippingPlanned(this.checked)"> ${t('tp_shipping_planned')}</label>
        ${['A', 'B', 'C'].map(stage => `
          <div class="tp-stage">${stageLabels[stage]}</div>
          ${renderPrepItemRows(prep.documentsByStage[stage] || [], 'doc')}
        `).join('')}
      </section>

      <section class="card mi-section">
        <h3 class="mi-section-title">4. ${t('tp_sec_cepa')}</h3>
        <p class="mi-section-lead">${safe(cepaFull.agreementName || cepa.agreementName || 'IEU–CEPA')}</p>
        <h4 class="mi-subhead">${t('tp_cepa_current')}</h4>
        <div class="mi-metric-grid mi-metric-grid-4">
          <div class="mi-metric-card"><span>${t('tp_cepa_status')}</span><strong>${safe(cepaFull.statusLabel || cepa.statusLabel || cepa.status)}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_cepa_signed')}</span><strong>${safe(cepaFull.signatureDate || '—')}</strong></div>
          <div class="mi-metric-card"><span>${t('tp_current_tariff')}</span><strong>${safe(tariffDisplay(cepaFull.currentImportTariff || cepa.currentImportTariff))}</strong><small class="mi-meta">${t('tp_tariff_lookup')}</small></div>
          <div class="mi-metric-card"><span>${t('tp_last_verified')}</span><strong>${safe(cepaFull.lastVerified || cepa.lastVerified || '—')}</strong></div>
        </div>
        <p class="mi-meta" style="margin-top:12px">${t('tp_cepa_not_eif')}: ${safe(cepaFull.entryIntoForce?.note || cepaFull.statusLabel || '')}</p>
        <h4 class="mi-subhead" style="margin-top:16px">${t('tp_cepa_future')}</h4>
        <div class="mi-metric-grid">
          <div class="mi-metric-card"><span>${t('tp_cepa_tariff')}</span><strong>${safe(tariffDisplay(cepaFull.potentialCepaTariff || cepa.potentialCepaTariff))}</strong><small class="mi-meta">${t('tp_cepa_projected')}</small></div>
        </div>
        ${cepaFull.gspTransition ? `<div style="margin-top:14px">
          <h4 class="mi-subhead">${t('tp_gsp_transition')}</h4>
          <p class="mi-meta" style="margin:0 0 6px"><strong>${safe(cepaFull.gspTransition.indonesiaLeavesGsp || '—')}</strong> · ${safe(cepaFull.gspTransition.regulation || '')}</p>
          <p style="margin:0;font-size:13px;line-height:1.5">${safe(cepaFull.gspTransition.note || '')}</p>
          <small class="mi-meta">${cepaFull.gspTransition.status === 'verified' ? t('tp_status_verified_source') : t('tp_status_research_reported')}</small>
        </div>` : ''}
        <div class="mi-split-cols" style="margin-top:14px">
          <div>
            <h4 class="mi-subhead">${t('tp_rules_origin')}</h4>
            <p style="margin:0;font-size:13px;line-height:1.5">${safe(cepaFull.rulesOfOrigin?.text || cepa.rulesOfOrigin?.text || t('tp_tariff_pending'))}</p>
          </div>
          <div>
            <h4 class="mi-subhead">${t('tp_business_benefit')}</h4>
            <p style="margin:0;font-size:13px;line-height:1.5">${safe(cepaFull.businessBenefit?.text || cepa.businessBenefit?.text || t('tp_tariff_pending'))}</p>
          </div>
        </div>
        <div class="tp-links">${(cepaFull.sources || cepa.sources || []).map(s => `<a href="${safe(s.url)}" target="_blank" rel="noopener">${safe(s.name)} ↗</a>`).join('')}</div>
      </section>

      <div class="brief-box mi-footer-actions">
        <div>
          <h3>${t('tp_ready_next')}</h3>
          <p class="muted" style="margin:4px 0 0;font-size:13px">${safe(product)} · ${safe(prep.exportOrigin)} → ${safe(prep.importDestination)} · ${t('tp_cls_status')}: ${safe(cls.status.replace(/_/g, ' '))}</p>
        </div>
        <div class="mi-brief-actions">
          <button class="btn" onclick="saveTradeProgress()">${t('tp_save_progress')}</button>
          <button class="btn outline" onclick="go('partners')">${t('tp_continue_partners')} →</button>
        </div>
      </div>`;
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

  function productLabelsForCompany(co, fit) {
    const ids = (fit && fit.products) || TB.companyProducts(co) || [];
    if (!ids.length) {
      const cats = (fit && fit.productCategories) || TB.companyProductCategories(co) || [];
      return cats.map(cid => {
        const cat = (TB.PRODUCT_CATEGORIES || []).find(x => x.id === cid);
        return cat ? cat.label : cid;
      }).join(', ') || t('pd_products_unknown');
    }
    return ids.map(id => {
      const meta = TB.findProductMeta(id);
      return meta ? meta.label : id.replace(/_/g, ' ');
    }).join(', ');
  }

  function renderPartnerShortlistBar(c) {
    const bar = byId('partnerShortlistBar');
    if (!bar) return;
    const ids = c.shortlistedPartners || [];
    if (!ids.length) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
    const rows = ids.map(id => {
      const co = findCompanyById(id);
      if (!co) return '';
      const active = c.selectedPartners[0] === id || c.selectedPartners[0] === co.id || String(c.selectedPartners[0]) === String(id);
      return `<div class="partner-shortlist-row${active ? ' assessing' : ''}">
        <div class="partner-shortlist-name">
          ${typeof companyLogoHtml === 'function' ? companyLogoHtml(co, { className: 'company-logo company-logo-sm' }) : ''}
          <div>
          <strong>${safe(co.name.replace(' (FICTIONAL)', ''))}</strong>
          <span class="muted">${safe(co.city)}, ${safe(countryLabel(co.country))} · ${safe(co.type)}${active ? ` · ${t('pd_assessing')}` : ''}</span>
          </div>
        </div>
        <div class="partner-shortlist-actions">
          <button class="btn small outline" onclick="openCompany(${id})">${t('view_entreprise')}</button>
          <button class="btn small" onclick="assessPartnerReadiness(${id})">${t('pd_assess')}</button>
          <button class="btn small outline" onclick="removePartnerShortlist(${id})">${t('pd_remove_shortlist')}</button>
        </div>
      </div>`;
    }).join('');
    bar.style.display = 'block';
    bar.innerHTML = `<div class="partner-shortlist-head"><strong>${t('pd_my_shortlist')} (${ids.length})</strong></div>${rows}`;
  }

  function renderPartners() {
    const c = ensureCase();
    const tradeCtx = TB.resolveCaseTradeContext(c);
    syncPartnerFiltersFromCase();
    const primary = TB.primaryCaseProduct(c);
    const product = primary ? (primary.customLabel || primary.label) : (c.productDescription || t('tp_product_missing'));
    const category = primary ? (TB.categoryLabelForProduct(primary) || '') : '';
    const cityPref = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
    const partnerCountry = tradeCtx.targetPartnerCountry || '';

    if (byId('partnersPageTitle')) byId('partnersPageTitle').textContent = partnersPageTitleForObjective();
    if (byId('partnersPageLead')) {
      const meta = `${safe(product)}${category ? ` · ${safe(category)}` : ''} · ${safe(objectiveLabel(c.objective))}`;
      const cityLine = cityPref ? `<br>${t('pd_preferred_city')}: <strong>${safe(cityPref)}</strong>` : '';
      byId('partnersPageLead').innerHTML = `<strong>${safe(c.companyName || t('mi_your_company'))} → ${safe(partnerCountry || '—')}</strong><br>${meta}${cityLine}`;
    }
    const dirMode = (window.state && window.state.partnerDirectoryMode) === 'demo' ? 'demo' : 'research';
    const pdGuided = presentationGuided();
    const dirToggleHost = byId('partnerDirectoryToggle');
    if (dirToggleHost) {
      const guidedBlock = pdGuided
        ? `<div class="pres-guided-banner notice mi-status-banner" style="margin-top:10px" role="note">${t('pd_guided_intro')}</div>${guidedRecommendationCard()}`
        : '';
      dirToggleHost.innerHTML = `<div class="directory-toggle" role="group" aria-label="${t('pd_directory_research')}">
        <button type="button" class="directory-toggle-btn ${dirMode === 'research' ? 'active' : ''}" onclick="setPartnerDirectoryMode('research')">${t('pd_directory_research')}</button>
        <button type="button" class="directory-toggle-btn ${dirMode === 'demo' ? 'active' : ''}" onclick="setPartnerDirectoryMode('demo')">${t('pd_directory_demo')}</button>
      </div>${guidedBlock}`;
    }

    // Always use case corridor target — Country control is read-only.
    // Do not fall back to role defaults when the corridor is incomplete.
    const filterCountry = tradeCtx.targetPartnerCountry || '';
    if (byId('partnerCountry')) byId('partnerCountry').value = filterCountry || '';
    const pType = byId('partnerType')?.value || 'all';
    const city = byId('partnerCity')?.value || 'all';
    const catFilter = byId('partnerCategory')?.value || 'all';
    const productFilter = byId('partnerProduct')?.value || 'all';

    if (!filterCountry) {
      if (byId('companyGrid')) {
        byId('companyGrid').innerHTML = `<div class="notice">${safe(tradeCtx.message || t('pd_corridor_incomplete'))} <button class="btn small" style="margin-left:8px" onclick="openOnboarding(true)">${t('mi_complete_setup')}</button></div>`;
      }
      return;
    }

    let rows = companies.filter(co => {
      if (co.country !== filterCountry) return false;
      // Specific role filters the list; "All roles" expands results (ranking still prefers objective roles)
      if (pType !== 'all' && co.type !== pType) return false;
      if (city !== 'all' && co.city !== city) return false;
      const fit = TB.partnerFit(co, c);
      const cats = fit.productCategories || [];
      const prods = fit.products || [];
      if (productFilter !== 'all') {
        const meta = TB.findProductMeta(productFilter);
        const family = meta && meta.family;
        const catId = meta && meta.categoryId;
        if (!prods.includes(productFilter) && !(family && cats.includes(family)) && !(catId && cats.includes(catId))) return false;
      }
      if (catFilter !== 'all') {
        const inCat = cats.includes(catFilter) || prods.some(pid => {
          const m = TB.findProductMeta(pid);
          return m && (m.categoryId === catFilter || m.family === catFilter);
        });
        if (!inCat) return false;
      }
      return true;
    });

    rows = rows.map(co => ({ co, fit: TB.partnerFit(co, c) }))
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

    const grid = byId('companyGrid');
    if (!grid) return;
    grid.className = 'companies mi-partner-grid';
    grid.innerHTML = rows.length ? rows.map(({ co, fit }) => {
      const fitClass = fit.productMatch === 'exact' ? '' : fit.productMatch === 'category' ? 'partial' : 'more';
      const shortlisted = TB.isShortlisted(c, co.id);
      const selectedActive = c.selectedPartners[0] === co.id || c.selectedPartners[0] === Number(co.id);
      const isDemoCo = !!(co.fictional || co.directory === 'demo');
      const dirBadge = isDemoCo ? t('pd_fictional') : t('pd_research_listed');
      const reasonLis = (fit.reasons || []).slice(0, 5).map(r =>
        `<li class="${r.ok ? 'ok' : 'no'}">${safe(r.text)}</li>`).join('');
      return `<div class="card mi-partner-card companycard${shortlisted ? ' shortlisted' : ''}${selectedActive ? ' assessing' : ''}">
        <div class="company">
          ${typeof companyLogoHtml === 'function' ? companyLogoHtml(co) : `<div class="company-logo">${safe(co.initials)}</div>`}
          <div class="info">
            <strong>${safe(co.name.replace(' (FICTIONAL)', ''))}</strong>
            <small>${safe(co.city)}, ${safe(countryLabel(co.country))} · ${safe(dirBadge)}</small>
          </div>
        </div>
        <div class="partner-card-tags">
          <span class="tag">${safe(co.type)}</span>
          <span class="fit-tag ${fitClass}">${safe(fit.label)}</span>
          ${selectedActive ? `<span class="demo-tag">${t('pd_assessing')}</span>` : ''}
          ${shortlisted && !selectedActive ? `<span class="demo-tag">${t('pd_shortlisted')}</span>` : ''}
        </div>
        ${partnerEvidencePills(co)}
        <p class="partner-card-line"><strong>${t('pd_products')}:</strong> ${safe(productLabelsForCompany(co, fit))}</p>
        <p class="partner-card-line"><strong>${t('pd_capabilities')}:</strong> ${safe((co.capabilities || []).slice(0, 4).join(', ') || t('pd_products_unknown'))}</p>
        ${pdGuided ? `<p class="partner-card-line"><strong>${t('pd_org_context')}:</strong> ${safe(co.type)} · ${safe(co.city)}${co.lookingFor ? ` · ${safe(co.lookingFor)}` : ''}</p>
        <p class="pres-contact-note">${t('pd_contact_unknown')}</p>
        <ul class="pres-ask-list"><li>${t('pd_ask_q1')}</li><li>${t('pd_ask_q2')}</li><li>${t('pd_ask_q3')}</li></ul>` : ''}
        <ul class="partner-match-list">${reasonLis}</ul>
        <p class="partner-summary">${safe(fit.summary)}</p>
        <div class="partner-card-actions" onclick="event.stopPropagation()">
          <button class="btn small" onclick="openCompany(${co.id})">${t('view_entreprise')}</button>
          <button class="btn small outline" onclick="togglePartnerShortlist(${co.id})">${shortlisted ? t('pd_remove_shortlist') : t('pd_shortlist_btn')}</button>
          <button class="btn small outline" onclick="assessPartnerReadiness(${co.id})">${t('pd_assess')}</button>
        </div>
      </div>`;
    }).join('') : `<div class="empty">${t('no_profiles')}</div>`;
  }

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
    const readinessOpts = { partnerType: co?.type || '' };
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

  function renderMeetings() {
    const list = byId('meetingList');
    if (!list) return;
    const c = ensureCase();
    const rows = window.state.meetings.filter(m => !m.caseId || m.caseId === c.id);
    list.innerHTML = rows.length ? rows.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map(m => {
      let co = companies.find(x => x.id === m.companyId || x.id === Number(m.companyId));
      const format = m.format || '';
      const formatLabel = format === 'online' ? t('cm_meet_online')
        : format === 'in_person' ? t('cm_meet_in_person')
          : t('cm_meet_format_unknown');
      const tripOk = TB.isTripEligibleMeeting(m);
      return `<div class="listrow"><div>
        <strong>${safe(m.title || co?.name || 'Meeting')}</strong>
        <small>${safe(m.date)} ${safe(m.time || '')} · ${safe(co?.city || '')} · ${formatLabel}</small>
        ${m.zonesLabel ? `<div class="mi-meta">${safe(m.zonesLabel)}</div>` : ''}
        <div style="font-size:12px;margin-top:5px">${safe(m.agenda || m.objective || '')}</div>
        <span class="tag amber">${safe(m.status)}</span>
        ${!format && m.status === 'Confirmed' ? `<p class="mi-meta" style="margin:6px 0 0">${t('cm_meet_set_format')}</p>` : ''}
        ${m.link ? `<div style="font-size:12px;margin-top:4px"><a href="${safe(m.link)}" target="_blank" rel="noopener">${t('cm_meet_open_link')}</a></div>` : ''}
        ${m.location ? `<div style="font-size:12px;margin-top:4px">${t('cm_meet_location')}: ${safe(m.location)}</div>` : ''}
        ${m.notes ? `<p style="font-size:12px">${t('notes_label')}: ${safe(m.notes)}</p>` : ''}
      </div><div style="display:grid;gap:7px">
        ${m.status === 'Draft' || m.status === 'Requested' || m.status === 'Proposed' ? `<button class="btn small" onclick="confirmMeeting(${m.id})">${t('cm_meet_confirm')}</button>` : ''}
        ${m.status === 'Confirmed' && !format ? `<button class="btn small" onclick="setMeetingFormat(${m.id},'in_person')">${t('cm_meet_set_in_person')}</button>
        <button class="btn small outline" onclick="setMeetingFormat(${m.id},'online')">${t('cm_meet_set_online')}</button>` : ''}
        ${(format === 'online' || !format) && m.status !== 'Cancelled' && m.status !== 'Completed' ? `<button class="btn small" onclick="joinMeetingCall(${m.id})">${t('cm_join_demo_call')}</button>` : ''}
        ${m.status === 'Confirmed' ? `<button class="btn small outline" onclick="setMeetingStatus(${m.id},'Completed')">${t('cm_meet_complete')}</button>` : ''}
        ${tripOk ? `<button class="btn small" onclick="go('itinerary')">${t('cm_pack_trip')}</button>
        <button class="btn small outline" onclick="openFactoryPrep(${m.id})">${t('cm_meet_factory')}</button>` : ''}
        ${m.status !== 'Cancelled' && m.status !== 'Completed' ? `<button class="btn small outline" onclick="setMeetingStatus(${m.id},'Cancelled')">${t('cm_meet_cancel')}</button>` : ''}
        <button class="btn small outline" onclick="go('followup')">${t('follow_up')}</button>
        <button class="btn small outline" onclick="deleteMeeting(${m.id})">${t('remove')}</button>
      </div></div>`;
    }).join('') : `<div class="empty">${t('no_meetings')}</div>`;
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
      preferredLanguage: p.preferredLanguage || window.state.lang || 'en',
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

  window.renderOnboarding = function () {
    const d = onboardingDraft;
    const stepCount = 3;
    byId('onboardStepLabel').textContent = t('ob_step', { n: onboardingStep + 1, total: stepCount });
    byId('onboardProgress').setAttribute('aria-valuenow', String(onboardingStep + 1));
    byId('onboardProgress').setAttribute('aria-valuemax', String(stepCount));
    byId('onboardProgress').innerHTML = [0, 1, 2].map(i => '<span class="' + (i <= onboardingStep ? 'done' : '') + '"></span>').join('');
    byId('onboardProgress').style.gridTemplateColumns = 'repeat(3,1fr)';

    const products = draftProducts();
    const caseProducts = draftCaseProducts();
    const objectives = TB.objectivesForBusinessTypes(d.businessTypes || []);
    const targetCountry = d.role === 'indonesian' ? 'Germany' : 'Indonesia';
    let body = '';

    if (onboardingStep === 0) {
      body = `<div class="onboard-kicker">${t('ob_sec_a')}</div>
        <h1 id="onboardingTitle">${t('ob_t_user')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_user')}</p>
        <div class="onboard-hero-pic"><img src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=60" alt="${t('ob_pic_user_alt')}" loading="lazy" width="900" height="280"></div>
        <div class="onboard-inputs">
          <div><label for="onboardContactName">${t('ob_full_name')}</label><input id="onboardContactName" maxlength="80" value="${safe(d.contactName)}" placeholder="e.g. Anna Müller" oninput="onboardingDraft.contactName=this.value"></div>
          <div><label for="onboardContactEmail">${t('ob_email')}</label><input id="onboardContactEmail" type="email" maxlength="120" value="${safe(d.contactEmail)}" placeholder="name@company.example" oninput="onboardingDraft.contactEmail=this.value"></div>
          <div><label>${t('ob_pref_lang')}</label>
            <div class="onboard-chiprow" role="group" aria-label="${t('ob_pref_lang')}">
              ${[['en','English'],['de','Deutsch'],['id','Bahasa Indonesia']].map(([code, label]) =>
                `<button type="button" class="onboard-chip ${d.preferredLanguage === code ? 'selected' : ''}" onclick="onboardSetLang('${code}')">${label}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="onboard-choice-note">${t('ob_no_account')}</div>`;
    } else if (onboardingStep === 1) {
      body = `<div class="onboard-kicker">${t('ob_sec_b')}</div>
        <h1 id="onboardingTitle">${t('ob_t_company')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_company')}</p>
        <div class="onboard-inputs">
          <div><label for="onboardCompany">${t('ob_company')}</label><input id="onboardCompany" maxlength="80" value="${safe(d.companyName)}" placeholder="${d.role === 'german' ? 'e.g. Berlin BrakeTech GmbH' : 'e.g. Bandung Filters'}" oninput="onboardingDraft.companyName=this.value"></div>
          <div><label>${t('ob_country')}</label>
            <div class="onboard-choices role-options">
              <button type="button" class="onboard-option ${d.role === 'german' ? 'selected' : ''}" aria-pressed="${d.role === 'german'}" aria-label="${countryLabel('Germany')}" onclick="onboardSetCountry('german')"><span class="symbol">🇩🇪</span><span><strong>${countryLabel('Germany')}</strong><small>${t('ob_role_de_s')}</small></span></button>
              <button type="button" class="onboard-option ${d.role === 'indonesian' ? 'selected' : ''}" aria-pressed="${d.role === 'indonesian'}" aria-label="${countryLabel('Indonesia')}" onclick="onboardSetCountry('indonesian')"><span class="symbol">🇮🇩</span><span><strong>${countryLabel('Indonesia')}</strong><small>${t('ob_role_id_s')}</small></span></button>
            </div>
          </div>
          <div><label for="onboardHomeCity">${t('ob_city')}</label><input id="onboardHomeCity" maxlength="60" value="${safe(d.homeCity)}" placeholder="${d.role === 'german' ? 'e.g. Berlin' : 'e.g. Bandung'}" oninput="onboardingDraft.homeCity=this.value"></div>
          <div><label id="onboardBizLabel">${t('ob_biz_types')}</label>
            <div class="onboard-chiprow" role="group" aria-labelledby="onboardBizLabel">
              ${TB.BUSINESS_TYPES.map(bt => {
                const selected = (d.businessTypes || []).includes(bt.id);
                return `<button type="button" class="onboard-chip ${selected ? 'selected' : ''}" aria-pressed="${selected}" onclick="onboardToggleBusinessType('${bt.id}')">${t('ob_bt_' + bt.id)}</button>`;
              }).join('')}
            </div>
            ${!(d.businessTypes || []).length ? `<p class="onboard-field-error" id="onboardBizHint" role="status">${t('ob_biz_required')}</p>` : ''}
          </div>
        </div>
        <label class="onboard-select-label">${t('ob_product_cats')}</label>
        <div class="onboard-product-grid">
          ${(TB.listOnboardingCategories ? TB.listOnboardingCategories() : TB.PRODUCT_CATEGORIES).map(cat => `
            <article class="onboard-product-card">
              <img src="${cat.image}" alt="${safe(categoryLabelL(cat.id, cat.label))}" loading="lazy" width="320" height="140">
              <div class="onboard-product-body">
                <strong>${safe(categoryLabelL(cat.id, cat.label))}</strong>
                <div class="onboard-chiprow compact">
                  ${cat.products.map(p => `<button type="button" class="onboard-chip ${products.some(x => x.id === p.id) ? 'selected' : ''}" onclick="onboardToggleProduct('${p.id}','${cat.id}')">${safe(productLabelL(p.id, p.label))}</button>`).join('')}
                </div>
              </div>
            </article>`).join('')}
        </div>
        ${(products.some(p => p.id === 'custom' || p.custom) || (d.businessTypes || []).length) ? `
          <div class="onboard-inputs" style="margin-top:14px">
            <div><label>${t('ob_custom_product')}</label>
              <input maxlength="120" value="${safe(d.customProduct || '')}" placeholder="e.g. Cabin pollen filters"
                oninput="onboardingDraft.customProduct=this.value; const p=(onboardingDraft.products||[]).find(x=>x.id==='custom'); if(p){p.customLabel=this.value;p.label=this.value||'Custom product'; onboardingDraft.productDescription=TBCase.productsToDescription(onboardingDraft.products);} ">
            </div>
          </div>` : ''}`;
    } else {
      const exp = stages.find(s => s.id === d.marketExperience) || stages[0];
      body = `<div class="onboard-kicker">${t('ob_sec_c')}</div>
        <h1 id="onboardingTitle">${t('ob_t_objective')}</h1>
        <p id="onboardingSubtitle" class="onboard-lead">${t('ob_l_objective')}</p>
        <div class="onboard-hero-pic"><img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=60" alt="${t('ob_pic_obj_alt')}" loading="lazy" width="900" height="240"></div>
        ${!(d.businessTypes || []).length ? `<div class="notice">${t('ob_need_biz_type')}</div>` : `
        <div class="onboard-choices" style="grid-template-columns:1fr">
          ${objectives.map(o => `<button type="button" class="onboard-option ${d.goal === o.id ? 'selected' : ''}" aria-pressed="${d.goal === o.id}" onclick="onboardSelectObjective('${o.id}')">
            <span class="symbol">◎</span><span><strong>${safe(objectiveLabel(o.id) || o.label)}</strong><small>${t('ob_obj_hint')}</small></span></button>`).join('') || `<div class="notice">${t('ob_need_biz_type')}</div>`}
        </div>`}
        <div class="onboard-inputs" style="margin-top:16px">
          <div><label>${t('ob_target_country')}</label><input value="${countryLabel(targetCountry)}" disabled></div>
          <div><label for="onboardCity">${t('ob_city_label')}</label>
            <select class="onboard-select" id="onboardCity" onchange="onboardingDraft.targetCity=this.value">${obCityChoices().map(([v, label]) => `<option value="${v}" ${d.targetCity === v ? 'selected' : ''}>${label}</option>`).join('')}</select>
          </div>
          <div><label>${t('ob_case_products')}</label>
            <div class="onboard-chiprow">
              ${products.length ? products.map(p => `<button type="button" class="onboard-chip ${(d.caseProductIds || []).includes(p.id) ? 'selected' : ''}" onclick="onboardToggleCaseProduct('${p.id}')">${safe(p.custom ? (p.customLabel || p.label) : productLabelL(p.id, p.label))}</button>`).join('') : `<span class="muted">${t('ob_no_products_yet')}</span>`}
            </div>
            <p class="muted" style="font-size:12px;margin:8px 0 0">${t('ob_case_products_hint')}</p>
          </div>
          <div><label>${t('ob_experience')}</label>
            <select class="onboard-select" onchange="onboardingDraft.stage=this.value;onboardingDraft.marketExperience=this.value">
              ${stages.filter(s => s.id !== 'exploring').map(s => `<option value="${s.id}" ${d.marketExperience === s.id ? 'selected' : ''}>${stageLabel(s)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="onboard-summary">
          <div class="srow"><span>${t('ob_company')}</span><strong>${safe(d.companyName || '—')}</strong></div>
          <div class="srow"><span>${t('ob_country')}</span><strong>${countryLabel(d.role === 'german' ? 'Germany' : 'Indonesia')} → ${countryLabel(targetCountry)}</strong></div>
          <div class="srow"><span>${t('ob_biz_types')}</span><strong>${safe((d.businessTypes || []).map(id => t('ob_bt_' + id)).join(', ') || '—')}</strong></div>
          <div class="srow"><span>${t('ob_sum_goal')}</span><strong>${safe(objectiveLabel(d.goal) || '—')}</strong></div>
          <div class="srow"><span>${t('ob_case_products')}</span><strong>${safe(productsDescriptionL(caseProducts) || '—')}</strong></div>
          <div class="srow"><span>${t('ob_experience')}</span><strong>${safe(stageLabel(exp))}</strong></div>
        </div>`;
    }

    byId('onboardBody').innerHTML = body;
    byId('onboardBack').disabled = onboardingStep === 0;
    byId('onboardNext').innerHTML = (onboardingStep === 2 ? t('ob_create_case') : t('ob_continue')) + ' <span aria-hidden="true">→</span>';
    const needBiz = !(d.businessTypes || []).length;
    const needProducts = !draftProducts().length;
    const needGoal = !d.goal;
    const blocked = (onboardingStep === 1 && (needBiz || needProducts)) || (onboardingStep === 2 && (needGoal || !draftCaseProducts().length));
    byId('onboardNext').disabled = blocked;
    if (blocked) {
      let why = '';
      if (onboardingStep === 1 && needBiz) why = t('ob_biz_required');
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

  window.openOnboarding = function (edit = false) {
    onboardingEditMode = Boolean(edit && window.state.onboardingComplete);
    document.querySelector('.onboard-skip').textContent = onboardingEditMode ? t('ob_cancel') : t('ob_skip');
    if (byId('modalback').classList.contains('show')) closeModal();
    onboardingDraft = emptyOnboardingDraft(window.state.profile || {});
    onboardingStep = 0;
    byId('onboarding').classList.add('show');
    byId('onboarding').setAttribute('aria-hidden', 'false');
    document.body.classList.add('onboarding-open');
    if (typeof closeSidebar === 'function') closeSidebar();
    else byId('sidebar')?.classList.remove('open');
    renderOnboarding();
    byId('onboardNext').focus();
  };

  window.onboardPrevious = function () {
    if (onboardingStep > 0) { onboardingStep--; renderOnboarding(); }
  };

  window.onboardNext = function () {
    if (onboardingStep === 1 && !(onboardingDraft.businessTypes || []).length) { toast(t('toast_biz_type')); return; }
    if (onboardingStep === 1 && !draftProducts().length) { toast(t('toast_products')); return; }
    if (onboardingStep === 2 && !onboardingDraft.goal) { toast(t('toast_goal')); return; }
    if (onboardingStep === 2 && !draftCaseProducts().length) { toast(t('toast_case_products')); return; }
    if (onboardingStep < 2) { onboardingStep++; renderOnboarding(); return; }
    completeOnboarding(false);
  };

  window.completeOnboarding = function (skipped) {
    const d = { ...onboardingDraft };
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

  // Patch company profile CEPA / select partner
  const _companyCepaGapsHtml = window.companyCepaGapsHtml;
  window.companyCepaGapsHtml = function (company) {
    const c = ensureCase();
    const fit = TB.partnerFit(company, c);
    const linked = c.selectedPartners[0] === company.id;
    const shortlisted = TB.isShortlisted(c, company.id);
    const gaps = linked ? TB.readinessGaps(c, company.id) : [];
    const reasons = (fit.reasons || []).map(r => `<li class="${r.ok ? 'ok' : 'no'}">${safe(r.text)}</li>`).join('');
    const cats = (fit.productCategories || []).map(cid => {
      const cat = (TB.PRODUCT_CATEGORIES || []).find(x => x.id === cid);
      return cat ? cat.label : cid;
    }).join(', ') || t('pd_products_unknown');
    const caps = fit.capabilityStatus || {};
    const capLines = [
      company.type,
      company.markets ? `${t('pd_coverage')}: ${company.markets.slice(0, 3).join(', ')}` : null,
      caps.import || caps.importing ? `${t('pd_import_cap')}: ${t('pd_not_verified')}` : null,
      caps.export ? `${t('pd_export_cap')}: ${t('pd_not_verified')}` : null,
      caps.warehouse || company.warehouse ? `${t('pd_warehouse_demo')}: ${t('pd_not_verified')}` : null,
      caps.manufacturing ? `${t('pd_mfr_cap')}: ${t('pd_not_verified')}` : null
    ].filter(Boolean);
    const missingQs = [];
    if (!(caps.import || caps.importing) && /distributor|find_distributor/i.test(company.type + (c.objective || ''))) {
      missingQs.push(t('pd_q_import'));
    }
    if (fit.productMatch !== 'exact') missingQs.push(t('pd_q_product'));
    if (!company.warehouse && !caps.warehouse) missingQs.push(t('pd_q_warehouse'));

    const isResearch = company.directory === 'research' || company.fictional === false;
    const banner = isResearch ? t('pd_profile_research') : t('pd_profile_fictional');
    const dirLabel = isResearch ? t('pd_research_listed') : t('pd_fictional');
    return `<div class="case-gap pd-profile-fit">
      <p class="notice mi-status-banner" style="margin:0 0 12px">${banner}</p>
      <div class="mi-split-cols">
        <div>
          <h4 class="mi-subhead">${t('pd_sec_company')}</h4>
          <p style="margin:0;font-size:13px;line-height:1.5">
            <strong>${safe(company.name.replace(' (FICTIONAL)', ''))}</strong><br>
            ${safe(company.city)}, ${safe(countryLabel(company.country))}<br>
            ${safe(company.type)} · ${dirLabel}<br>
            ${company.website ? `<a href="${safe(company.website)}" target="_blank" rel="noopener">${t('pd_website')}</a>` : `<span class="muted">${t('pd_website_none')}</span>`}
          </p>
          <p style="margin:8px 0 0;font-size:13px;line-height:1.45">${safe(company.desc || '')}</p>
        </div>
        <div>
          <h4 class="mi-subhead">${t('pd_sec_products')}</h4>
          <p style="margin:0;font-size:13px"><b>${t('pd_categories')}:</b> ${safe(cats)}</p>
          <p style="margin:6px 0 0;font-size:13px"><b>${t('pd_products')}:</b> ${safe(productLabelsForCompany(company, fit))}</p>
          <p style="margin:6px 0 0;font-size:13px"><b>${t('pd_segments')}:</b> ${safe(company.audience || t('pd_products_unknown'))}</p>
        </div>
      </div>
      <div class="mi-split-cols" style="margin-top:12px">
        <div>
          <h4 class="mi-subhead">${t('pd_sec_capabilities')}</h4>
          <ul class="partner-match-list">${capLines.map(line => `<li class="no">${safe(line)}</li>`).join('')}</ul>
          ${company.afterSales ? `<p class="mi-meta">${t('pd_aftersales_demo')}: ${safe(company.afterSales)}</p>` : ''}
        </div>
        <div>
          <h4 class="mi-subhead">${t('pd_sec_verification')}</h4>
          <p style="margin:0;font-size:13px">${t('pd_verification_note')}</p>
          <p class="mi-meta" style="margin-top:6px">${t('pd_reg_none')}</p>
          ${gaps.length ? `<p class="mi-meta" style="margin-top:6px">${t('pd_readiness_gaps', { n: gaps.length })}</p>` : ''}
        </div>
      </div>
      <h4 class="mi-subhead" style="margin-top:14px">${t('pd_sec_fit')}</h4>
      <p style="margin:0 0 6px"><span class="fit-tag">${safe(fit.label)}</span> ${linked ? `· ${t('pd_assessing')}` : shortlisted ? `· ${t('pd_shortlisted')}` : ''}</p>
      <ul class="partner-match-list">${reasons}</ul>
      <p class="partner-summary" style="margin-top:8px">${safe(fit.summary)}</p>
      ${missingQs.length ? `<p style="margin:8px 0 0;font-size:12px"><b>${t('pd_next_questions')}:</b> ${safe(missingQs.join(' · '))}</p>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn small outline" onclick="togglePartnerShortlist(${company.id});openCompany(${company.id})">${shortlisted ? t('pd_remove_shortlist') : t('pd_shortlist_btn')}</button>
        <button class="btn small" onclick="assessPartnerReadiness(${company.id})">${t('pd_assess')}</button>
        <button class="btn small outline" onclick="askInChat(${company.id},${safe(JSON.stringify(t('pd_ask_chat_seed')))})">${t('pd_open_chat')}</button>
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
    ensureCase, activeCase, touchCase, setActiveCase, createNewCaseFromProfile, newPartnershipCase, caseNextAction,
    criticalTradeOpen, cepaStats, casePartner, renderCaseBar, renderTradeCaseStrip,
    renderMarket, renderMarketCaseCta: renderMarketCaseStrip, selectEntryStrategy,
    saveFinding, addResearchQuestion, addPartnerCriterion, addMeetingQuestion,
    saveKeyFindings, addAllMeetingQuestions, saveMarketOverview, saveOpportunitiesAndRisks, saveMarketNotes, saveMarketStrategy,
    continueFromMarket, goToPartnerDiscovery, syncCaseToTradeForm, renderChecks, renderTradeWorkspace, tradeResult,
    renderPartners, selectPartnerForCase, assessPartnerReadiness, togglePartnerShortlist, removePartnerShortlist, setPartnerDirectoryMode,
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
  } else if (byId('onboarding')?.classList.contains('show')) {
    renderOnboarding();
  }
})();
