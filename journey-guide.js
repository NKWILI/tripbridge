/* TripBridge — Always-visible Partnership Journey Guide */
(function () {
  if (!window.TBCase) {
    console.error('journey-guide.js requires case-engine.js');
    return;
  }
  const TB = window.TBCase;
  let mobileExpanded = false;

  const STEP_META = {
    setup: { titleKey: 'jg_step_setup', descKey: 'jg_desc_setup', nextKey: 'jg_next_setup' },
    market: { titleKey: 'jg_step_market', descKey: 'jg_desc_market', nextKey: 'jg_next_market' },
    trade: { titleKey: 'jg_step_trade', descKey: 'jg_desc_trade', nextKey: 'jg_next_trade' },
    partners: { titleKey: 'jg_step_partners', descKey: 'jg_desc_partners', nextKey: 'jg_next_partners' },
    readiness: { titleKey: 'jg_step_readiness', descKey: 'jg_desc_readiness', nextKey: 'jg_next_readiness' },
    meetings: { titleKey: 'jg_step_comms', descKey: 'jg_desc_comms', nextKey: 'jg_next_comms' },
    itinerary: { titleKey: 'jg_step_trip', descKey: 'jg_desc_trip', nextKey: 'jg_next_trip' },
    followup: { titleKey: 'jg_step_followup', descKey: 'jg_desc_followup', nextKey: 'jg_next_followup' }
  };

  function tt(key, vars) {
    return typeof window.t === 'function' ? window.t(key, vars) : key;
  }

  function escapeHtml(s) {
    if (typeof window.safe === 'function') return window.safe(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function activeCaseSafe() {
    const s = window.state || {};
    if (!s.cases || !s.cases.length) return null;
    return s.cases.find(x => x.id === s.activeCaseId) || s.cases[0] || null;
  }

  function buildProgress() {
    const c = activeCaseSafe();
    if (c && typeof TB.ensureCaseShape === 'function') TB.ensureCaseShape(c);
    const page = (typeof window.currentPage === 'string' && window.currentPage)
      || document.querySelector('.page.active')?.id
      || 'dashboard';
    return TB.journeyProgressForCase(c, (window.state && window.state.meetings) || [], {
      onboardingComplete: !!(window.state && window.state.onboardingComplete),
      currentPage: page
    });
  }

  function statusLabel(status) {
    if (status === 'completed') return tt('jg_status_done');
    if (status === 'current') return tt('jg_status_current');
    if (status === 'optional') return tt('jg_status_optional');
    return tt('jg_status_pending');
  }

  function goJourneyStep(stepId) {
    const meta = (TB.JOURNEY_STEPS || []).find(s => s.id === stepId);
    if (!meta) return;
    mobileExpanded = false;
    if (stepId === 'setup') {
      if (typeof window.openOnboarding === 'function') window.openOnboarding(true);
      else if (typeof window.go === 'function') window.go('dashboard');
      renderJourneyGuide();
      return;
    }
    if (typeof window.go === 'function') window.go(meta.page);
    else renderJourneyGuide();
  }

  function toggleMobileJourney() {
    mobileExpanded = !mobileExpanded;
    renderJourneyGuide();
  }

  function nextCta(progress) {
    const step = progress.steps.find(s => s.id === progress.currentStepId) || progress.steps[0];
    const meta = STEP_META[step.id] || STEP_META.setup;
    const title = tt(meta.titleKey);
    const nextBlurb = tt(meta.nextKey);
    const need = progress.needHintKey ? tt(progress.needHintKey) : '';
    const targetPage = step.page === 'setup' ? 'setup' : step.page;
    return { step, title, nextBlurb, need, targetPage };
  }

  function renderStepButton(step, opts = {}) {
    const meta = STEP_META[step.id] || {};
    const title = tt(meta.titleKey);
    const desc = opts.withDesc ? tt(meta.descKey) : '';
    const cls = [
      'journey-step',
      'status-' + step.status,
      step.isViewing ? 'is-viewing' : '',
      step.isProgressCurrent ? 'is-progress' : ''
    ].filter(Boolean).join(' ');
    const mark = step.status === 'completed' ? '✓'
      : step.status === 'optional' ? '–'
        : String(step.index);
    const ariaCurrent = step.isViewing ? ' aria-current="step"' : '';
    return `<button type="button" class="${cls}" data-journey="${step.id}" onclick="goJourneyStep('${step.id}')"${ariaCurrent}>
      <span class="journey-mark" aria-hidden="true">${mark}</span>
      <span class="journey-step-body">
        <span class="journey-step-title">${escapeHtml(title)}</span>
        ${opts.withDesc ? `<span class="journey-step-desc">${escapeHtml(desc)}</span>` : ''}
        <span class="journey-step-status">${escapeHtml(statusLabel(step.status))}</span>
      </span>
    </button>`;
  }

  function renderDesktop(progress) {
    const node = document.getElementById('journeyGuide');
    if (!node) return;
    const cta = nextCta(progress);
    const caseLabel = progress.hasCase
      ? escapeHtml((activeCaseSafe() && activeCaseSafe().companyName) || tt('jg_active_case'))
      : escapeHtml(tt('jg_no_case'));
    node.innerHTML = `
      <div class="journey-head">
        <div class="journey-kicker">${escapeHtml(tt('jg_title'))}</div>
        <p class="journey-lead">${escapeHtml(tt('jg_lead'))}</p>
        <div class="journey-case">${caseLabel}</div>
        <div class="journey-progress-meta">${escapeHtml(tt('jg_progress', { done: progress.completedCount, total: progress.totalCount }))}</div>
      </div>
      <div class="journey-steps" role="list">
        ${progress.steps.map(s => renderStepButton(s, { withDesc: true })).join('')}
      </div>
      <div class="journey-next">
        <p class="journey-next-label">${escapeHtml(tt('jg_next_label'))}</p>
        <strong>${escapeHtml(tt('jg_next_title', { step: cta.title }))}</strong>
        <p class="journey-next-blurb">${escapeHtml(cta.nextBlurb)}</p>
        ${cta.need ? `<p class="journey-need">${escapeHtml(cta.need)}</p>` : ''}
        <button type="button" class="btn small secondary" onclick="goJourneyStep('${cta.step.id}')">${escapeHtml(tt('jg_continue'))} →</button>
      </div>`;
  }

  function renderMobile(progress) {
    const node = document.getElementById('journeyMobile');
    if (!node) return;
    const step = progress.steps.find(s => s.isViewing) || progress.steps.find(s => s.isProgressCurrent) || progress.steps[0];
    const meta = STEP_META[step.id] || STEP_META.setup;
    const title = tt(meta.titleKey);
    const cta = nextCta(progress);
    node.innerHTML = `
      <button type="button" class="journey-mobile-bar" onclick="toggleMobileJourney()" aria-expanded="${mobileExpanded ? 'true' : 'false'}">
        <span class="journey-mobile-step">${escapeHtml(tt('jg_mobile_step', { n: step.index, total: progress.totalCount, title }))}</span>
        <span class="journey-mobile-toggle">${mobileExpanded ? '▴' : '▾'}</span>
      </button>
      <div class="journey-mobile-panel ${mobileExpanded ? 'open' : ''}" ${mobileExpanded ? '' : 'hidden'}>
        <p class="journey-lead">${escapeHtml(tt('jg_lead'))}</p>
        <div class="journey-steps" role="list">
          ${progress.steps.map(s => renderStepButton(s, { withDesc: false })).join('')}
        </div>
        <div class="journey-next">
          <p class="journey-next-label">${escapeHtml(tt('jg_next_label'))}</p>
          <strong>${escapeHtml(tt('jg_next_title', { step: cta.title }))}</strong>
          <p class="journey-next-blurb">${escapeHtml(cta.nextBlurb)}</p>
          ${cta.need ? `<p class="journey-need">${escapeHtml(cta.need)}</p>` : ''}
          <button type="button" class="btn small" onclick="goJourneyStep('${cta.step.id}')">${escapeHtml(tt('jg_continue'))} →</button>
        </div>
      </div>`;
  }

  function syncLegacyNav(progress) {
    // Keep classic sidebar module buttons in sync with viewing state without removing them
    document.querySelectorAll('.nav[data-page]').forEach(btn => {
      const page = btn.dataset.page;
      const step = progress.steps.find(s => s.page === page);
      btn.classList.toggle('journey-nav-done', !!(step && step.status === 'completed'));
      btn.classList.toggle('journey-nav-optional', !!(step && step.status === 'optional'));
    });
  }

  function renderJourneyGuide() {
    const progress = buildProgress();
    renderDesktop(progress);
    renderMobile(progress);
    syncLegacyNav(progress);
    return progress;
  }

  /**
   * First paint: open Company Setup when that is the current journey step
   * (or onboarding is incomplete). Otherwise leave the default Overview alone.
   */
  function landOnInitialJourney() {
    if (window.__tbInitialLanded) return;
    window.__tbInitialLanded = true;
    const progress = buildProgress();
    const incompleteOnboarding = !(window.state && window.state.onboardingComplete);
    if (incompleteOnboarding || progress.currentStepId === 'setup') {
      if (typeof window.openOnboarding === 'function') {
        window.openOnboarding(!!(window.state && window.state.onboardingComplete));
      } else if (typeof window.goJourneyStep === 'function') {
        window.goJourneyStep('setup');
      }
      renderJourneyGuide();
    }
  }

  window.goJourneyStep = goJourneyStep;
  window.toggleMobileJourney = toggleMobileJourney;
  window.renderJourneyGuide = renderJourneyGuide;
  window.getJourneyProgress = buildProgress;
  window.landOnInitialJourney = landOnInitialJourney;

  // Close mobile panel on outside-ish navigation is handled in goJourneyStep
})();
