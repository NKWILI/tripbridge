/**
 * Landing page for first-time visitors (no Company Setup yet).
 * One page, two looks: German view (compact, "Ledger") and Indonesian view
 * (guided, "App tiles"). Same copy, same two choices; the markup order differs
 * per view so the reading order always matches what is shown.
 * Language and view switch independently. Nothing is stored here beyond what
 * setLang / setViewOverride already store.
 */
(function (global) {
  'use strict';

  const tt = (k, v) => (typeof global.t === 'function' ? global.t(k, v) : k);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LOGO = '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true"><rect x="3.5" y="9" width="10.5" height="14" rx="2.4" stroke="currentColor" stroke-width="2"/><rect x="18" y="9" width="10.5" height="14" rx="2.4" stroke="currentColor" stroke-width="2"/><path d="M14 16h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const ICONS = [
    '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    '<path d="M9 11l2 2 4-4M5 4h14v16H5z"/>',
    '<path d="M8 12h8M4 7h16v10H4zM12 7V4"/>'
  ];
  const icon = i => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[i]}</svg>`;
  // Same order as the top bar and Company Setup.
  const LANGS = ['en', 'id', 'de'];
  const VIEWS = [['id_guided', 'ID', 'view_id_full'], ['de_compact', 'DE', 'view_de_full']];
  const EXAMPLES = [['de_id', 'ob_demo_de_id'], ['id_de', 'ob_demo_id_de']];

  // Example direction the visitor picked; until then it follows the view as a first guess.
  let pickedExample = null;

  const landingEl = () => document.getElementById('landing');

  function isGuided() {
    return !!(global.TBPresentation && global.TBPresentation.isGuided());
  }

  function exampleDirection() {
    return pickedExample || (isGuided() ? 'id_de' : 'de_id');
  }

  function isLandingOpen() {
    const el = landingEl();
    return !!(el && !el.hidden);
  }

  function seg(labelId, label, buttonsHtml) {
    return `<div class="land-switch"><span id="${labelId}">${esc(label)}</span>
        <div class="land-seg" role="group" aria-labelledby="${labelId}">${buttonsHtml}</div></div>`;
  }

  function switches() {
    const lang = (global.state && global.state.lang) || 'en';
    const view = global.TBPresentation ? global.TBPresentation.currentProfileId() : 'de_compact';
    const langs = LANGS.map(code => `<button type="button" class="land-seg-btn" data-land-lang="${code}" aria-pressed="${lang === code}" onclick="landingSetLang('${code}')">${code.toUpperCase()}</button>`).join('');
    const views = VIEWS.map(([id, label, full]) => `<button type="button" class="land-seg-btn" data-land-view="${id}" aria-pressed="${view === id}" aria-label="${esc(tt(full))}" title="${esc(tt(full))}" onclick="landingSetView('${id}')">${label}</button>`).join('');
    return `<div class="land-switches">${seg('landLangLabel', tt('land_lang'), langs)}${seg('landViewLabel', tt('view_label'), views)}</div>`;
  }

  function brand() {
    return `<div class="land-brand"><span class="land-logo">${LOGO}</span>PartPakt</div>`;
  }

  function buttons() {
    return `<div class="land-ctas">
        <button type="button" class="land-cta land-cta-primary" data-landing-start onclick="landingStart()">${esc(tt('land_start'))} <span aria-hidden="true">→</span></button>
        <button type="button" class="land-cta land-cta-secondary" data-landing-example onclick="landingExample()">${esc(tt('land_example'))}</button>
      </div>`;
  }

  // Which fictional company the example button loads, then what is free and where data stays.
  function note() {
    const dir = exampleDirection();
    const draft = global.TBCase && global.TBCase.demoSetupDraft ? global.TBCase.demoSetupDraft(dir) : null;
    const routes = EXAMPLES.map(([id, key]) => `<button type="button" class="land-seg-btn" data-land-example="${id}" aria-pressed="${dir === id}" onclick="landingPickExample('${id}')">${esc(tt(key))}</button>`).join('');
    return `<div class="land-example">${seg('landExampleLabel', tt('land_example_pick'), routes)}
        <p class="land-example-note">${esc(tt('land_example_note', { company: draft ? draft.companyName : '' }))}</p></div>
      <p class="land-note">${esc(tt('land_note'))}</p>`;
  }

  function steps() {
    return `<ol class="land-steps" aria-label="${esc(tt('land_steps_label'))}">${[1, 2, 3].map(n => `
        <li class="land-step land-step-${n}">
          <span class="land-step-icon">${icon(n - 1)}</span>
          <span class="land-step-num">${String(n).padStart(2, '0')}</span>
          <span class="land-step-title">${esc(tt('land_s' + n))}</span>
          <span class="land-step-desc">${esc(tt('land_s' + n + '_d'))}</span>
        </li>`).join('')}
      </ol>`;
  }

  function headline() {
    return `<p class="land-eyebrow">${esc(tt('land_eyebrow'))}</p>
      <h1 id="landTitle" tabindex="-1">${esc(tt('land_title'))}</h1>
      <p class="land-lead">${esc(tt('land_lead'))}</p>`;
  }

  function footer() {
    return `<footer class="land-foot">${esc(tt('land_footer'))}</footer>`;
  }

  // German view: headline → choices → numbered steps (DE-1 "Ledger").
  function compactHtml() {
    return `<header class="land-top">${brand()}${switches()}</header>
      <div class="land-main">${headline()}${buttons()}${note()}${steps()}</div>${footer()}`;
  }

  // Indonesian view: coloured band → guide bubble + step tiles → choices (ID-2 "App tiles").
  function guidedHtml() {
    return `<div class="land-band"><div class="land-band-inner">
        <header class="land-top">${brand()}${switches()}</header>${headline()}</div></div>
      <div class="land-main">
        <div class="land-card">
          <p class="land-bubble"><span class="land-bubble-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg></span><span>${esc(tt('land_hello'))} ${esc(tt('land_guide'))}</span></p>
          ${steps()}
        </div>
        <div class="land-ctabar">${buttons()}</div>
        ${note()}
      </div>${footer()}`;
  }

  function renderLanding() {
    const el = landingEl();
    if (!el || el.hidden) return;
    const guided = isGuided();
    el.setAttribute('data-look', guided ? 'id' : 'de');
    el.innerHTML = guided ? guidedHtml() : compactHtml();
  }

  // The workspace behind stays out of reach (Tab, screen readers) while the landing page is open.
  function setWorkspaceInert(on) {
    document.querySelectorAll('body > .app').forEach(n => { n.inert = on; });
  }

  function openLanding() {
    const el = landingEl();
    if (!el) { if (typeof global.openOnboarding === 'function') global.openOnboarding(); return; }
    el.hidden = false;
    // Lock the page behind (html, not body: html has overflow-x:clip, so body overflow does not reach the viewport).
    document.documentElement.classList.add('landing-open');
    setWorkspaceInert(true);
    renderLanding();
    const title = document.getElementById('landTitle');
    if (title) title.focus({ preventScroll: true });
  }

  function closeLanding() {
    const el = landingEl();
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
    document.documentElement.classList.remove('landing-open');
    setWorkspaceInert(false);
  }

  // Re-render, then keep focus on the control that was pressed.
  function rerenderKeeping(selector) {
    renderLanding();
    const btn = document.querySelector(`#landing ${selector}`);
    if (btn) btn.focus();
  }

  global.landingSetLang = function (lang) {
    if (typeof global.setLang === 'function') global.setLang(lang);
    rerenderKeeping(`[data-land-lang="${lang}"]`);
  };

  global.landingSetView = function (id) {
    if (global.TBPresentation) global.TBPresentation.setViewOverride(id);
    rerenderKeeping(`[data-land-view="${id}"]`);
  };

  global.landingPickExample = function (dir) {
    if (!EXAMPLES.some(([id]) => id === dir)) return;
    pickedExample = dir;
    rerenderKeeping(`[data-land-example="${dir}"]`);
  };

  global.landingStart = function () {
    closeLanding();
    if (typeof global.openOnboarding === 'function') global.openOnboarding();
  };

  global.landingExample = function () {
    const dir = exampleDirection();
    closeLanding();
    if (typeof global.loadExampleCase === 'function') global.loadExampleCase(dir);
    else if (typeof global.openOnboarding === 'function') global.openOnboarding();
  };

  global.openLanding = openLanding;
  global.closeLanding = closeLanding;
  global.renderLanding = renderLanding;
  global.isLandingOpen = isLandingOpen;
})(window);
