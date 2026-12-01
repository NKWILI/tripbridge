/* TripBridge — Business Trip Planning (Leaflet map + case-scoped itinerary) */
(function () {
  let map = null;
  let markersLayer = null;
  /* UX: one job per page — 3 tabs (same on desktop + phone) */
  let activeTripTab = 'agenda';

  const DEMO_STARTS = {
    hotel_jakarta: { name: 'Demo hotel — Menteng, Jakarta (FICTIONAL pin)', lat: -6.1944, lng: 106.829, country: 'Indonesia' },
    airport_cgk: { name: 'Soekarno-Hatta area (demo pin)', lat: -6.1256, lng: 106.6559, country: 'Indonesia' },
    hotel_stuttgart: { name: 'Demo hotel — Stuttgart centre (FICTIONAL pin)', lat: 48.7784, lng: 9.1800, country: 'Germany' },
    airport_str: { name: 'Stuttgart airport area (demo pin)', lat: 48.6899, lng: 9.2219, country: 'Germany' },
    hotel_berlin: { name: 'Demo hotel — Berlin Mitte (FICTIONAL pin)', lat: 52.5200, lng: 13.4050, country: 'Germany' },
    airport_ber: { name: 'Berlin Brandenburg area (demo pin)', lat: 52.3667, lng: 13.5033, country: 'Germany' },
    // legacy keys
    hotel: { name: 'Demo hotel — Menteng, Jakarta (FICTIONAL pin)', lat: -6.1944, lng: 106.829, country: 'Indonesia' },
    airport: { name: 'Soekarno-Hatta area (demo pin)', lat: -6.1256, lng: 106.6559, country: 'Indonesia' }
  };

  const ACTIVITY_TYPES = [
    { id: 'factory_visit', labelKey: 'trip_act_factory' },
    { id: 'warehouse_visit', labelKey: 'trip_act_warehouse' },
    { id: 'distributor_meeting', labelKey: 'trip_act_distributor' },
    { id: 'networking', labelKey: 'trip_act_network' }
  ];

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c && window.TBCase) TBCase.ensureCaseShape(c);
    return c;
  }

  function resolvePartner(c) {
    const raw = c?.selectedPartners?.[0];
    if (raw == null) return null;
    return companies.find(x => x.id === raw || x.id === Number(raw) || String(x.id) === String(raw)) || null;
  }

  function productLabel(c) {
    if (window.TBCase) {
      const primary = TBCase.primaryCaseProduct(c);
      if (primary) return primary.customLabel || primary.label;
    }
    return c?.productDescription || '';
  }

  function partnershipLabel(c) {
    if (!c) return '';
    if (c.objective === 'find_manufacturer') return t('cm_label_mfr');
    if (c.objective === 'find_supplier') return t('cm_label_supplier');
    if (c.objective === 'find_buyers') return t('cm_label_buyer');
    return t('cm_label_distributor');
  }

  function eligibleMeetings(c) {
    return TBCase.tripEligibleMeetings(window.state.meetings || [], c?.id);
  }

  function meetingCompany(m) {
    return companies.find(x => x.id === m.companyId || x.id === Number(m.companyId));
  }

  function destinationFromMeetings(c, meetings) {
    const plan = c.tripPlan || TBCase.emptyTripPlan();
    if (plan.destinationCity && plan.destinationCountry) {
      return { city: plan.destinationCity, country: plan.destinationCountry };
    }
    const first = meetings[0] && meetingCompany(meetings[0]);
    if (first) return { city: first.city, country: first.country };
    const partner = resolvePartner(c);
    if (partner) return { city: partner.city, country: partner.country };
    return {
      city: c.targetCity && c.targetCity !== 'all' ? c.targetCity : (c.targetCountry === 'Germany' ? 'Stuttgart' : 'Jakarta'),
      country: c.targetCountry || 'Indonesia'
    };
  }

  function zoneForCountry(country) {
    return country === 'Germany' ? 'Europe/Berlin' : 'Asia/Jakarta';
  }

  function formatLocalTime(m, country) {
    const tz = m.timezone || zoneForCountry(country);
    if (m.zonesLabel) return m.zonesLabel;
    if (m.proposedAt) {
      try {
        const d = new Date(m.proposedUtc || m.proposedAt);
        if (!Number.isNaN(d.getTime())) {
          return new Intl.DateTimeFormat('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(d) + ` (${tz})`;
        }
      } catch (_) {}
    }
    return `${safe(m.date || '')} ${safe(m.time || '')} · ${tz}`;
  }

  function ensureTripPlan(c) {
    c.tripPlan = TBCase.normalizeTripPlan(c.tripPlan);
    return c.tripPlan;
  }

  function syncMeetingIds(c, meetings) {
    const plan = ensureTripPlan(c);
    const ids = meetings.map(m => m.id);
    plan.meetingIds = ids;
    // Drop itinerary links for meetings that are no longer eligible; keep historical notes elsewhere
    plan.activities = (plan.activities || []).filter(a => {
      if (a.source !== 'meeting') return true;
      return ids.includes(a.meetingId);
    });
    return plan;
  }

  function destroyMap() {
    if (map) {
      try { map.remove(); } catch (e) {}
      map = null;
      markersLayer = null;
    }
  }

  function startOptionsFor(country) {
    if (country === 'Germany') {
      return [
        { key: 'hotel_stuttgart', label: t('trip_start_hotel_stuttgart') },
        { key: 'airport_str', label: t('trip_start_airport_str') },
        { key: 'hotel_berlin', label: t('trip_start_hotel_berlin') },
        { key: 'airport_ber', label: t('trip_start_airport_ber') }
      ];
    }
    return [
      { key: 'hotel_jakarta', label: t('trip_start_hotel_jakarta') },
      { key: 'airport_cgk', label: t('trip_start_airport_cgk') }
    ];
  }

  function resolveStart(plan, country) {
    const opts = startOptionsFor(country);
    let key = plan.startKey;
    if (!DEMO_STARTS[key] || (DEMO_STARTS[key].country && DEMO_STARTS[key].country !== country && key !== 'hotel' && key !== 'airport')) {
      key = opts[0].key;
      plan.startKey = key;
    }
    if (key === 'hotel' && country === 'Germany') key = 'hotel_stuttgart';
    if (key === 'airport' && country === 'Germany') key = 'airport_str';
    return DEMO_STARTS[key] || DEMO_STARTS.hotel_jakarta;
  }

  window.setTripTab = function (id) {
    if (!['agenda', 'details', 'prep'].includes(id)) return;
    activeTripTab = id;
    renderTripPlanning();
  };

  window.toggleTripSection = function (id) {
    /* Back-compat: treat old accordion toggles as tab switches */
    setTripTab(id);
  };

  window.renderTripPlanning = function () {
    const c = ac();
    if (!c) return;
    const meetings = eligibleMeetings(c).slice().sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || ''))
    );
    const plan = syncMeetingIds(c, meetings);
    const partner = resolvePartner(c);
    const dest = destinationFromMeetings(c, meetings);
    plan.destinationCity = plan.destinationCity || dest.city;
    plan.destinationCountry = plan.destinationCountry || dest.country;
    if (!plan.purpose) {
      plan.purpose = t('trip_purpose_default', {
        product: productLabel(c) || 'automotive parts',
        partner: (partner?.name || '').replace(' (FICTIONAL)', '') || t('trip_partner_tbd')
      });
    }

    if (byId('tripPageTitle')) byId('tripPageTitle').textContent = t('itinerary_h1');
    if (byId('tripPageLead')) {
      byId('tripPageLead').textContent = meetings.length
        ? `${safe(c.companyName || t('mi_your_company'))} → ${safe(dest.city)}, ${safe(dest.country)}`
        : t('trip_empty_lead');
    }

    // No duplicate case-strip hero — context lives in the pagehead + slim action row
    const strip = byId('tripCaseStrip');
    if (strip) {
      if (!meetings.length) {
        strip.innerHTML = '';
      } else {
        const partnerName = safe((partner?.name || meetingCompany(meetings[0])?.name || '').replace(' (FICTIONAL)', ''));
        strip.innerHTML = `<div class="trip-context-bar">
          <div class="trip-context-main">
            <strong>${safe(dest.city)}, ${safe(dest.country)}</strong>
            <span class="muted"> · ${partnerName} · ${safe(productLabel(c))}</span>
          </div>
          <button type="button" class="btn small secondary" onclick="go('meetings')">${t('trip_open_comms')}</button>
        </div>`;
      }
    }

    const node = byId('tripWorkspace');
    if (!node) return;

    if (!meetings.length) {
      destroyMap();
      node.innerHTML = `<div class="empty pr-empty">
        <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${t('trip_empty_title')}</strong>
        ${t('trip_empty_body')}<br>
        <button class="btn" style="margin-top:14px" onclick="go('meetings')">${t('trip_open_comms')}</button>
      </div>`;
      return;
    }

    const tabs = [
      { id: 'agenda', label: t('trip_sec_agenda'), hint: t('trip_sec_agenda_hint') },
      { id: 'details', label: t('trip_sec_details'), hint: t('trip_sec_details_hint') },
      { id: 'prep', label: t('trip_sec_prep_combined'), hint: t('trip_sec_prep_hint') }
    ];
    if (!tabs.some(tab => tab.id === activeTripTab)) activeTripTab = 'agenda';

    const panels = {
      agenda: () => `
      ${renderItineraryHtml(c, meetings, plan, dest)}
      <div class="trip-map-block">
        <h4 class="trip-subhead">${t('trip_sec_map')}</h4>
        ${renderMapShellHtml(dest, plan)}
      </div>`,
      details: () => renderOverviewHtml(c, partner, dest, meetings, plan),
      prep: () => `
      ${renderPrepHtml(c, plan, dest)}
      <div class="trip-visit-block">
        <h4 class="trip-subhead">${t('trip_sec_visit')}</h4>
        ${renderVisitHtml(c, meetings, partner)}
      </div>`
    };

    const activePanel = (panels[activeTripTab] || panels.agenda)();

    node.innerHTML = `
      <div class="trip-tabs" role="tablist" aria-label="${t('itinerary_h1')}">
        ${tabs.map(tab => `
          <button type="button" class="trip-tab ${activeTripTab === tab.id ? 'active' : ''}"
            role="tab" id="trip-tab-${tab.id}" aria-selected="${activeTripTab === tab.id ? 'true' : 'false'}"
            aria-controls="trip-panel-${tab.id}" onclick="setTripTab('${tab.id}')">
            <strong>${tab.label}</strong>
            <small>${tab.hint}</small>
          </button>`).join('')}
      </div>
      <div class="card trip-tab-panel" role="tabpanel" id="trip-panel-${activeTripTab}" aria-labelledby="trip-tab-${activeTripTab}">
        ${activePanel}
      </div>
      <div class="trip-actions">
        <button class="btn" onclick="saveTripPlan()">${t('trip_save')}</button>
        <button class="btn outline" onclick="go('followup')">${t('trip_continue_followup')}</button>
        <p class="mi-meta">${t('trip_save_note')}</p>
      </div>`;

    // Keep legacy hidden fields in sync for any leftover listeners
    if (byId('tripCity')) byId('tripCity').value = dest.city;
    if (byId('tripDate') && plan.arrivalDate) byId('tripDate').value = plan.arrivalDate;
    if (byId('tripStart')) byId('tripStart').value = plan.startKey;

    if (activeTripTab === 'agenda') setTimeout(() => renderTripMap(), 40);
  };

  function renderOverviewHtml(c, partner, dest, meetings, plan) {
    const dates = [...new Set(meetings.map(m => m.date).filter(Boolean))].join(', ');
    return `<p class="muted" style="margin:0 0 12px;font-size:12px">${t('trip_overview_lead')}</p>
      <div class="insight" style="margin-bottom:12px">
        <strong>${safe(c.companyName || t('mi_your_company'))} → ${safe((partner?.name || meetingCompany(meetings[0])?.name || '').replace(' (FICTIONAL)', ''))}</strong>
        <div class="mi-meta" style="margin-top:6px">${safe(productLabel(c))} · ${safe(dest.city)}, ${safe(dest.country)} · ${safe(partnershipLabel(c))}</div>
        <div class="mi-meta">${t('trip_meeting_status')}: ${t('cm_meet_in_person')} · ${t('cm_meet_confirm').replace(' (demo)', '')} · ${safe(dates || '—')}</div>
      </div>
      <div class="formgroup"><label>${t('trip_purpose')}</label>
        <textarea id="tripPurpose" rows="2" onchange="updateTripField('purpose',this.value)">${safe(plan.purpose || '')}</textarea></div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_arrival')}</label>
          <input type="date" id="tripArrival" value="${safe(plan.arrivalDate || '')}" onchange="updateTripField('arrivalDate',this.value)"></div>
        <div class="formgroup"><label>${t('trip_departure')}</label>
          <input type="date" id="tripDeparture" value="${safe(plan.departureDate || '')}" onchange="updateTripField('departureDate',this.value)"></div>
      </div>
      <p class="mi-meta" style="margin:0">${t('trip_dates_note')}</p>`;
  }

  function locationLine(m, co) {
    const loc = (m.location || '').trim() || (co?.address || '').trim();
    if (loc) return safe(loc);
    return `<span class="tag amber">${t('trip_location_needed')}</span>`;
  }

  function renderItineraryHtml(c, meetings, plan, dest) {
    const manual = (plan.activities || []).filter(a => a.source === 'manual');
    const rows = meetings.map(m => {
      const co = meetingCompany(m);
      return {
        sort: `${m.date || ''}T${m.time || '00:00'}`,
        html: `<div class="trip-stop trip-stop-confirmed">
          <div class="split" style="gap:8px;align-items:flex-start">
            <div style="flex:1;min-width:0">
              <span class="badge">${t('trip_stop_confirmed')}</span>
              <strong style="display:block;margin-top:6px">${safe((co?.name || m.title || '').replace(' (FICTIONAL)', ''))}</strong>
              <div class="mi-meta">${formatLocalTime(m, dest.country)}</div>
              <div style="font-size:12px;margin-top:6px">${locationLine(m, co)}</div>
              ${co?.contactPerson ? `<div class="mi-meta">${t('trip_contact')}: ${safe(co.contactPerson)}</div>` : ''}
              <div style="font-size:12px;margin-top:6px">${safe(m.agenda || m.objective || m.title || '')}</div>
              ${!m.location && !(co?.address) ? `<div class="formgroup" style="margin-top:8px"><label>${t('cm_meet_location')}</label>
                <input value="" placeholder="${t('trip_location_ph')}" onchange="setMeetingLocation(${m.id},this.value)"></div>` : ''}
            </div>
            <div style="display:grid;gap:6px">
              <button class="btn small outline" onclick="go('meetings');setTimeout(()=>showCommsTab('prep'),40)">${t('trip_open_pack')}</button>
              <button class="btn small outline" onclick="openFactoryPrep(${m.id})">${t('trip_open_visit')}</button>
            </div>
          </div>
        </div>`
      };
    }).concat(manual.map(a => ({
      sort: `${a.date || ''}T${a.time || '00:00'}`,
      html: `<div class="trip-stop trip-stop-manual">
        <div class="split">
          <div>
            <span class="badge">${t('trip_stop_manual')}</span>
            <strong style="display:block;margin-top:6px">${safe(a.title || t(ACTIVITY_TYPES.find(x => x.id === a.type)?.labelKey || 'trip_act_factory'))}</strong>
            <div class="mi-meta">${safe(a.date || '')} ${safe(a.time || '')}</div>
            <div style="font-size:12px;margin-top:6px">${a.location ? safe(a.location) : `<span class="tag amber">${t('trip_location_needed')}</span>`}</div>
            ${a.notes ? `<div class="mi-meta">${safe(a.notes)}</div>` : ''}
          </div>
          <button class="btn small outline" onclick="removeTripActivity('${a.id}')">${t('remove')}</button>
        </div>
      </div>`
    }))).sort((a, b) => a.sort.localeCompare(b.sort));

    return `<p class="muted" style="margin:0 0 12px;font-size:12px">${t('trip_itinerary_lead')}</p>
      ${rows.length ? rows.map(r => r.html).join('') : `<div class="empty">${t('trip_itinerary_empty')}</div>`}
      <div class="trip-agenda-actions">
        <button type="button" class="btn small" onclick="openTripActivityModal()">${t('trip_add_activity')}</button>
        <button type="button" class="btn small outline" onclick="go('meetings');setTimeout(()=>showCommsTab('prep'),40)">${t('trip_edit_pack')}</button>
      </div>`;
  }

  function renderMapShellHtml(dest, plan) {
    const starts = startOptionsFor(dest.country);
    return `<p class="muted" style="margin:0 0 10px;font-size:12px">${t('trip_map_lead')}</p>
      <div class="formgroup trip-map-start"><label for="tripStartSelect">${t('trip_start_point')}</label>
        <select id="tripStartSelect" onchange="updateTripField('startKey',this.value)">
          ${starts.map(o => `<option value="${o.key}" ${plan.startKey === o.key ? 'selected' : ''}>${safe(o.label)}</option>`).join('')}
        </select></div>
      <div id="tripMap" class="trip-map" aria-label="Trip map"></div>
      <div id="tripStops"></div>
      <p class="mi-meta" style="margin:8px 0 0">${t('trip_map_note')} · ${safe(dest.city)}, ${safe(dest.country)}</p>`;
  }

  const DOC_THUMB_ICONS = {
    passport: '🛂', visa: '🛂', insurance: '🛡️', invitation: '✉️', entry_docs: '📁',
    flight: '✈️', airport_transfer: '🚕', local_transport: '🚌', between_meetings: '🗺️',
    hotel: '🏨', checkin: '📅', hotel_area: '📍', hotel_ref: '🧾',
    meeting_pack: '📒', presentation: '📊', catalogue: '📘', specs: '📄',
    samples: '📦', readiness_qs: '❓', commercial_points: '🤝'
  };

  function prepItemLabel(item) {
    const key = 'trip_item_' + item.id;
    const translated = t(key);
    return translated !== key ? translated : item.label;
  }

  function prepStatusClass(status) {
    if (status === 'prepared') return 'is-ready';
    if (status === 'needs_verification') return 'is-verify';
    if (status === 'not_applicable') return 'is-na';
    return '';
  }

  function prepStatusSelect(id, current) {
    const statuses = (typeof TBCase !== 'undefined' && TBCase.TRIP_PREP_STATUSES)
      ? TBCase.TRIP_PREP_STATUSES
      : ['not_started', 'prepared', 'needs_verification', 'not_applicable'];
    const cur = statuses.includes(current) ? current : 'not_started';
    return `<select class="tp-select" aria-label="${t('trip_sec_visit')}" onchange="setTravelPrepStatus('${safe(id)}', this.value)">
      ${statuses.map(s => `<option value="${s}"${s === cur ? ' selected' : ''}>${t('trip_prep_' + s)}</option>`).join('')}
    </select>`;
  }

  function renderDocCard(item, status) {
    const ready = status === 'prepared';
    const label = prepItemLabel(item);
    const icon = DOC_THUMB_ICONS[item.id] || '📄';
    const statusLbl = t('trip_prep_' + (status || 'not_started'));
    return `<article class="trip-doc-card ${prepStatusClass(status)}" data-prep-id="${item.id}">
      <div class="trip-doc-visual">
        <div class="trip-doc-thumb ${item.id}" data-icon="${icon}" aria-hidden="true"></div>
        <div class="trip-doc-meta">
          <strong>${safe(label)}</strong>
          <span class="trip-doc-hint">${t('trip_doc_card_hint')}</span>
          <span class="trip-doc-status">${safe(statusLbl)}</span>
        </div>
      </div>
      <div class="trip-doc-actions">
        <button type="button" class="trip-doc-check" aria-pressed="${ready ? 'true' : 'false'}"
          onclick="toggleTravelPrepReady('${item.id}')">
          <span class="box" aria-hidden="true">${ready ? '✓' : ''}</span>
          ${ready ? t('trip_doc_marked') : t('trip_doc_mark')}
        </button>
        <button type="button" class="trip-doc-more" onclick="toggleTripDocMenu(this)">${t('trip_doc_more')}</button>
        <div class="trip-doc-more-menu">
          <button type="button" onclick="setTravelPrepStatus('${item.id}','needs_verification')">${t('trip_prep_needs_verification')}</button>
          <button type="button" onclick="setTravelPrepStatus('${item.id}','not_applicable')">${t('trip_prep_not_applicable')}</button>
          <button type="button" onclick="setTravelPrepStatus('${item.id}','not_started')">${t('trip_prep_not_started')}</button>
        </div>
      </div>
    </article>`;
  }

  function renderPrepHtml(c, plan, dest) {
    const guidance = TBCase.travelDocGuidance(c.originCountry, dest.country || c.targetCountry);
    const groups = [
      { id: 'entry', title: t('trip_prep_entry') },
      { id: 'transport', title: t('trip_prep_transport') },
      { id: 'accommodation', title: t('trip_prep_accom') },
      { id: 'business', title: t('trip_prep_business') }
    ];
    const notes = plan.travelNotes || {};
    const items = TBCase.TRAVEL_PREP_ITEMS || [];
    const applicable = items.filter(i => (plan.travelPrep[i.id] || 'not_started') !== 'not_applicable');
    const prepared = applicable.filter(i => plan.travelPrep[i.id] === 'prepared').length;
    const total = applicable.length || items.length;
    const pct = total ? Math.round(prepared / total * 100) : 0;

    return `<div class="trip-wallet-progress" role="status" aria-live="polite">
        <div>
          <strong>${t('trip_wallet_progress', { a: prepared, b: total })}</strong>
          <div class="muted" style="font-size:12px;margin-top:2px">${t('trip_wallet_lead')}</div>
        </div>
        <div class="trip-wallet-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      </div>
      <div class="insight" style="margin-bottom:14px">
        <strong>${safe(guidance.title)}</strong>
        ${guidance.sources?.length ? `<p class="travel-doc-sources" style="margin:8px 0 0">${guidance.sources.map(s => `<a href="${safe(s.url)}" target="_blank" rel="noopener">${safe(s.name)}</a>`).join(' · ')}</p>` : ''}
      </div>
      ${groups.map(g => {
        const groupItems = items.filter(i => i.group === g.id);
        return `<div style="margin-bottom:8px">
          <h4 class="trip-subhead" style="margin:0 0 10px">${g.title}</h4>
          <div class="trip-wallet-grid">${groupItems.map(i => renderDocCard(i, plan.travelPrep[i.id] || 'not_started')).join('')}</div>
        </div>`;
      }).join('')}
      <h4 class="trip-subhead" style="margin:4px 0 10px">${t('trip_booking_notes')}</h4>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_flight')}</label><input value="${safe(notes.flights || '')}" onchange="updateTravelNote('flights',this.value)" placeholder="${t('trip_booking_ph')}"></div>
        <div class="formgroup"><label>${t('trip_item_airport_transfer')}</label><input value="${safe(notes.transfers || '')}" onchange="updateTravelNote('transfers',this.value)" placeholder="${t('trip_booking_ph')}"></div>
      </div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_hotel')}</label><input value="${safe(notes.hotel || '')}" onchange="updateTravelNote('hotel',this.value)" placeholder="${t('trip_booking_ph')}"></div>
        <div class="formgroup"><label>${t('trip_item_hotel_area')}</label><input value="${safe(notes.hotelArea || '')}" onchange="updateTravelNote('hotelArea',this.value)"></div>
      </div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_checkin')}</label>
          <input type="date" value="${safe(notes.checkIn || '')}" onchange="updateTravelNote('checkIn',this.value)"> /
          <input type="date" value="${safe(notes.checkOut || '')}" onchange="updateTravelNote('checkOut',this.value)"></div>
        <div class="formgroup"><label>${t('trip_item_hotel_ref')}</label><input value="${safe(notes.bookingRef || '')}" onchange="updateTravelNote('bookingRef',this.value)" placeholder="${t('trip_booking_ph')}"></div>
      </div>
      <p class="trip-wallet-foot">${safe(guidance.disclaimer || t('trip_prep_lead'))}</p>`;
  }

  function renderVisitHtml(c, meetings, partner) {
    const focus = meetings[0] ? meetingCompany(meetings[0]) : partner;
    if (!focus) return `<div class="empty">${t('trip_visit_empty')}</div>`;
    const catalog = TBCase.visitChecklistCatalog(focus.type);
    const key = String(focus.id);
    const plan = ensureTripPlan(c);
    if (!plan.visitChecklists[key]) plan.visitChecklists[key] = { items: {}, notes: '', followUps: '' };
    const vc = plan.visitChecklists[key];
    const roleLabel = /manufactur|supplier|technology/i.test(focus.type || '')
      ? t('trip_visit_mfr')
      : t('trip_visit_dist');
    return `<p class="muted" style="margin:0 0 8px;font-size:12px">${t('trip_visit_lead')}</p>
      <div class="insight" style="margin-bottom:12px"><strong>${safe(focus.name.replace(' (FICTIONAL)', ''))}</strong>
        <div class="mi-meta">${safe(focus.type)} · ${roleLabel} · <span class="demo-tag">${t('pd_fictional')}</span></div></div>
      ${catalog.map(item => `<div class="listrow" style="padding:8px 0;align-items:center">
        <div><strong style="font-size:13px">${safe(t('trip_visit_' + item.id) !== 'trip_visit_' + item.id ? t('trip_visit_' + item.id) : item.label)}</strong></div>
        ${prepStatusSelect('visit:' + key + ':' + item.id, vc.items[item.id] || 'not_started')}
      </div>`).join('')}
      <div class="formgroup" style="margin-top:12px"><label>${t('trip_visit_notes')}</label>
        <textarea rows="3" onchange="updateVisitField('${key}','notes',this.value)">${safe(vc.notes || '')}</textarea></div>
      <div class="formgroup"><label>${t('trip_visit_followups')}</label>
        <textarea rows="2" onchange="updateVisitField('${key}','followUps',this.value)">${safe(vc.followUps || '')}</textarea></div>
      <button class="btn small outline" onclick="openFactoryPrep(${meetings[0]?.id || 'null'})">${t('trip_open_visit')}</button>`;
  }

  window.updateTripField = function (field, value) {
    const c = ac();
    const plan = ensureTripPlan(c);
    if (['arrivalDate', 'departureDate', 'accommodationNotes', 'tripNotes', 'purpose', 'startKey', 'destinationCity', 'destinationCountry'].includes(field)) {
      plan[field] = String(value || '').slice(0, field.includes('Date') ? 20 : 2000);
    }
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    if (field === 'startKey' && activeTripTab === 'agenda') renderTripMap();
  };

  window.setMeetingLocation = function (meetingId, value) {
    const m = (window.state.meetings || []).find(x => x.id === meetingId);
    if (!m) return;
    m.location = String(value || '').slice(0, 300);
    persist();
    renderTripPlanning();
  };

  window.openTripActivityModal = function () {
    const back = byId('tripActBack');
    if (!back) return;
    const heading = byId('tripActTitleHeading');
    const lead = byId('tripActLead');
    if (heading) heading.textContent = t('trip_add_activity');
    if (lead) lead.textContent = t('trip_manual_note');
    const typeSel = byId('tripActType');
    if (typeSel) {
      typeSel.innerHTML = ACTIVITY_TYPES.map(a => `<option value="${a.id}">${t(a.labelKey)}</option>`).join('');
    }
    const labels = back.querySelectorAll('.formgroup label');
    if (labels[0]) labels[0].textContent = t('trip_activity_type');
    if (labels[1]) labels[1].textContent = t('trip_activity_title');
    if (labels[2]) labels[2].textContent = t('proposed_date');
    if (labels[3]) labels[3].textContent = t('time');
    if (labels[4]) labels[4].textContent = t('cm_meet_location');
    if (labels[5]) labels[5].textContent = t('trip_notes');
    if (byId('tripActTitle')) {
      byId('tripActTitle').value = '';
      byId('tripActTitle').placeholder = t('trip_activity_title_ph');
    }
    if (byId('tripActDate')) {
      byId('tripActDate').value = '';
      byId('tripActDate').min = new Date().toISOString().slice(0, 10);
    }
    if (byId('tripActTime')) byId('tripActTime').value = '10:00';
    if (byId('tripActLoc')) {
      byId('tripActLoc').value = '';
      byId('tripActLoc').placeholder = t('trip_location_ph');
    }
    if (byId('tripActNotes')) byId('tripActNotes').value = '';
    if (byId('tripActCancel')) byId('tripActCancel').textContent = t('cancel');
    if (byId('tripActSubmit')) byId('tripActSubmit').textContent = t('trip_add_activity_btn');
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
  };

  window.closeTripActivityModal = function () {
    const back = byId('tripActBack');
    if (!back) return;
    back.classList.remove('show');
    back.setAttribute('aria-hidden', 'true');
  };

  window.addTripActivity = function () {
    const c = ac();
    const plan = ensureTripPlan(c);
    const type = byId('tripActType')?.value || 'factory_visit';
    const title = (byId('tripActTitle')?.value || '').trim() || t(ACTIVITY_TYPES.find(a => a.id === type)?.labelKey || 'trip_act_factory');
    const date = byId('tripActDate')?.value || '';
    if (!date) { toast(t('toast_trip_act_date')); return; }
    plan.activities.push({
      id: 'act-' + Date.now().toString(36),
      source: 'manual',
      type,
      title,
      date,
      time: byId('tripActTime')?.value || '',
      location: (byId('tripActLoc')?.value || '').trim(),
      notes: (byId('tripActNotes')?.value || '').trim().slice(0, 1000),
      lat: null,
      lng: null
    });
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    closeTripActivityModal();
    toast(t('toast_trip_act_added'));
    renderTripPlanning();
  };

  window.removeTripActivity = function (id) {
    const c = ac();
    const plan = ensureTripPlan(c);
    plan.activities = (plan.activities || []).filter(a => a.id !== id);
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    renderTripPlanning();
  };

  window.toggleTripDocMenu = function (btn) {
    const card = btn?.closest?.('.trip-doc-card');
    if (!card) return;
    const open = card.classList.toggle('menu-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  window.toggleTravelPrepReady = function (itemId) {
    const c = ac();
    const plan = ensureTripPlan(c);
    const cur = plan.travelPrep[itemId] || 'not_started';
    setTravelPrepStatus(itemId, cur === 'prepared' ? 'not_started' : 'prepared');
  };

  window.setTravelPrepStatus = function (rawId, status) {
    if (!TBCase.TRIP_PREP_STATUSES.includes(status)) return;
    const c = ac();
    const plan = ensureTripPlan(c);
    if (String(rawId).startsWith('visit:')) {
      const parts = String(rawId).split(':');
      const partnerId = parts[1];
      const itemId = parts.slice(2).join(':');
      if (!plan.visitChecklists[partnerId]) plan.visitChecklists[partnerId] = { items: {}, notes: '', followUps: '' };
      plan.visitChecklists[partnerId].items[itemId] = status;
    } else {
      plan.travelPrep[rawId] = status;
    }
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    if (typeof currentPage !== 'undefined' && currentPage === 'itinerary') renderTripPlanning();
  };

  window.updateTravelNote = function (field, value) {
    const c = ac();
    const plan = ensureTripPlan(c);
    plan.travelNotes = plan.travelNotes || {};
    plan.travelNotes[field] = String(value || '').slice(0, 500);
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
  };

  window.updateVisitField = function (partnerId, field, value) {
    const c = ac();
    const plan = ensureTripPlan(c);
    if (!plan.visitChecklists[partnerId]) plan.visitChecklists[partnerId] = { items: {}, notes: '', followUps: '' };
    plan.visitChecklists[partnerId][field] = String(value || '').slice(0, 2000);
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
  };

  window.saveTripPlan = function () {
    const c = ac();
    const plan = ensureTripPlan(c);
    // Pull latest overview fields if present
    ['purpose', 'arrivalDate', 'departureDate', 'accommodationNotes', 'tripNotes'].forEach(f => {
      const el = byId(f === 'purpose' ? 'tripPurpose'
        : f === 'arrivalDate' ? 'tripArrival'
          : f === 'departureDate' ? 'tripDeparture'
            : f === 'accommodationNotes' ? 'tripAccom' : 'tripNotes');
      if (el) plan[f] = el.value || '';
    });
    if (byId('tripStartSelect')) plan.startKey = byId('tripStartSelect').value;
    const meetings = eligibleMeetings(c);
    plan.meetingIds = meetings.map(m => m.id);
    plan.generated = meetings.length > 0;
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    toast(t('toast_trip_saved'));
    renderTripPlanning();
  };

  window.makeTrip = function () { saveTripPlan(); };

  window.renderTripMap = function () {
    const c = ac();
    if (!c) return;
    const meetings = eligibleMeetings(c);
    const plan = ensureTripPlan(c);
    const dest = destinationFromMeetings(c, meetings);
    const start = resolveStart(plan, dest.country);
    const stopsNode = byId('tripStops');
    const manual = (plan.activities || []).filter(a => a.source === 'manual' && a.lat != null && a.lng != null);

    if (stopsNode) {
      const stopHtml = meetings.map(m => {
        const co = meetingCompany(m);
        const lat = co?.lat, lng = co?.lng;
        const hasCoords = lat != null && lng != null;
        const dir = hasCoords
          ? `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${lat},${lng}`
          : '';
        const loc = m.location || co?.address || '';
        return `<div class="trip-stop trip-stop-confirmed">
          <strong>${safe((co?.name || 'Partner').replace(' (FICTIONAL)', ''))}</strong>
          <div class="muted" style="font-size:12px">${loc ? safe(loc) : t('trip_location_needed')} · ${safe(m.date)} ${safe(m.time || '')}</div>
          <div class="mi-meta">${hasCoords ? t('trip_map_fictional_pin') : t('trip_map_no_coords')}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            ${dir ? `<a class="btn small" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>` : ''}
            <button class="btn small outline" onclick="openFactoryPrep(${m.id})">${t('trip_open_visit')}</button>
          </div>
        </div>`;
      }).join('');
      const manualHtml = (plan.activities || []).filter(a => a.source === 'manual').map(a =>
        `<div class="trip-stop trip-stop-manual"><strong>${safe(a.title)}</strong>
          <div class="muted" style="font-size:12px">${a.location ? safe(a.location) : t('trip_location_needed')} · ${safe(a.date)} ${safe(a.time || '')}</div>
          <div class="mi-meta">${t('trip_stop_manual')} — ${a.lat != null ? t('trip_map_fictional_pin') : t('trip_map_no_coords')}</div>
        </div>`
      ).join('');
      stopsNode.innerHTML = (stopHtml + manualHtml) || `<p class="muted" style="font-size:12px">${t('trip_map_no_stops')}</p>`;
    }

    const mapEl = byId('tripMap');
    if (!mapEl) return;
    if (typeof L === 'undefined') {
      mapEl.innerHTML = `<div class="empty" style="padding:24px">${t('trip_map_unavailable')}</div>`;
      return;
    }

    destroyMap();
    mapEl.innerHTML = '';
    try {
      map = L.map(mapEl).setView([start.lat, start.lng], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      markersLayer = L.layerGroup().addTo(map);
      const bounds = [];
      L.circleMarker([start.lat, start.lng], { radius: 8, color: '#2f7a81', fillColor: '#7dd3c7', fillOpacity: 0.9 })
        .addTo(markersLayer).bindPopup(safe(start.name) + '<br><em>' + t('trip_map_demo_start') + '</em>');
      bounds.push([start.lat, start.lng]);

      meetings.forEach(m => {
        const co = meetingCompany(m);
        if (co?.lat == null || co?.lng == null) return;
        L.marker([co.lat, co.lng]).addTo(markersLayer)
          .bindPopup(`<strong>${safe(co.name)}</strong><br>${safe(m.location || co.address || '')}<br><em>${t('trip_map_fictional_pin')}</em><br>${t('trip_stop_confirmed')}`);
        bounds.push([co.lat, co.lng]);
      });

      manual.forEach(a => {
        L.circleMarker([a.lat, a.lng], { radius: 7, color: '#a66b22', fillColor: '#f0c674', fillOpacity: 0.9 })
          .addTo(markersLayer)
          .bindPopup(`<strong>${safe(a.title)}</strong><br>${safe(a.location || '')}<br><em>${t('trip_stop_manual')}</em>`);
        bounds.push([a.lat, a.lng]);
      });

      if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28] });
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 120);
    } catch (e) {
      mapEl.innerHTML = `<div class="empty" style="padding:24px">${t('trip_map_failed')}</div>`;
    }
  };

  // Alias used by go('itinerary')
  window.renderTripPlanningPage = window.renderTripPlanning;
})();
