/* TripBridge cultural presentation profiles.
 * Same facts and features — different information organization and guidance density.
 * Profiles are optional UX preferences, not nationality inference.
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

  function suggestProfileForLang(lang) {
    // Optional first-run suggestion only — never inferred from IP/company/location
    if (lang === 'de') return 'de_compact';
    if (lang === 'id') return 'id_guided';
    return null;
  }

  function applyProfileToDom(profileId) {
    const id = normalizeProfile(profileId) || currentProfileId();
    const root = document.documentElement;
    if (!root) return id;
    root.setAttribute('data-presentation', id);
    root.classList.toggle('profile-de-compact', id === 'de_compact');
    root.classList.toggle('profile-id-guided', id === 'id_guided');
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
    }
    return id;
  }

  function ensurePresentationProfile() {
    let id = readStoredProfile();
    if (!id && global.state && !global.state.presentationProfileChosen) {
      const suggested = suggestProfileForLang(global.state.lang);
      if (suggested) id = suggested;
    }
    id = id || 'de_compact';
    if (global.state) global.state.presentationProfile = id;
    applyProfileToDom(id);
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
    isGuided,
    isCompact,
    suggestProfileForLang,
    setPresentationProfile,
    ensurePresentationProfile,
    applyProfileToDom,
    guidedBanner,
    nextActionCard,
    profileHelpNote
  };
  global.setPresentationProfile = function (id) {
    const next = setPresentationProfile(id);
    if (typeof global.updatePresentationHint === 'function') global.updatePresentationHint();
    return next;
  };
})(typeof window !== 'undefined' ? window : globalThis);
