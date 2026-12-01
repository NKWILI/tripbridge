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
    mobileExpanded = false;
    if (typeof window.closeSidebar === 'function') window.closeSidebar();
    if (stepId === 'dashboard') {
      if (typeof window.go === 'function') window.go('dashboard');
      else renderJourneyGuide();
      return;
    }
    const meta = (TB.JOURNEY_STEPS || []).find(s => s.id === stepId);
    if (!meta) return;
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

  function stepTitle(step) {
    const meta = STEP_META[step.id] || STEP_META.setup;
    return tt(meta.titleKey);
  }

  function isGuidedPresentation() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function stepDesc(step) {
    const meta = STEP_META[step.id] || {};
    if (isGuidedPresentation()) {
      const guidedKey = (meta.descKey || '') + '_guided';
      const guided = tt(guidedKey);
      if (guided && guided !== guidedKey) return guided;
    }
    return tt(meta.descKey);
  }

  function stepAction(step) {
    if (!isGuidedPresentation()) return '';
    const key = 'jg_action_' + step.id;
    const text = tt(key);
    return text && text !== key ? text : '';
  }

  function journeyFullyDone(progress) {
    return progress.steps.every(s => s.status === 'completed' || s.status === 'optional');
  }

  const IN_MODULE_FOCUS = {
    setup: null,
    market: '#marketWorkspace .strategy-opt, #marketWorkspace .mi-section',
    trade: '#tradeWorkspace .tp-hs-card, #hsCodeInput, #tradeWorkspace',
    partners: '#companyGrid .mi-partner-card, #partnerFilters',
    readiness: '#readinessWorkspace, .ready-item',
    meetings: '#commsChat, #commsTabs',
    itinerary: '#itinerary',
    followup: '#followup'
  };

  /**
   * Continue CTA: sequential from the viewed module when possible;
   * otherwise explain the earliest incomplete prerequisite.
   */
  function nextCta(progress) {
    const steps = progress.steps || [];
    const viewingId = progress.viewingStepId;
    const progressStep = steps.find(s => s.isProgressCurrent) || steps[0];
    const viewingStep = steps.find(s => s.id === viewingId) || null;

    if (journeyFullyDone(progress)) {
      const follow = steps.find(s => s.id === 'followup') || progressStep;
      const onFollowup = viewingId === 'followup';
      return {
        mode: 'complete',
        step: onFollowup ? { id: 'dashboard', page: 'dashboard', index: 0 } : follow,
        title: stepTitle(follow),
        nextBlurb: tt('jg_complete_blurb'),
        need: '',
        buttonLabel: onFollowup ? tt('jg_complete_overview') : tt('jg_complete_cta'),
        targetPage: onFollowup ? 'dashboard' : follow.page,
        focusSelector: null
      };
    }

    // Already viewing the recommended incomplete module → in-module action (never "Go to" same page)
    if (viewingId && viewingId === progress.currentStepId && progressStep && progressStep.status !== 'completed') {
      const meta = STEP_META[progressStep.id] || STEP_META.setup;
      const action = stepAction(progressStep) || tt(meta.nextKey);
      return {
        mode: 'in-module',
        step: progressStep,
        title: stepTitle(progressStep),
        nextBlurb: tt(meta.nextKey),
        need: progress.needHintKey ? tt(progress.needHintKey) : '',
        buttonLabel: action,
        targetPage: progressStep.page === 'setup' ? 'setup' : progressStep.page,
        focusSelector: IN_MODULE_FOCUS[progressStep.id] || null
      };
    }

    // Overview / unknown page: navigate into the recommended incomplete step
    if (!viewingId || viewingId === 'dashboard') {
      const meta = STEP_META[progressStep.id] || STEP_META.setup;
      return {
        mode: 'do-current',
        step: progressStep,
        title: stepTitle(progressStep),
        nextBlurb: tt(meta.nextKey),
        need: progress.needHintKey ? tt(progress.needHintKey) : '',
        buttonLabel: tt('jg_continue_to', { step: stepTitle(progressStep) }),
        targetPage: progressStep.page === 'setup' ? 'setup' : progressStep.page,
        focusSelector: null
      };
    }

    // Sequential next after the viewed step (skip optional trip when applicable)
    const viewIdx = steps.findIndex(s => s.id === viewingId);
    let sequential = null;
    for (let i = viewIdx + 1; i < steps.length; i++) {
      if (steps[i].id === 'itinerary' && progress.tripOptional) continue;
      sequential = steps[i];
      break;
    }

    if (!sequential) {
      const follow = steps.find(s => s.id === 'followup') || progressStep;
      const onFollowup = viewingId === 'followup';
      return {
        mode: 'complete',
        step: onFollowup ? { id: 'dashboard', page: 'dashboard', index: 0 } : follow,
        title: stepTitle(follow),
        nextBlurb: tt('jg_complete_blurb'),
        need: '',
        buttonLabel: onFollowup ? tt('jg_complete_overview') : tt('jg_complete_cta'),
        targetPage: onFollowup ? 'dashboard' : follow.page,
        focusSelector: null
      };
    }

    const blockers = steps.filter(s =>
      s.index < sequential.index &&
      s.status !== 'completed' &&
      s.status !== 'optional'
    );

    if (blockers.length) {
      const block = blockers[0];
      const blockMeta = STEP_META[block.id] || STEP_META.setup;
      return {
        mode: 'blocked',
        step: block,
        title: stepTitle(block),
        nextBlurb: tt('jg_blocked_blurb', {
          current: stepTitle(viewingStep || progressStep),
          next: stepTitle(sequential),
          need: stepTitle(block)
        }),
        need: tt(blockMeta.nextKey),
        buttonLabel: tt('jg_continue_to', { step: stepTitle(block) }),
        targetPage: block.page === 'setup' ? 'setup' : block.page,
        focusSelector: null,
        reminder: true
      };
    }

    const seqMeta = STEP_META[sequential.id] || STEP_META.setup;
    return {
      mode: 'sequential',
      step: sequential,
      title: stepTitle(sequential),
      nextBlurb: tt(seqMeta.nextKey),
      need: '',
      buttonLabel: tt('jg_continue_to', { step: stepTitle(sequential) }),
      targetPage: sequential.page === 'setup' ? 'setup' : sequential.page,
      focusSelector: null
    };
  }

  function getRecommendation(progressOverride) {
    const progress = progressOverride || buildProgress();
    const cta = nextCta(progress);
    const action = cta.step ? stepAction(cta.step) : '';
    let bannerTitle = '';
    let bannerBody = '';
    if (cta.mode === 'in-module') {
      bannerTitle = cta.buttonLabel || action || tt('pres_next_action');
      bannerBody = cta.need || cta.nextBlurb || '';
    } else if (cta.mode === 'blocked') {
      bannerTitle = tt('jg_reminder_title', { step: cta.title });
      bannerBody = cta.nextBlurb || cta.need || '';
    } else if (cta.mode === 'complete') {
      bannerTitle = tt('jg_complete_title');
      bannerBody = cta.nextBlurb || '';
    } else {
      bannerTitle = tt('jg_guided_continue_title', { step: cta.title });
      bannerBody = cta.nextBlurb || cta.need || '';
    }
    return {
      ...cta,
      progress,
      viewingStepId: progress.viewingStepId,
      recommendedStepId: progress.currentStepId,
      action,
      bannerTitle,
      bannerBody
    };
  }

  window.focusJourneyInModuleAction = function (stepId) {
    if (stepId === 'setup') {
      goJourneyStep('setup');
      return;
    }
    const sel = IN_MODULE_FOCUS[stepId];
    if (!sel) return;
    const el = document.querySelector(sel);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (typeof el.focus === 'function') {
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }
  };

  function renderStepButton(step, opts = {}) {
    const meta = STEP_META[step.id] || {};
    const title = tt(meta.titleKey);
    const showDesc = opts.withDesc || (opts.guided && step.isViewing);
    const desc = showDesc ? stepDesc(step) : '';
    const action = (opts.guided && (step.isViewing || step.isProgressCurrent)) ? stepAction(step) : '';
    const cls = [
      'journey-step',
      'status-' + step.status,
      step.isViewing ? 'is-viewing' : '',
      (step.isProgressCurrent && !step.isViewing) ? 'is-recommended' : '',
      step.isProgressCurrent ? 'is-progress' : ''
    ].filter(Boolean).join(' ');
    const mark = step.status === 'completed' ? '✓'
      : step.status === 'optional' ? '–'
        : String(step.index);
    const ariaCurrent = step.isViewing ? ' aria-current="step"' : '';
    const statusText = step.isViewing
      ? tt('jg_status_active')
      : (step.isProgressCurrent && step.status !== 'completed'
        ? tt('jg_status_recommended')
        : statusLabel(step.status));
    return `<button type="button" class="${cls}" data-journey="${step.id}" onclick="goJourneyStep('${step.id}')"${ariaCurrent}>
      <span class="journey-mark" aria-hidden="true">${mark}</span>
      <span class="journey-step-body">
        <span class="journey-step-title">${escapeHtml(title)}</span>
        ${showDesc ? `<span class="journey-step-desc">${escapeHtml(desc)}</span>` : ''}
        ${action ? `<span class="journey-step-action">${escapeHtml(tt('pres_next_action'))}: ${escapeHtml(action)}</span>` : ''}
        <span class="journey-step-status">${escapeHtml(statusText)}</span>
      </span>
    </button>`;
  }

  function renderNextCta(cta, compact) {
    const guided = isGuidedPresentation();
    const hideBlurb = compact && !guided && cta.mode !== 'blocked' && cta.mode !== 'in-module';
    const btn = cta.buttonLabel || `${tt('jg_continue')} →`;
    const action = (guided && cta.step && cta.mode !== 'in-module') ? stepAction(cta.step) : '';
    const labelKey = cta.mode === 'complete'
      ? 'jg_complete_label'
      : (cta.mode === 'in-module' ? 'jg_in_module_label' : 'jg_next_label');
    const titleHtml = cta.mode === 'complete'
      ? escapeHtml(tt('jg_complete_title'))
      : (cta.mode === 'in-module'
        ? escapeHtml(tt('jg_in_module_title', { action: cta.buttonLabel || cta.title }))
        : escapeHtml(tt('jg_next_title', { step: cta.title })));
    const click = cta.mode === 'in-module'
      ? `focusJourneyInModuleAction('${cta.step.id}')`
      : `goJourneyStep('${cta.step.id}')`;
    return `<div class="journey-next">
        <p class="journey-next-label">${escapeHtml(tt(labelKey))}</p>
        <strong>${titleHtml}</strong>
        ${hideBlurb ? '' : `<p class="journey-next-blurb">${escapeHtml(cta.nextBlurb || '')}</p>`}
        ${action ? `<p class="journey-step-action">${escapeHtml(tt('pres_next_action'))}: ${escapeHtml(action)}</p>` : ''}
        ${(cta.need && (cta.mode === 'blocked' || cta.mode === 'in-module' || !compact || guided)) ? `<p class="journey-need">${escapeHtml(cta.need)}</p>` : ''}
        <button type="button" class="btn small ${compact && !guided ? 'secondary' : ''}" onclick="${click}">${escapeHtml(btn)}</button>
      </div>`;
  }

  function renderDesktop(progress) {
    const node = document.getElementById('journeyGuide');
    if (!node) return;
    const guided = isGuidedPresentation();
    const cta = nextCta(progress);
    const caseLabel = progress.hasCase
      ? escapeHtml((activeCaseSafe() && activeCaseSafe().companyName) || tt('jg_active_case'))
      : escapeHtml(tt('jg_no_case'));
    node.innerHTML = `
      <div class="journey-head">
        <div class="journey-kicker">${escapeHtml(tt('jg_title'))}</div>
        <p class="journey-lead">${escapeHtml(tt(guided ? 'jg_lead_guided' : 'jg_lead'))}</p>
        <div class="journey-case">${caseLabel}</div>
        <div class="journey-progress-meta">${escapeHtml(tt('jg_progress', { done: progress.completedCount, total: progress.totalCount }))}</div>
      </div>
      <div class="journey-steps" role="list">
        ${progress.steps.map(s => renderStepButton(s, { withDesc: true, guided })).join('')}
      </div>`;
    const foot = document.getElementById('sidebarNext');
    if (foot) foot.innerHTML = renderNextCta(cta, !guided);
  }

  function renderMobile(progress) {
    const node = document.getElementById('journeyMobile');
    if (!node) return;
    const guided = isGuidedPresentation();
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
        <p class="journey-lead">${escapeHtml(tt(guided ? 'jg_lead_guided' : 'jg_lead'))}</p>
        <div class="journey-steps" role="list">
          ${progress.steps.map(s => renderStepButton(s, { withDesc: guided, guided })).join('')}
        </div>
        ${renderNextCta(cta, false)}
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
    if (typeof window.ensureActiveNavVisible === 'function') {
      requestAnimationFrame(() => window.ensureActiveNavVisible());
    } else if (typeof window.updateSidebarOverflowHint === 'function') {
      requestAnimationFrame(() => window.updateSidebarOverflowHint());
    }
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
  window.getJourneyRecommendation = getRecommendation;
  window.landOnInitialJourney = landOnInitialJourney;
  window.TBJourney = {
    buildProgress,
    nextCta,
    getRecommendation,
    renderJourneyGuide,
    focusInModule: window.focusJourneyInModuleAction
  };

  // Close mobile panel on outside-ish navigation is handled in goJourneyStep
})();
