/* TripBridge cultural presentation + visual themes.
 * Same facts and features — different information organization, guidance density, and UI warmth.
 * Default profile follows Company Setup home country (Indonesia → Guided/warmer, Germany → Compact/cooler).
 * Sets data-culture=de|id for CSS theme tokens. Presentation control remains a manual override.
 */
(function (global) {
  const STORAGE_KEY = 'tripbridge-presentation-profile';
  const PROFILES = {
    de_compact: {
      id: 'de_compact',
      labelKey: 'pres_de_label',
      hintKey: 'pres_de_hint',
      guided: false,
      evidenceFirst: true,
      expandByDefault: false,
      journeyDescMode: 'compact'
    },
    id_guided: {
      id: 'id_guided',
      labelKey: 'pres_id_label',
      hintKey: 'pres_id_hint',
      guided: true,
      evidenceFirst: false,
      expandByDefault: true,
      journeyDescMode: 'guided'
    }
  };

  function normalizeProfile(id) {
    if (id === 'de_compact' || id === 'id_guided') return id;
    if (id === 'germany' || id === 'de' || id === 'compact') return 'de_compact';
    if (id === 'indonesia' || id === 'id' || id === 'guided') return 'id_guided';
    return null;
  }

  function readStoredProfile() {
    try {
      const fromState = global.state && normalizeProfile(global.state.presentationProfile);
      if (fromState) return fromState;
      return normalizeProfile(localStorage.getItem(STORAGE_KEY));
    } catch (e) {
      return null;
    }
  }

  function currentProfileId() {
    return readStoredProfile() || 'de_compact';
  }

  function currentProfile() {
    return PROFILES[currentProfileId()] || PROFILES.de_compact;
  }

  function isGuided() {
    return !!currentProfile().guided;
  }

  function isCompact() {
    return !isGuided();
  }

  /** Map Company Setup home country / role → presentation profile. */
  function suggestProfileForHomeCountry(countryOrRole) {
    const v = String(countryOrRole || '').trim().toLowerCase();
    if (v === 'indonesia' || v === 'indonesian' || v === 'id') return 'id_guided';
    if (v === 'germany' || v === 'german' || v === 'de') return 'de_compact';
    return null;
  }

  function suggestProfileForLang(lang) {
    // Fallback only when home country is unknown
    if (lang === 'de') return 'de_compact';
    if (lang === 'id') return 'id_guided';
    return null;
  }

  // An explicit view chosen by the user (top-bar toggle, Cultural Intelligence page) wins over
  // the home-country default until it is cleared — switching back, or setup with another country.
  const OVERRIDE_KEY = 'tripbridge-view-override';

  function readViewOverride() {
    const fromState = global.state && normalizeProfile(global.state.presentationOverride);
    if (fromState) return fromState;
    try { return normalizeProfile(localStorage.getItem(OVERRIDE_KEY)); } catch (e) { return null; }
  }

  function setViewOverride(profileId, opts = {}) {
    const id = normalizeProfile(profileId);
    if (!id) return currentProfileId();
    if (global.state) global.state.presentationOverride = id;
    try { localStorage.setItem(OVERRIDE_KEY, id); } catch (e) {}
    return setPresentationProfile(id, opts);
  }

  function clearViewOverride() {
    if (global.state) delete global.state.presentationOverride;
    try { localStorage.removeItem(OVERRIDE_KEY); } catch (e) {}
  }

  /** Apply Guided/Compact from home country, unless the user chose a view explicitly. */
  function syncPresentationFromHomeCountry(countryOrRole, opts = {}) {
    const override = readViewOverride();
    if (override) {
      if (currentProfileId() !== override) return setPresentationProfile(override, { ...opts, silent: true });
      applyProfileToDom(override);
      return override;
    }
    const id = suggestProfileForHomeCountry(countryOrRole);
    if (!id) return null;
    if (currentProfileId() === id && !opts.force) {
      applyProfileToDom(id);
      return id;
    }
    return setPresentationProfile(id, { ...opts, fromHomeCountry: true });
  }

  function cultureFromProfile(profileId) {
    const id = normalizeProfile(profileId) || currentProfileId();
    return id === 'id_guided' ? 'id' : 'de';
  }

  function applyProfileToDom(profileId) {
    const id = normalizeProfile(profileId) || currentProfileId();
    const root = document.documentElement;
    if (!root) return id;
    const culture = cultureFromProfile(id);
    root.setAttribute('data-presentation', id);
    root.setAttribute('data-culture', culture);
    root.classList.toggle('profile-de-compact', id === 'de_compact');
    root.classList.toggle('profile-id-guided', id === 'id_guided');
    document.body && document.body.setAttribute('data-culture', culture);
    document.querySelectorAll('[data-pres-option]').forEach(el => {
      const active = el.getAttribute('data-pres-option') === id;
      el.classList.toggle('active', active);
      el.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const select = document.getElementById('presentationSelect');
    if (select && select.value !== id) select.value = id;
    return id;
  }

  function setPresentationProfile(profileId, opts = {}) {
    const id = normalizeProfile(profileId) || 'de_compact';
    if (global.state) {
      global.state.presentationProfile = id;
      if (!opts.suggestedOnly) global.state.presentationProfileChosen = true;
    }
    try { localStorage.setItem(STORAGE_KEY, id); } catch (e) {}
    applyProfileToDom(id);
    if (typeof global.persist === 'function' && !opts.skipPersist) {
      try { global.persist(); } catch (e) {}
    }
    if (!opts.silent) {
      if (typeof global.renderJourneyGuide === 'function') global.renderJourneyGuide();
      // Re-render active workspace without changing module/case data
      const page = global.currentPage;
      if (typeof global.render === 'function') global.render();
      if (page === 'trade' && typeof global.renderChecks === 'function') global.renderChecks();
      if (page === 'meetings' && typeof global.renderComms === 'function') global.renderComms();
      if (page === 'readiness' && typeof global.renderPartnerReadiness === 'function') global.renderPartnerReadiness();
      if (page === 'followup' && typeof global.renderFollowUp === 'function') global.renderFollowUp();
      if (page === 'itinerary' && typeof global.renderTripPlanning === 'function') global.renderTripPlanning();
      if (page === 'company' && typeof global.renderCompanyProfile === 'function') global.renderCompanyProfile();
      if (typeof global.renderCulture === 'function') global.renderCulture();
    }
    return id;
  }

  function ensurePresentationProfile() {
    let id = null;
    // Prefer active case / role home country over language
    const caseCountry = global.state?.cases?.find?.(c => c.id === global.state.activeCaseId)?.originCountry
      || global.state?.cases?.[0]?.originCountry;
    const roleOrCountry = caseCountry
      || global.state?.role
      || global.state?.profile?.role;
    const fromHome = suggestProfileForHomeCountry(roleOrCountry);
    id = readViewOverride() || fromHome || null;
    if (!id) id = readStoredProfile();
    if (!id && global.state && !global.state.presentationProfileChosen) {
      id = suggestProfileForLang(global.state.lang);
    }
    id = id || 'de_compact';
    if (global.state) global.state.presentationProfile = id;
    applyProfileToDom(id);
    try { localStorage.setItem(STORAGE_KEY, id); } catch (e) {}
    return id;
  }

  function guidedBanner(html) {
    if (!isGuided() || !html) return '';
    return `<div class="pres-guided-banner notice mi-status-banner" role="note">${html}</div>`;
  }

  function nextActionCard(title, body) {
    if (!isGuided()) return '';
    return `<div class="pres-next-action" role="note">
      <div class="pres-next-kicker">${typeof global.t === 'function' ? global.t('pres_next_action') : 'Recommended next action'}</div>
      <strong>${title || ''}</strong>
      ${body ? `<p>${body}</p>` : ''}
    </div>`;
  }

  function profileHelpNote() {
    const p = currentProfile();
    const tt = typeof global.t === 'function' ? global.t : (k => k);
    return `<p class="pres-help mi-meta">${tt(p.hintKey)} ${tt('pres_disclaimer')}</p>`;
  }

  global.TBPresentation = {
    PROFILES,
    normalizeProfile,
    currentProfileId,
    currentProfile,
    cultureFromProfile,
    isGuided,
    isCompact,
    suggestProfileForHomeCountry,
    suggestProfileForLang,
    syncPresentationFromHomeCountry,
    setPresentationProfile,
    setViewOverride,
    clearViewOverride,
    readViewOverride,
    ensurePresentationProfile,
    applyProfileToDom,
    guidedBanner,
    nextActionCard,
    profileHelpNote
  };
  /** User-chosen view: persists across navigation and reloads; re-renders the current page. */
  global.setViewOverride = function (id) {
    const next = setViewOverride(id);
    if (typeof global.updatePresentationHint === 'function') global.updatePresentationHint();
    return next;
  };
  global.setPresentationProfile = function (id) {
    const next = setPresentationProfile(id);
    if (typeof global.updatePresentationHint === 'function') global.updatePresentationHint();
    return next;
  };
})(typeof window !== 'undefined' ? window : globalThis);
