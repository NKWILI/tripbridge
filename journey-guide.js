/* PartPakt — Always-visible Partnership Journey Guide */
(function () {
  if (!window.TBCase) {
    console.error('journey-guide.js requires case-engine.js');
    return;
  }
  const TB = window.TBCase;

  const STEP_META = {
    setup: { titleKey: 'jg_step_setup', descKey: 'jg_desc_setup', nextKey: 'jg_next_setup' },
    market: { titleKey: 'jg_step_market', descKey: 'jg_desc_market', nextKey: 'jg_next_market' },
    trade: { titleKey: 'jg_step_trade', descKey: 'jg_desc_trade', nextKey: 'jg_next_trade' },
    partners: { titleKey: 'jg_step_partners', descKey: 'jg_desc_partners', nextKey: 'jg_next_partners' },
    readiness: { titleKey: 'jg_step_readiness', descKey: 'jg_desc_readiness', nextKey: 'jg_next_readiness' },
    meetings: { titleKey: 'jg_step_comms', descKey: 'jg_desc_comms', nextKey: 'jg_next_comms' },
    itinerary: { titleKey: 'jg_step_trip', descKey: 'jg_desc_trip', nextKey: 'jg_next_trip' },
    followup: { titleKey: 'jg_step_followup', descKey: 'jg_desc_followup', nextKey: 'jg_next_followup' },
    partnership: { titleKey: 'jg_step_partnership', descKey: 'jg_desc_partnership', nextKey: 'jg_next_partnership' }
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
    if (status === 'locked') return tt('jg_locked_partnership');
    return tt('jg_status_pending');
  }

  function goJourneyStep(stepId) {
    if (typeof window.closeMobileNav === 'function') window.closeMobileNav();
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
    /* Mobile journey panel removed — journey is only in the sidebar. */
  }

  function stepTitle(step) {
    const meta = STEP_META[step.id] || STEP_META.setup;
    return tt(meta.titleKey);
  }

  function isGuidedPresentation() {
    // The view on the page, so steps and colours agree when Shared Workspace shows a member's view.
    return document.documentElement.getAttribute('data-presentation') === 'id_guided';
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
    return progress.steps.every(s => s.status === 'completed' || s.status === 'optional' || s.status === 'locked');
  }

  const IN_MODULE_FOCUS = {
    setup: null,
    market: '#marketWorkspace .strategy-opt, #marketWorkspace .mi-section',
    trade: '#tradeWorkspace .tp-pick, #tpHsCode, #tradeWorkspace',
    partners: '#companyGrid .mi-partner-card, #partnerFilters',
    readiness: '#readiness .rx-g-ans, #readiness .rx-ans, #readiness .rx-root, #readiness',
    meetings: '#commsChat, #commsTabs',
    itinerary: '#itinerary',
    followup: '#followup',
    partnership: '#partnershipWorkspace'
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

    const goToCurrent = () => {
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
    };

    // Overview / unknown page: navigate into the recommended incomplete step
    if (!viewingId) return goToCurrent();

    // Sequential next after the viewed step (skip optional trip when applicable)
    const viewIdx = steps.findIndex(s => s.id === viewingId);
    let sequential = null;
    for (let i = viewIdx + 1; i < steps.length; i++) {
      if (steps[i].id === 'itinerary' && progress.tripOptional) continue;
      if (steps[i].status === 'locked' || steps[i].status === 'completed') continue;
      sequential = steps[i];
      break;
    }

    // Nothing open after the viewed step, but an earlier step still is (the journey is not done)
    if (!sequential) return goToCurrent();

    const blockers = steps.filter(s =>
      s.index < sequential.index &&
      s.status !== 'completed' &&
      s.status !== 'optional' &&
      s.status !== 'locked'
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
    // Market and Trade preparation show one section at a time: open the section the action is in.
    if (stepId === 'market' && typeof window.setMarketTab === 'function') window.setMarketTab('mx-strategy');
    if (stepId === 'trade' && typeof window.setTradeTab === 'function') window.setTradeTab('tp-classification');
    // Selectors are tried in the order written (querySelector on the whole list would return
    // the first match in the page, usually the outer container), and only visible ones count.
    const visible = el => !!el && el.getClientRects().length > 0;
    let el = null;
    for (const one of sel.split(',')) {
      el = Array.from(document.querySelectorAll(one.trim())).find(visible) || null;
      if (el) break;
    }
    if (!el) return;
    // Land on a real control, so the click visibly does something and keyboard users can act on it.
    const FOCUSABLE = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href]';
    const target = el.matches(FOCUSABLE) ? el : (Array.from(el.querySelectorAll(FOCUSABLE)).find(visible) || el);
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
    }
    target.classList.add('jx-flash');
    setTimeout(() => target.classList.remove('jx-flash'), 1600);
  };

  const ICON_CHECK = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>';
  const ICON_LOCK = '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7"/></svg>';

  /** The steps in four phases; every step of the engine belongs to exactly one. */
  const PHASES = [
    { key: 'jg_phase_prepare', steps: ['setup', 'market', 'trade'] },
    { key: 'jg_phase_find', steps: ['partners', 'readiness'] },
    { key: 'jg_phase_meet', steps: ['meetings', 'itinerary', 'followup'] },
    { key: 'jg_phase_run', steps: ['partnership'] }
  ];

  /**
   * German view: numbered steps, one line each.
   * Indonesian view: icon steps, and one step (opts.explainId) has a short explanation.
   * The next action is shown in the sidebar footer, and as the same button on Overview.
   */
  function renderStepButton(step, opts = {}) {
    const title = stepTitle(step);
    const done = step.status === 'completed';
    const locked = step.status === 'locked';
    const optional = step.optional && !done;
    const recommended = step.isProgressCurrent && !done;
    const desc = stepDesc(step);
    const note = locked ? tt('jg_note_locked') : (optional ? tt('jg_note_optional') : '');
    const statusText = locked ? tt('jg_locked_partnership')
      : (step.status === 'optional' ? tt('jg_locked')
        : (step.isViewing ? tt('jg_status_active') : (recommended ? tt('jg_status_recommended') : statusLabel(step.status))));
    const cls = ['jx-step', 'status-' + step.status, step.isViewing ? 'is-viewing' : '', recommended && !step.isViewing ? 'is-recommended' : '']
      .filter(Boolean).join(' ');
    const icon = size => (typeof window.tbIcon === 'function' ? window.tbIcon(step.id, size) : '');
    const dot = locked ? ICON_LOCK : (opts.guided ? icon(15) : (done ? ICON_CHECK : String(step.index)));
    const badge = done ? ICON_CHECK : (locked ? ICON_LOCK : '');
    return `<li${done ? ' class="done-link"' : ''}><button type="button" class="${cls}" data-journey="${step.id}" onclick="goJourneyStep('${step.id}')"
        ${step.isViewing ? 'aria-current="step"' : ''} aria-label="${escapeHtml(`${step.index}. ${title} — ${statusText}`)}" title="${escapeHtml(`${title} — ${desc}`)}">
      <span class="jx-dot" aria-hidden="true">${dot}</span>
      <span class="jx-ic" aria-hidden="true">${icon(20)}${badge ? `<span class="jx-ic-badge${locked ? ' is-lock' : ''}">${badge}</span>` : ''}</span>
      <span class="jx-text">
        <span class="jx-title">${escapeHtml(title)}</span>
        ${note ? `<span class="jx-note">${escapeHtml(note)}</span>` : ''}
        ${opts.guided && opts.explainId === step.id ? `<span class="jx-desc">${escapeHtml(desc)}</span>` : ''}
      </span>
    </button></li>`;
  }

  function renderPhase(phase, progress, opts) {
    const steps = (progress.steps || []).filter(s => phase.steps.includes(s.id));
    if (!steps.length) return '';
    const id = 'jx-' + phase.key;
    return `<p class="jx-phase" id="${id}">${escapeHtml(tt(phase.key))}</p>
      <ol class="jx-steps" start="${steps[0].index}" aria-labelledby="${id}">${steps.map(s => renderStepButton(s, opts)).join('')}</ol>`;
  }

  /** Overview hero button: the same next step as the sidebar footer. */
  function renderHeroNext(progress) {
    const btn = document.getElementById('heroNext');
    if (!btn) return;
    const cta = nextCta({ ...progress, viewingStepId: null });
    btn.textContent = `${cta.buttonLabel} →`;
    btn.onclick = () => goJourneyStep(cta.step.id);
  }

  /** Sticky footer: one line of context and one short button. */
  function renderNextCta(cta) {
    const label = cta.buttonLabel || tt('jg_continue_to', { step: cta.title || '' });
    const context = cta.mode === 'complete' ? tt('jg_complete_title') : (cta.need || cta.nextBlurb || '');
    const click = cta.mode === 'in-module'
      ? `focusJourneyInModuleAction('${cta.step.id}')`
      : `goJourneyStep('${cta.step.id}')`;
    return `<div class="jx-next">
        ${context ? `<p class="jx-next-ctx" title="${escapeHtml(context)}"><span>${escapeHtml(tt('jg_next_short'))}</span>${escapeHtml(context)}</p>` : ''}
        <button type="button" class="btn jx-next-btn" onclick="${click}" title="${escapeHtml(label)}">
          <span class="jx-next-label">${escapeHtml(label)}</span><span class="jx-next-arrow" aria-hidden="true">${typeof window.tbIcon === 'function' ? window.tbIcon('arrow-right', 18) : '→'}</span></button>
      </div>`;
  }

  function renderDesktop(progress) {
    const node = document.getElementById('journeyGuide');
    if (!node) return;
    const guided = isGuidedPresentation();
    const cta = nextCta(progress);
    const viewed = (progress.steps || []).find(x => x.isViewing);
    const explainId = viewed ? viewed.id : progress.currentStepId;
    const total = progress.totalCount || (progress.steps || []).length || 8;
    const pct = Math.round(((progress.completedCount || 0) / total) * 100);
    const stepOf = tt('jg_done_of', { done: progress.completedCount || 0, total });
    node.innerHTML = `
      <div class="jx-head">
        <div class="jx-bar" role="progressbar" aria-label="${escapeHtml(tt('jg_progress_aria'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${escapeHtml(`${stepOf} · ${pct}%`)}"><span style="width:${pct}%"></span></div>
        <p class="jx-bar-text">${escapeHtml(stepOf)} · ${pct}%</p>
        <div class="jx-ring" style="--p:${pct}" role="img" aria-label="${escapeHtml(`${stepOf} · ${pct}%`)}" title="${escapeHtml(`${stepOf} · ${pct}%`)}"><span aria-hidden="true">${pct}%</span></div>
      </div>
      ${PHASES.map(p => renderPhase(p, progress, { guided, explainId })).join('')}`;
    const foot = document.getElementById('sidebarNext');
    if (foot) foot.innerHTML = renderNextCta(cta);
  }

  function renderMobile() {
    /* No-op: duplicate mobile journey strip removed; use sidebar. */
  }

  function syncLegacyNav(progress) {
    // Keep classic sidebar module buttons in sync with viewing state without removing them
    document.querySelectorAll('.nav[data-page]').forEach(btn => {
      const page = btn.dataset.page;
      const step = progress.steps.find(s => s.page === page);
      btn.classList.toggle('journey-nav-done', !!(step && step.status === 'completed'));
      btn.classList.toggle('journey-nav-optional', !!(step && (step.status === 'optional' || step.status === 'locked')));
    });
  }

  /** Sidebar header: the active case (company · direction), or the corridor when there is none yet. */
  function renderSidebarCase() {
    const node = document.getElementById('sidebarCase');
    if (!node) return;
    const c = activeCaseSafe();
    const code = x => (x === 'Germany' ? 'DE' : x === 'Indonesia' ? 'ID' : '');
    const dir = c && code(c.originCountry) && code(c.targetCountry) ? `${code(c.originCountry)} → ${code(c.targetCountry)}` : '';
    node.textContent = c && c.companyName ? [c.companyName, dir].filter(Boolean).join(' · ') : tt('side_corridor');
    node.title = node.textContent;
  }

  function renderJourneyGuide() {
    const progress = buildProgress();
    renderSidebarCase();
    renderDesktop(progress);
    renderHeroNext(progress);
    renderMobile();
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
    // A new visitor gets the landing page first (landing.js); its buttons open Setup.
    if (incompleteOnboarding && typeof window.openLanding === 'function') return;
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
