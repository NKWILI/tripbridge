/* Resource library: every official portal TripBridge points to, on one page.
 * Reads the same data the journey steps used to list inline (trade-data.js,
 * market-data.js, case-engine.js); no URL is retyped here. A link that appears
 * in several groups is shown once, in the first group, with every step that uses it. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = (k, v) => (typeof window.t === 'function' ? window.t(k, v) : k);

  const normUrl = u => String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

  function collect() {
    const TD = window.TBTradeData || {};
    const MD = window.TBMarketData || {};
    const TB = window.TBCase || {};
    const c = typeof window.ensureCase === 'function' ? window.ensureCase() : {};
    const dest = (c && c.targetCountry) || 'Indonesia';

    const groups = [
      { id: 'tariffs', step: 'trade', items: TD.classificationLinks ? TD.classificationLinks(dest) : [] },
      { id: 'cepa', step: 'trade', items: (TD.CEPA && TD.CEPA.sources) || [] },
      { id: 'market', step: 'market', items: Object.values(MD.OFFICIAL || {}).filter(s => s && s.url && s.status === 'verified') },
      {
        id: 'company', step: 'readiness',
        items: TB.registerCheckLinks
          ? ['handelsregister', 'vat_id', 'eori', 'nib_kbli', 'api_u'].flatMap(id => TB.registerCheckLinks(id))
            .map(l => ({ name: l.label, url: l.url, hintKey: l.hintKey }))
          : []
      },
      {
        id: 'travel', step: 'itinerary',
        items: TB.travelDocGuidance
          ? [['Germany', 'Indonesia'], ['Indonesia', 'Germany']].flatMap(([a, b]) => TB.travelDocGuidance(a, b).sources || [])
          : []
      }
    ];

    const seen = new Map();
    groups.forEach(g => {
      g.links = [];
      g.items.forEach(s => {
        if (!s || !s.url) return;
        const key = normUrl(s.url);
        const known = seen.get(key);
        if (known) { known.steps.add(g.step); if (!known.hintKey && s.hintKey) known.hintKey = s.hintKey; return; }
        const link = { name: s.name || host(s.url), url: s.url, hintKey: s.hintKey || '', steps: new Set([g.step]) };
        seen.set(key, link);
        g.links.push(link);
      });
    });
    return groups.filter(g => g.links.length);
  }

  window.renderResources = function () {
    const node = document.getElementById('resourcesWorkspace');
    if (!node) return;
    const groups = collect();
    node.innerHTML = `<p class="res-note">${esc(tr('res_note'))}</p>
      ${groups.map(g => `<section class="res-group" aria-labelledby="res-g-${g.id}">
        <div class="res-group-head">
          <h2 id="res-g-${g.id}">${esc(tr('res_g_' + g.id))}</h2>
          <span class="res-count">${g.links.length}</span>
        </div>
        <p class="res-group-desc">${esc(tr('res_g_' + g.id + '_d'))}</p>
        <ul class="res-list">${g.links.map(l => `<li>
          <a class="res-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
            <span class="res-link-main">
              <strong>${esc(l.name)}</strong>
              <span class="res-host">${esc(host(l.url))}</span>
              ${l.hintKey ? `<span class="res-hint">${esc(tr(l.hintKey))}</span>` : ''}
            </span>
            <span class="res-used">${esc(tr('res_used_in'))}: ${[...l.steps].map(s => esc(tr('nav_' + s))).join(', ')}</span>
            <svg class="res-ext" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3h7v7M13 3 5 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span class="sr-only">${esc(tr('res_new_tab'))}</span>
          </a>
          ${typeof window.tbResourceLessonLink === 'function' ? window.tbResourceLessonLink(l.url) : ''}
        </li>`).join('')}</ul>
      </section>`).join('')}`;
  };

  const prevGo = window.go;
  if (typeof prevGo === 'function') {
    window.go = function (p) {
      const out = prevGo.apply(this, arguments);
      if (p === 'resources') window.renderResources();
      return out;
    };
  }
  window.renderResources();
})();
