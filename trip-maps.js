/* TripBridge — Business Trip Planning (Leaflet map + case-scoped itinerary) */
(function () {
  let map = null;
  let markersLayer = null;
  /* UX: one job per page — 3 tabs (same on desktop + phone) */
  let activeTripTab = 'agenda';
  let focusedStopId = null; /* meeting id or manual:<id> — shared list+map focus */
  let mapMarkerByStop = {};
  let pendingScrollToMap = false;
  let nearbyCategory = 'stay'; /* stay | dining | after */
  let highlightedNearbyId = null;
  let prepGroupOpen = null;
  let prepFilter = 'all';
  let prepShowOptional = {};

  const PREP_REQUIRED = {
    passport: 1, visa: 1, flight: 1, hotel: 1, meeting_pack: 1, checkin: 1,
    confirm_address: 1, confirm_host: 1, confirm_time: 1
  };
  const PREP_IF_APPLICABLE = {
    invitation: 1, entry_docs: 1, nda: 1, readiness_qs: 1, insurance: 1
  };
  const PREP_BLOCKER_ORDER = [
    'passport', 'visa', 'meeting_pack', 'flight', 'hotel', 'checkin',
    'confirm_address', 'confirm_host', 'confirm_time'
  ];

  const DEMO_STARTS = {
    hotel_jakarta: { name: 'Hotel — Menteng, Jakarta', lat: -6.1944, lng: 106.829, country: 'Indonesia' },
    airport_cgk: { name: 'Soekarno-Hatta area', lat: -6.1256, lng: 106.6559, country: 'Indonesia' },
    hotel_stuttgart: { name: 'Hotel — Stuttgart centre', lat: 48.7784, lng: 9.1800, country: 'Germany' },
    airport_str: { name: 'Stuttgart airport area', lat: 48.6899, lng: 9.2219, country: 'Germany' },
    hotel_berlin: { name: 'Hotel — Berlin Mitte', lat: 52.5200, lng: 13.4050, country: 'Germany' },
    airport_ber: { name: 'Berlin Brandenburg area', lat: 52.3667, lng: 13.5033, country: 'Germany' },
    // legacy keys
    hotel: { name: 'Hotel — Menteng, Jakarta', lat: -6.1944, lng: 106.829, country: 'Indonesia' },
    airport: { name: 'Soekarno-Hatta area', lat: -6.1256, lng: 106.6559, country: 'Indonesia' }
  };

  const ACTIVITY_TYPES = [
    { id: 'factory_visit', labelKey: 'trip_act_factory' },
    { id: 'warehouse_visit', labelKey: 'trip_act_warehouse' },
    { id: 'distributor_meeting', labelKey: 'trip_act_distributor' },
    { id: 'networking', labelKey: 'trip_act_network' },
    { id: 'lodging', labelKey: 'trip_act_lodging' },
    { id: 'dining', labelKey: 'trip_act_dining' },
    { id: 'leisure', labelKey: 'trip_act_leisure' }
  ];

  /* Demo photos (Unsplash) — illustrative only, not real venue inventory */
  const NEARBY_IMAGES = {
    stay: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=640&q=60'
    ],
    dining: [
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1550968809-b6a0a3a2df1b?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?auto=format&fit=crop&w=640&q=60'
    ],
    after: [
      'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1477959858617-67f85b6b741c?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=640&q=60',
      'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=640&q=60'
    ]
  };

  /* Curated FICTIONAL demo pins — planning prompts, not live inventory */
  const NEARBY_DEMO = {
    Indonesia: {
      Jakarta: {
        stay: [
          { id: 'id-jkt-stay-1', name: 'Menteng Business Stay (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: -6.1965, lng: 106.8325, area: 'Menteng' },
          { id: 'id-jkt-stay-2', name: 'Sudirman Corridor Hotel (demo)', reasonKey: 'trip_near_reason_transit', lat: -6.2088, lng: 106.8175, area: 'Sudirman' },
          { id: 'id-jkt-stay-3', name: 'Kuningan Quiet Stay (demo)', reasonKey: 'trip_near_reason_quiet', lat: -6.2297, lng: 106.8295, area: 'Kuningan' }
        ],
        dining: [
          { id: 'id-jkt-dine-1', name: 'Sudirman Client Dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: -6.2146, lng: 106.8188, area: 'Sudirman' },
          { id: 'id-jkt-dine-2', name: 'Menteng Business Lunch (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: -6.1902, lng: 106.8310, area: 'Menteng' },
          { id: 'id-jkt-dine-3', name: 'SCBD Quiet Table (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: -6.2250, lng: 106.8095, area: 'SCBD' }
        ],
        after: [
          { id: 'id-jkt-after-1', name: 'National Museum stroll (demo)', reasonKey: 'trip_near_reason_short_walk', lat: -6.1760, lng: 106.8220, area: 'Central Jakarta' },
          { id: 'id-jkt-after-2', name: 'Hotel lounge wind-down (demo)', reasonKey: 'trip_near_reason_after_hours', lat: -6.1950, lng: 106.8300, area: 'Menteng' },
          { id: 'id-jkt-after-3', name: 'Ancol evening area (demo)', reasonKey: 'trip_near_reason_local_context', lat: -6.1255, lng: 106.8330, area: 'North Jakarta' }
        ]
      },
      Bekasi: {
        stay: [
          { id: 'id-bks-stay-1', name: 'Bekasi Industrial Park Hotel (demo)', reasonKey: 'trip_near_reason_near_plant', lat: -6.2385, lng: 106.9920, area: 'Bekasi' },
          { id: 'id-bks-stay-2', name: 'Cikarang Overnight Stay (demo)', reasonKey: 'trip_near_reason_early_start', lat: -6.3120, lng: 107.1500, area: 'Cikarang' },
          { id: 'id-bks-stay-3', name: 'Jakarta East Gateway Hotel (demo)', reasonKey: 'trip_near_reason_between_city_plant', lat: -6.2140, lng: 106.9450, area: 'East Jakarta' }
        ],
        dining: [
          { id: 'id-bks-dine-1', name: 'Bekasi Business Canteen Area (demo)', reasonKey: 'trip_near_reason_near_plant', lat: -6.2410, lng: 106.9950, area: 'Bekasi' },
          { id: 'id-bks-dine-2', name: 'Simple Host Lunch Spot (demo)', reasonKey: 'trip_near_reason_host_area', lat: -6.2360, lng: 106.9880, area: 'Bekasi' },
          { id: 'id-bks-dine-3', name: 'Return-to-city Dinner (demo)', reasonKey: 'trip_near_reason_after_visit', lat: -6.2100, lng: 106.9000, area: 'East Jakarta' }
        ],
        after: [
          { id: 'id-bks-after-1', name: 'Hotel rest buffer (demo)', reasonKey: 'trip_near_reason_after_hours', lat: -6.2385, lng: 106.9920, area: 'Bekasi' },
          { id: 'id-bks-after-2', name: 'Mall break near stay (demo)', reasonKey: 'trip_near_reason_easy_break', lat: -6.2450, lng: 106.9980, area: 'Bekasi' },
          { id: 'id-bks-after-3', name: 'Return Jakarta evening (demo)', reasonKey: 'trip_near_reason_back_to_city', lat: -6.2000, lng: 106.8500, area: 'Jakarta' }
        ]
      },
      Bandung: {
        stay: [
          { id: 'id-bdg-stay-1', name: 'Bandung Centre Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: -6.9175, lng: 107.6191, area: 'Bandung' },
          { id: 'id-bdg-stay-2', name: 'Dago Quiet Stay (demo)', reasonKey: 'trip_near_reason_quiet', lat: -6.8850, lng: 107.6130, area: 'Dago' },
          { id: 'id-bdg-stay-3', name: 'Pasteur Corridor Hotel (demo)', reasonKey: 'trip_near_reason_transit', lat: -6.8960, lng: 107.5980, area: 'Pasteur' }
        ],
        dining: [
          { id: 'id-bdg-dine-1', name: 'Braga Client Dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: -6.9170, lng: 107.6090, area: 'Braga' },
          { id: 'id-bdg-dine-2', name: 'Business lunch near centre (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: -6.9140, lng: 107.6100, area: 'Bandung' },
          { id: 'id-bdg-dine-3', name: 'Quiet partner table (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: -6.8900, lng: 107.6100, area: 'Dago' }
        ],
        after: [
          { id: 'id-bdg-after-1', name: 'City walk after meetings (demo)', reasonKey: 'trip_near_reason_short_walk', lat: -6.9210, lng: 107.6070, area: 'Bandung' },
          { id: 'id-bdg-after-2', name: 'Hotel lounge wind-down (demo)', reasonKey: 'trip_near_reason_after_hours', lat: -6.9175, lng: 107.6191, area: 'Bandung' },
          { id: 'id-bdg-after-3', name: 'Viewpoint evening stop (demo)', reasonKey: 'trip_near_reason_local_context', lat: -6.8600, lng: 107.6300, area: 'North Bandung' }
        ]
      },
      Surabaya: {
        stay: [
          { id: 'id-sby-stay-1', name: 'Tunjungan Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: -7.2650, lng: 112.7450, area: 'Tunjungan' },
          { id: 'id-sby-stay-2', name: 'Surabaya Centre Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: -7.2575, lng: 112.7520, area: 'Surabaya' },
          { id: 'id-sby-stay-3', name: 'Quiet overnight near port road (demo)', reasonKey: 'trip_near_reason_quiet', lat: -7.2300, lng: 112.7350, area: 'North Surabaya' }
        ],
        dining: [
          { id: 'id-sby-dine-1', name: 'Client dinner near centre (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: -7.2610, lng: 112.7480, area: 'Surabaya' },
          { id: 'id-sby-dine-2', name: 'Business lunch table (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: -7.2680, lng: 112.7420, area: 'Tunjungan' },
          { id: 'id-sby-dine-3', name: 'Quiet talk restaurant (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: -7.2550, lng: 112.7500, area: 'Surabaya' }
        ],
        after: [
          { id: 'id-sby-after-1', name: 'Evening hotel buffer (demo)', reasonKey: 'trip_near_reason_after_hours', lat: -7.2650, lng: 112.7450, area: 'Tunjungan' },
          { id: 'id-sby-after-2', name: 'Short city stroll (demo)', reasonKey: 'trip_near_reason_short_walk', lat: -7.2480, lng: 112.7510, area: 'Surabaya' },
          { id: 'id-sby-after-3', name: 'Local context stop (demo)', reasonKey: 'trip_near_reason_local_context', lat: -7.2450, lng: 112.7380, area: 'Surabaya' }
        ]
      }
    },
    Germany: {
      Stuttgart: {
        stay: [
          { id: 'de-str-stay-1', name: 'Stuttgart Mitte Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: 48.7784, lng: 9.1800, area: 'Mitte' },
          { id: 'de-str-stay-2', name: 'Hauptbahnhof Quiet Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: 48.7840, lng: 9.1820, area: 'Hauptbahnhof' },
          { id: 'de-str-stay-3', name: 'Vaihingen Overnight (demo)', reasonKey: 'trip_near_reason_near_plant', lat: 48.7300, lng: 9.1100, area: 'Vaihingen' }
        ],
        dining: [
          { id: 'de-str-dine-1', name: 'Mitte Client Dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: 48.7760, lng: 9.1770, area: 'Mitte' },
          { id: 'de-str-dine-2', name: 'Quiet business lunch (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: 48.7810, lng: 9.1750, area: 'Mitte' },
          { id: 'de-str-dine-3', name: 'Partner dinner near station (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: 48.7835, lng: 9.1810, area: 'Hauptbahnhof' }
        ],
        after: [
          { id: 'de-str-after-1', name: 'Schlossplatz evening walk (demo)', reasonKey: 'trip_near_reason_short_walk', lat: 48.7785, lng: 9.1798, area: 'Mitte' },
          { id: 'de-str-after-2', name: 'Hotel lounge wind-down (demo)', reasonKey: 'trip_near_reason_after_hours', lat: 48.7784, lng: 9.1800, area: 'Mitte' },
          { id: 'de-str-after-3', name: 'Mercedes-Benz Museum area (demo)', reasonKey: 'trip_near_reason_local_context', lat: 48.7883, lng: 9.2334, area: 'Bad Cannstatt' }
        ]
      },
      Berlin: {
        stay: [
          { id: 'de-ber-stay-1', name: 'Mitte Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: 52.5200, lng: 13.4050, area: 'Mitte' },
          { id: 'de-ber-stay-2', name: 'Hauptbahnhof Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: 52.5250, lng: 13.3690, area: 'Hauptbahnhof' },
          { id: 'de-ber-stay-3', name: 'Quiet Charlottenburg hotel (demo)', reasonKey: 'trip_near_reason_quiet', lat: 52.5070, lng: 13.3100, area: 'Charlottenburg' }
        ],
        dining: [
          { id: 'de-ber-dine-1', name: 'Mitte client dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: 52.5240, lng: 13.4020, area: 'Mitte' },
          { id: 'de-ber-dine-2', name: 'Business lunch near offices (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: 52.5160, lng: 13.3880, area: 'Mitte' },
          { id: 'de-ber-dine-3', name: 'Quiet partner table (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: 52.5100, lng: 13.3900, area: 'Mitte' }
        ],
        after: [
          { id: 'de-ber-after-1', name: 'Museum Island evening (demo)', reasonKey: 'trip_near_reason_local_context', lat: 52.5163, lng: 13.4010, area: 'Mitte' },
          { id: 'de-ber-after-2', name: 'Hotel lounge buffer (demo)', reasonKey: 'trip_near_reason_after_hours', lat: 52.5200, lng: 13.4050, area: 'Mitte' },
          { id: 'de-ber-after-3', name: 'Tiergarten short walk (demo)', reasonKey: 'trip_near_reason_short_walk', lat: 52.5145, lng: 13.3500, area: 'Tiergarten' }
        ]
      },
      Hamburg: {
        stay: [
          { id: 'de-ham-stay-1', name: 'Innenstadt Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: 53.5511, lng: 9.9937, area: 'Innenstadt' },
          { id: 'de-ham-stay-2', name: 'Hbf Quiet Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: 53.5520, lng: 10.0060, area: 'Hauptbahnhof' },
          { id: 'de-ham-stay-3', name: 'HafenCity overnight (demo)', reasonKey: 'trip_near_reason_quiet', lat: 53.5410, lng: 9.9940, area: 'HafenCity' }
        ],
        dining: [
          { id: 'de-ham-dine-1', name: 'Speicherstadt client dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: 53.5445, lng: 9.9990, area: 'Speicherstadt' },
          { id: 'de-ham-dine-2', name: 'Business lunch near centre (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: 53.5500, lng: 9.9900, area: 'Innenstadt' },
          { id: 'de-ham-dine-3', name: 'Quiet partner restaurant (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: 53.5480, lng: 9.9850, area: 'Neustadt' }
        ],
        after: [
          { id: 'de-ham-after-1', name: 'Alster evening walk (demo)', reasonKey: 'trip_near_reason_short_walk', lat: 53.5570, lng: 9.9950, area: 'Binnenalster' },
          { id: 'de-ham-after-2', name: 'Hotel lounge wind-down (demo)', reasonKey: 'trip_near_reason_after_hours', lat: 53.5511, lng: 9.9937, area: 'Innenstadt' },
          { id: 'de-ham-after-3', name: 'Harbour viewpoint (demo)', reasonKey: 'trip_near_reason_local_context', lat: 53.5430, lng: 9.9720, area: 'Landungsbrücken' }
        ]
      },
      Munich: {
        stay: [
          { id: 'de-muc-stay-1', name: 'Altstadt Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: 48.1374, lng: 11.5755, area: 'Altstadt' },
          { id: 'de-muc-stay-2', name: 'Hauptbahnhof Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: 48.1402, lng: 11.5600, area: 'Hauptbahnhof' },
          { id: 'de-muc-stay-3', name: 'Schwabing Quiet Hotel (demo)', reasonKey: 'trip_near_reason_quiet', lat: 48.1590, lng: 11.5860, area: 'Schwabing' }
        ],
        dining: [
          { id: 'de-muc-dine-1', name: 'Altstadt client dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: 48.1360, lng: 11.5760, area: 'Altstadt' },
          { id: 'de-muc-dine-2', name: 'Business lunch near offices (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: 48.1390, lng: 11.5680, area: 'Maxvorstadt' },
          { id: 'de-muc-dine-3', name: 'Quiet partner table (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: 48.1500, lng: 11.5800, area: 'Schwabing' }
        ],
        after: [
          { id: 'de-muc-after-1', name: 'Englischer Garten stroll (demo)', reasonKey: 'trip_near_reason_short_walk', lat: 48.1520, lng: 11.5950, area: 'Englischer Garten' },
          { id: 'de-muc-after-2', name: 'Hotel lounge buffer (demo)', reasonKey: 'trip_near_reason_after_hours', lat: 48.1374, lng: 11.5755, area: 'Altstadt' },
          { id: 'de-muc-after-3', name: 'Deutsches Museum area (demo)', reasonKey: 'trip_near_reason_local_context', lat: 48.1300, lng: 11.5830, area: 'Museumsinsel' }
        ]
      }
    }
  };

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

  function cityLabelForCountry(country) {
    return country === 'Germany' ? 'Berlin' : 'Jakarta';
  }

  function homeCountryOf(c) {
    if (!c) return 'Germany';
    if (c.originCountry) return c.originCountry;
    if (c.role === 'indonesian') return 'Indonesia';
    return 'Germany';
  }

  function isHostRole(c, dest) {
    const home = homeCountryOf(c);
    return !!(home && dest?.country && home === dest.country);
  }

  function displayPlaceName(name) {
    return String(name || '')
      .replace(/\s*\(FICTIONAL[^)]*\)/gi, '')
      .replace(/\s*\(demo\)/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function meetingUtcDate(m) {
    if (m?.proposedUtc) {
      const d = new Date(m.proposedUtc);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return null;
  }

  function formatInZone(dateObj, timeZone, opts) {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone,
        dateStyle: opts?.dateStyle || 'medium',
        timeStyle: opts?.timeStyle || 'short'
      }).format(dateObj);
    } catch (_) {
      return '';
    }
  }

  function formatLocalTime(m, destCountry, opts) {
    const destTz = zoneForCountry(destCountry);
    const destCity = cityLabelForCountry(destCountry);
    const homeCountry = opts?.homeCountry || null;
    const homeTz = homeCountry ? zoneForCountry(homeCountry) : null;
    const utc = meetingUtcDate(m);

    let primary = '';
    // Prefer stored appointment wall clock — never reinterpret via browser zone
    if (m?.date && m?.time) {
      primary = `${safe(m.date)} ${safe(m.time)} · ${destCity}`;
    } else if (utc) {
      primary = formatInZone(utc, destTz) + ` · ${destCity}`;
    } else if (m?.proposedAt) {
      primary = `${safe(String(m.proposedAt).replace('T', ' ').slice(0, 16))} · ${destCity}`;
    } else {
      primary = '—';
    }

    if (homeCountry && homeTz && homeCountry !== destCountry && utc) {
      const homeCity = cityLabelForCountry(homeCountry);
      const homeLine = formatInZone(utc, homeTz);
      if (homeLine) {
        return `${primary}<span class="trip-time-home">${t('trip_your_time', { place: homeCity, when: homeLine })}</span>`;
      }
    }
    return primary;
  }

  function stopHour(stop) {
    const raw = (stop?.time || stop?.meeting?.time || '').slice(0, 2);
    const h = Number(raw);
    return Number.isFinite(h) ? h : 12;
  }

  function dayPartForHour(h) {
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  function seedTripDatesFromMeetings(plan, meetings) {
    const dates = (meetings || []).map(m => m.date).filter(Boolean).sort();
    if (!dates.length) return plan;
    if (!plan.arrivalDate) plan.arrivalDate = dates[0];
    if (!plan.departureDate) plan.departureDate = dates[dates.length - 1];
    return plan;
  }

  /* In-person plant/office visits should show business-local hours, not a broken dual-zone instant */
  function normalizeInPersonMeetingTimes(meetings, destCountry) {
    const destTz = zoneForCountry(destCountry);
    let changed = false;
    (meetings || []).forEach(m => {
      if (!m || m.format !== 'in_person') return;
      let hour = -1;
      const utc = meetingUtcDate(m);
      if (utc) {
        try {
          hour = Number(new Intl.DateTimeFormat('en-GB', {
            timeZone: destTz, hour: '2-digit', hourCycle: 'h23'
          }).format(utc));
        } catch (_) {}
      }
      if (hour < 0 && m.time) hour = Number(String(m.time).slice(0, 2));
      if (!(hour < 7 || hour >= 19)) {
        // Still align timezone label to destination for in-person
        if (m.timezone !== destTz) { m.timezone = destTz; changed = true; }
        return;
      }
      const date = m.date || (utc ? formatInZone(utc, destTz, { dateStyle: 'short', timeStyle: undefined }) : '');
      // Keep calendar day; set a standard morning appointment
      const day = m.date || String(m.proposedAt || '').slice(0, 10);
      if (!day) return;
      m.date = day;
      m.time = '10:00';
      m.timezone = destTz;
      m.proposedAt = `${day}T10:00`;
      // Approximate UTC from fixed offsets (Jakarta +7, Berlin +1 winter / use +1 for stability)
      const offsetH = destCountry === 'Germany' ? 1 : 7;
      const [yy, mm, dd] = day.split('-').map(Number);
      m.proposedUtc = new Date(Date.UTC(yy, (mm || 1) - 1, dd || 1, 10 - offsetH, 0)).toISOString();
      m.zonesLabel = '';
      changed = true;
    });
    return changed;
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
      mapMarkerByStop = {};
    }
  }

  function meetingStopId(m) {
    return String(m.id);
  }

  function manualStopId(a) {
    return 'manual:' + String(a.id);
  }

  function buildVisitThread(meetings, plan) {
    const manual = (plan.activities || []).filter(a => a.source === 'manual');
    const rows = meetings.map(m => {
      const co = meetingCompany(m);
      return {
        sort: `${m.date || ''}T${m.time || '00:00'}`,
        id: meetingStopId(m),
        kind: 'meeting',
        meeting: m,
        activity: null,
        company: co,
        title: displayPlaceName(co?.name || m.title || 'Partner'),
        lat: co?.lat != null ? co.lat : null,
        lng: co?.lng != null ? co.lng : null,
        location: (m.location || '').trim() || (co?.address || '').trim(),
        date: m.date || '',
        time: m.time || ''
      };
    }).concat(manual.map(a => ({
      sort: `${a.date || ''}T${a.time || '00:00'}`,
      id: manualStopId(a),
      kind: 'manual',
      meeting: null,
      activity: a,
      company: null,
      title: a.title || t(ACTIVITY_TYPES.find(x => x.id === a.type)?.labelKey || 'trip_act_factory'),
      lat: a.lat != null ? a.lat : null,
      lng: a.lng != null ? a.lng : null,
      location: (a.location || '').trim(),
      date: a.date || '',
      time: a.time || ''
    }))).sort((a, b) => a.sort.localeCompare(b.sort));
    rows.forEach((r, i) => { r.seq = i + 1; });
    return rows;
  }

  function ensureFocusedStop(thread) {
    if (!thread.length) {
      focusedStopId = null;
      return null;
    }
    if (focusedStopId && thread.some(s => s.id === focusedStopId)) {
      return thread.find(s => s.id === focusedStopId);
    }
    focusedStopId = thread[0].id;
    return thread[0];
  }

  function stopHasCoords(stop) {
    return stop && stop.lat != null && stop.lng != null;
  }

  function directionsUrl(start, stop) {
    if (!stopHasCoords(stop) || !start) return '';
    return `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${stop.lat},${stop.lng}`;
  }

  function mapIsLive() {
    try {
      return !!(map && map.getContainer && document.body.contains(map.getContainer()));
    } catch (_) {
      return false;
    }
  }

  function updateListFocusClasses() {
    document.querySelectorAll('.trip-stop[data-stop-id]').forEach(el => {
      el.classList.toggle('is-focused', el.getAttribute('data-stop-id') === focusedStopId);
    });
  }

  function refreshMapFocusVisuals(thread) {
    const stops = thread || [];
    Object.keys(mapMarkerByStop).forEach(key => {
      const marker = mapMarkerByStop[key];
      const stop = stops.find(x => x.id === key);
      if (!marker || !stop || !marker.setIcon) return;
      const on = key === focusedStopId;
      marker.setIcon(numberedMarkerIcon(stop.seq, on, stop.kind === 'manual'));
      marker.setZIndexOffset(on ? 600 : 0);
    });
    const marker = mapMarkerByStop[focusedStopId];
    if (marker && map) {
      try {
        if (marker.getLatLng) map.panTo(marker.getLatLng());
        if (marker.openPopup) marker.openPopup();
      } catch (_) {}
    }
  }

  function scrollMapIntoView() {
    const el = byId('tripMap');
    if (el && el.scrollIntoView) {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {
        try { el.scrollIntoView(true); } catch (__) {}
      }
    }
  }

  window.focusTripStop = function (rawId, opts) {
    const id = String(rawId || '');
    if (!id) return;
    focusedStopId = id;
    activeTripTab = 'agenda';
    const scrollMap = !!(opts && opts.scrollMap);
    if (mapIsLive() && byId('tripFocusStrip') && byId('tripMap')) {
      const c = ac();
      const meetings = c ? eligibleMeetings(c) : [];
      const plan = c ? ensureTripPlan(c) : { activities: [] };
      const thread = buildVisitThread(meetings, plan);
      updateListFocusClasses();
      renderFocusedStopStrip();
      refreshNearbyPanel();
      refreshMapFocusVisuals(thread);
      if (scrollMap) scrollMapIntoView();
      return;
    }
    pendingScrollToMap = scrollMap;
    destroyMap();
    renderTripPlanning();
  };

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
    if (!['agenda', 'map', 'details', 'prep'].includes(id)) return;
    activeTripTab = id;
    renderTripPlanning();
  };

  window.openTripMapPage = function (rawId) {
    if (rawId) focusedStopId = String(rawId);
    pendingScrollToMap = true;
    activeTripTab = 'map';
    renderTripPlanning();
  };

  window.showStopOnMap = function (rawId) {
    openTripMapPage(rawId);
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
    seedTripDatesFromMeetings(plan, meetings);
    if (normalizeInPersonMeetingTimes(meetings, dest.country)) {
      try { persist(); } catch (_) {}
    }
    const hostMode = isHostRole(c, dest);
    const homeCountry = homeCountryOf(c);

    if (!plan.purpose) {
      plan.purpose = t('trip_purpose_default', {
        product: productLabel(c) || 'automotive parts',
        partner: displayPlaceName(partner?.name || '') || t('trip_partner_tbd')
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
        const partnerName = safe(displayPlaceName(partner?.name || meetingCompany(meetings[0])?.name || ''));
        const focusMeeting = meetings[0];
        const focusCo = meetingCompany(focusMeeting);
        const start = resolveStart(plan, dest.country);
        const dirStop = {
          lat: focusCo?.lat, lng: focusCo?.lng
        };
        const dir = (dirStop.lat != null && dirStop.lng != null)
          ? `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${dirStop.lat},${dirStop.lng}`
          : '';
        let cta = '';
        if (hostMode) {
          cta = `<button type="button" class="btn small" onclick="setTripTab('prep')">${t('trip_host_confirm_cta')}</button>
            <button type="button" class="btn small outline" onclick="openTripMapPage('${safe(String(focusMeeting.id))}')">${t('trip_open_map')}</button>`;
        } else {
          cta = `<button type="button" class="btn small" onclick="openTripMapPage('${safe(String(focusMeeting.id))}')">${t('trip_open_map')}</button>`;
          if (dir) cta += `<a class="btn small outline" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>`;
          cta += `<button type="button" class="btn small outline" onclick="openFactoryPrep(${focusMeeting.id})">${t('trip_open_visit')}</button>`;
        }
        strip.innerHTML = `<div class="trip-context-bar">
          <div class="trip-context-main">
            <strong>${safe(dest.city)}, ${safe(dest.country)}</strong>
            <span class="muted"> · ${partnerName} · ${safe(productLabel(c))}${hostMode ? ` · ${t('trip_host_badge')}` : ''}</span>
          </div>
          <div class="trip-context-actions">${cta}</div>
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
      { id: 'map', label: t('trip_sec_map'), hint: t('trip_sec_map_hint') },
      { id: 'details', label: t('trip_sec_details'), hint: t('trip_sec_details_hint') },
      { id: 'prep', label: t('trip_sec_prep_combined'), hint: t('trip_sec_prep_hint') }
    ];
    if (!tabs.some(tab => tab.id === activeTripTab)) activeTripTab = 'agenda';

    const panels = {
      agenda: () => renderAgendaPanelHtml(c, meetings, plan, dest, { hostMode, homeCountry }),
      map: () => renderMapPanelHtml(c, meetings, plan, dest, { hostMode, homeCountry }),
      details: () => renderOverviewHtml(c, partner, dest, meetings, plan, { hostMode }),
      prep: () => renderPrepHtml(c, plan, dest, meetings, partner, { hostMode })
    };

    const activePanel = (panels[activeTripTab] || panels.agenda)();

    destroyMap();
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
      </div>`;

    // Keep legacy hidden fields in sync for any leftover listeners
    if (byId('tripCity')) byId('tripCity').value = dest.city;
    if (byId('tripDate') && plan.arrivalDate) byId('tripDate').value = plan.arrivalDate;
    if (byId('tripStart')) byId('tripStart').value = plan.startKey;

    if (activeTripTab === 'map') {
      setTimeout(() => {
        renderTripMap();
        if (pendingScrollToMap) {
          pendingScrollToMap = false;
          scrollMapIntoView();
        }
      }, 40);
    }
  };

  function nearbyCityBundle(dest) {
    const country = dest?.country === 'Germany' ? 'Germany' : 'Indonesia';
    const pack = NEARBY_DEMO[country] || NEARBY_DEMO.Indonesia;
    const city = String(dest?.city || '').trim();
    if (city && pack[city]) return pack[city];
    const key = Object.keys(pack).find(k => city && city.toLowerCase().includes(k.toLowerCase()));
    if (key) return pack[key];
    if (country === 'Germany') return pack.Stuttgart || pack.Berlin;
    return pack.Jakarta;
  }

  function nearbyImageFor(category, index) {
    const pool = NEARBY_IMAGES[category] || NEARBY_IMAGES.stay;
    return pool[index % pool.length];
  }

  function nearbyPlacesFor(dest, category) {
    const bundle = nearbyCityBundle(dest) || {};
    const cat = ['stay', 'dining', 'after'].includes(category) ? category : 'stay';
    return (bundle[cat] || []).slice(0, 3).map((p, i) => ({
      ...p,
      image: p.image || nearbyImageFor(cat, i)
    }));
  }

  function nearbyPlaceById(dest, id) {
    const bundle = nearbyCityBundle(dest) || {};
    for (const cat of ['stay', 'dining', 'after']) {
      const list = bundle[cat] || [];
      const idx = list.findIndex(p => p.id === id);
      if (idx >= 0) {
        const hit = list[idx];
        return { ...hit, category: cat, image: hit.image || nearbyImageFor(cat, idx) };
      }
    }
    return null;
  }

  function nearbyActivityType(category) {
    if (category === 'dining') return 'dining';
    if (category === 'after') return 'leisure';
    return 'lodging';
  }

  function renderNearbyHtml(dest, focus) {
    if (!['stay', 'dining', 'after'].includes(nearbyCategory)) nearbyCategory = 'stay';
    const places = nearbyPlacesFor(dest, nearbyCategory);
    const anchor = displayPlaceName(focus?.title || dest.city);
    const chips = [
      { id: 'stay', label: t('trip_near_stay') },
      { id: 'dining', label: t('trip_near_dining') },
      { id: 'after', label: t('trip_near_after') }
    ];
    const cards = places.map(p => {
      const dir = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
      const active = highlightedNearbyId === p.id;
      return `<article class="trip-near-card ${active ? 'is-active' : ''}" data-near-id="${safe(p.id)}">
        <div class="trip-near-card-media">
          <img src="${safe(p.image)}" alt="" loading="lazy" decoding="async" width="320" height="180">
        </div>
        <div class="trip-near-card-body">
          <div class="trip-near-card-main">
            <strong>${safe(displayPlaceName(p.name))}</strong>
            <span class="trip-near-reason">${safe(t(p.reasonKey))} · ${safe(p.area)}</span>
            <span class="trip-near-demo">${t('trip_near_demo')}</span>
          </div>
          <div class="trip-near-card-actions">
            <button type="button" class="btn small outline" onclick="showNearbyOnMap('${safe(p.id)}')">${t('trip_show_on_map')}</button>
            <a class="btn small outline" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>
            <button type="button" class="btn small" onclick="addNearbyToDay('${safe(p.id)}')">${t('trip_near_add')}</button>
          </div>
        </div>
      </article>`;
    }).join('');
    return `<details class="trip-nearby" id="tripNearby">
      <summary class="trip-nearby-summary">
        <span>
          <strong>${t('trip_near_title')}</strong>
          <span class="trip-nearby-lead">${t('trip_near_lead', { place: anchor })}</span>
        </span>
      </summary>
      <div class="trip-nearby-body">
        <div class="trip-near-chips" role="tablist" aria-label="${t('trip_near_title')}">
          ${chips.map(c => `<button type="button" class="trip-near-chip ${nearbyCategory === c.id ? 'active' : ''}"
            role="tab" aria-selected="${nearbyCategory === c.id ? 'true' : 'false'}"
            onclick="event.preventDefault();setNearbyCategory('${c.id}')">${c.label}</button>`).join('')}
        </div>
        <div class="trip-near-list">${cards || `<p class="empty" role="status">${t('trip_near_empty')}</p>`}</div>
      </div>
    </details>`;
  }

  function refreshNearbyPanel() {
    const node = byId('tripNearby');
    if (!node) return;
    const c = ac();
    if (!c) return;
    const meetings = eligibleMeetings(c);
    const plan = ensureTripPlan(c);
    const dest = destinationFromMeetings(c, meetings);
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    const wrap = document.createElement('div');
    wrap.innerHTML = renderNearbyHtml(dest, focus);
    const next = wrap.firstElementChild;
    if (next) node.replaceWith(next);
  }

  window.setNearbyCategory = function (id) {
    nearbyCategory = ['stay', 'dining', 'after'].includes(id) ? id : 'stay';
    highlightedNearbyId = null;
    refreshNearbyPanel();
    if (mapIsLive()) renderTripMap();
  };

  window.showNearbyOnMap = function (rawId) {
    highlightedNearbyId = String(rawId || '');
    pendingScrollToMap = true;
    activeTripTab = 'map';
    renderTripPlanning();
  };

  window.addNearbyToDay = function (rawId) {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    const meetings = eligibleMeetings(c);
    const dest = destinationFromMeetings(c, meetings);
    const place = nearbyPlaceById(dest, rawId);
    if (!place) return;
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    const date = focus?.date || plan.arrivalDate || new Date().toISOString().slice(0, 10);
    const type = nearbyActivityType(place.category);
    plan.activities = plan.activities || [];
    if (plan.activities.some(a => a.nearbyId === place.id)) {
      toast(t('toast_trip_near_exists'));
      return;
    }
    plan.activities.push({
      id: 'act-' + Date.now().toString(36),
      source: 'manual',
      nearbyId: place.id,
      type,
      title: displayPlaceName(place.name),
      date,
      time: place.category === 'dining' ? '19:00' : place.category === 'after' ? '17:30' : '15:00',
      location: `${place.area}, ${dest.city}`,
      notes: t(place.reasonKey),
      lat: place.lat,
      lng: place.lng
    });
    if (place.category === 'stay') {
      plan.travelNotes = plan.travelNotes || {};
      if (!plan.travelNotes.hotel) plan.travelNotes.hotel = displayPlaceName(place.name);
      if (!plan.travelNotes.hotelArea) plan.travelNotes.hotelArea = place.area;
    }
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    toast(t('toast_trip_near_added'));
    renderTripPlanning();
  };

  function renderHostBriefHtml(c, meetings, plan, dest, partner) {
    const m = meetings[0];
    const co = meetingCompany(m) || partner;
    const visitor = safe(c.companyName || t('mi_your_company'));
    const when = formatLocalTime(m, dest.country, { homeCountry: null });
    const loc = (m.location || '').trim() || (co?.address || '').trim() || t('trip_location_needed');
    const contact = co?.contactPerson || '—';
    const prep = plan.travelPrep || {};
    const confirms = [
      { id: 'confirm_address', label: t('trip_visit_confirm_address'), done: prep.confirm_address === 'prepared' },
      { id: 'confirm_time', label: t('trip_visit_confirm_time'), done: prep.confirm_time === 'prepared' },
      { id: 'confirm_host', label: t('trip_visit_confirm_host'), done: prep.confirm_host === 'prepared' }
    ];
    const readyBits = [
      { label: t('trip_item_meeting_pack'), done: prep.meeting_pack === 'prepared' },
      { label: t('trip_item_presentation'), done: prep.presentation === 'prepared' },
      { label: t('trip_item_catalogue'), done: prep.catalogue === 'prepared' }
    ];
    const start = resolveStart(plan, dest.country);
    const dir = (co?.lat != null && co?.lng != null)
      ? `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${co.lat},${co.lng}`
      : '';
    return `<section class="trip-host-brief" aria-label="${t('trip_host_title')}">
      <div class="trip-host-head">
        <h4 class="trip-subhead">${t('trip_host_title')}</h4>
        <p class="muted trip-host-lead">${t('trip_host_lead')}</p>
      </div>
      <div class="trip-host-card">
        <div class="trip-host-row"><span>${t('trip_host_visitor')}</span><strong>${visitor}</strong></div>
        <div class="trip-host-row"><span>${t('trip_host_when')}</span><strong>${when}</strong></div>
        <div class="trip-host-row"><span>${t('trip_host_where')}</span><strong>${safe(loc)}</strong></div>
        <div class="trip-host-row"><span>${t('trip_contact')}</span><strong>${safe(contact)}</strong></div>
      </div>
      <div class="trip-host-actions">
        <button type="button" class="btn small" onclick="openTripMapPage('${safe(String(m.id))}')">${t('trip_open_map')}</button>
        ${dir ? `<a class="btn small outline" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>` : ''}
        ${confirms.map(x => `<button type="button" class="btn small ${x.done ? 'outline' : ''}" onclick="setTravelPrepStatus('${x.id}','prepared')">${x.done ? '✓ ' : ''}${safe(x.label)}</button>`).join('')}
      </div>
      <div class="trip-host-visitor-prep">
        <h5>${t('trip_host_visitor_prep')}</h5>
        <ul>${readyBits.map(b => `<li class="${b.done ? 'is-ready' : ''}">${b.done ? '✓' : '○'} ${safe(b.label)}</li>`).join('')}</ul>
      </div>
    </section>`;
  }

  function renderMapPanelHtml(c, meetings, plan, dest, opts) {
    const homeCountry = (opts && opts.homeCountry) || homeCountryOf(c);
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    const start = resolveStart(plan, dest.country);
    const dir = focus ? directionsUrl(start, focus) : '';
    return `<div class="trip-map-page">
      <div class="trip-map-page-head">
        <div>
          <h4 class="trip-subhead">${t('trip_sec_map')}</h4>
          <p class="muted trip-map-page-lead">${t('trip_map_page_lead')}</p>
        </div>
        <div class="trip-map-page-actions">
          <button type="button" class="btn small outline" onclick="setTripTab('agenda')">${t('trip_back_agenda')}</button>
          ${dir ? `<a class="btn small" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>` : ''}
        </div>
      </div>
      <div class="trip-map-block">
        ${renderMapShellHtml(dest, plan)}
      </div>
    </div>`;
  }

  function renderAgendaPanelHtml(c, meetings, plan, dest, opts) {
    const hostMode = !!(opts && opts.hostMode);
    const homeCountry = (opts && opts.homeCountry) || homeCountryOf(c);
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    const partner = resolvePartner(c);
    if (hostMode) {
      return `<div class="trip-agenda-unified is-host">
        ${renderHostBriefHtml(c, meetings, plan, dest, partner)}
        ${renderItineraryHtml(c, meetings, plan, dest, { homeCountry, hostMode })}
      </div>`;
    }
    return `<div class="trip-agenda-unified">
      ${renderItineraryHtml(c, meetings, plan, dest, { homeCountry, hostMode })}
      ${renderNearbyHtml(dest, focus)}
    </div>`;
  }

  function mapPinBtnHtml(stopId) {
    return `<button type="button" class="trip-stop-map-btn" aria-label="${t('trip_show_on_map')}"
      title="${t('trip_show_on_map')}"
      onclick="event.stopPropagation();showStopOnMap('${safe(stopId)}')">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>
      </svg>
    </button>`;
  }

  function renderOverviewHtml(c, partner, dest, meetings, plan, opts) {
    const dates = [...new Set(meetings.map(m => m.date).filter(Boolean))].join(', ');
    const notes = plan.travelNotes || {};
    const stayLine = notes.hotel
      ? `${notes.hotel}${notes.hotelArea ? ` · ${notes.hotelArea}` : ''}`
      : '';
    const missingDates = !plan.arrivalDate || !plan.departureDate;
    const missingStay = !notes.hotel;
    const nudge = (missingDates || missingStay)
      ? `<div class="trip-details-nudge" role="status">${t('trip_details_nudge')}</div>`
      : '';
    return `<p class="muted" style="margin:0 0 12px;font-size:12px">${t('trip_overview_lead')}</p>
      ${nudge}
      <div class="insight" style="margin-bottom:12px">
        <strong>${safe(c.companyName || t('mi_your_company'))} → ${safe(displayPlaceName(partner?.name || meetingCompany(meetings[0])?.name || ''))}</strong>
        <div class="mi-meta" style="margin-top:6px">${safe(productLabel(c))} · ${safe(dest.city)}, ${safe(dest.country)} · ${safe(partnershipLabel(c))}</div>
        <div class="mi-meta">${t('trip_meeting_status')}: ${t('cm_meet_in_person')} · ${t('trip_meet_confirmed')} · ${safe(dates || '—')}</div>
      </div>
      <div class="formgroup"><label>${t('trip_purpose')}</label>
        <textarea id="tripPurpose" rows="2" onchange="updateTripField('purpose',this.value)">${safe(plan.purpose || '')}</textarea></div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_arrival')}</label>
          <input type="date" id="tripArrival" value="${safe(plan.arrivalDate || '')}" onchange="updateTripField('arrivalDate',this.value)"></div>
        <div class="formgroup"><label>${t('trip_departure')}</label>
          <input type="date" id="tripDeparture" value="${safe(plan.departureDate || '')}" onchange="updateTripField('departureDate',this.value)"></div>
      </div>
      <div class="formgroup"><label>${t('trip_stay_label')}</label>
        <input id="tripStay" value="${safe(stayLine)}" onchange="updateTripStayLine(this.value)" placeholder="${t('trip_stay_ph')}"></div>
      <p class="mi-meta" style="margin:0">${t('trip_dates_note')}</p>`;
  }

  function locationLine(m, co) {
    const loc = (m.location || '').trim() || (co?.address || '').trim();
    if (loc) return safe(loc);
    return `<span class="tag amber">${t('trip_location_needed')}</span>`;
  }

  function renderStopArticleHtml(stop, dest, homeCountry) {
    const isFocus = stop.id === focusedStopId;
    const hasPin = stopHasCoords(stop);
    if (stop.kind === 'meeting') {
      const m = stop.meeting;
      const co = stop.company;
      const objective = (m.agenda || m.objective || m.title || '').trim();
      const needsLoc = !stop.location;
      return `<article class="trip-stop trip-stop-confirmed ${isFocus ? 'is-focused' : ''}" data-stop-id="${safe(stop.id)}">
        <button type="button" class="trip-stop-hit" onclick="focusTripStop('${safe(stop.id)}')">
          <span class="trip-stop-seq" aria-hidden="true">${stop.seq}</span>
          <span class="trip-stop-main">
            <span class="trip-stop-kicker">${t('trip_stop_confirmed')}${hasPin ? '' : ` · ${t('trip_needs_map_pin')}`}</span>
            <strong class="trip-stop-title">${safe(stop.title)}</strong>
            <span class="trip-stop-meta">${formatLocalTime(m, dest.country, { homeCountry })}</span>
            <span class="trip-stop-loc">${locationLine(m, co)}</span>
          </span>
        </button>
        ${mapPinBtnHtml(stop.id)}
        <details class="trip-stop-more">
          <summary>${t('trip_stop_more')}</summary>
          <div class="trip-stop-more-body">
            ${co?.contactPerson ? `<div class="mi-meta">${t('trip_contact')}: ${safe(co.contactPerson)}</div>` : ''}
            ${objective ? `<p class="trip-stop-objective">${safe(objective)}</p>` : ''}
            ${needsLoc ? `<div class="formgroup"><label>${t('cm_meet_location')}</label>
              <input value="" placeholder="${t('trip_location_ph')}" onchange="setMeetingLocation(${m.id},this.value)"></div>` : ''}
            <div class="trip-stop-more-actions">
              <button type="button" class="btn small outline" onclick="go('meetings');setTimeout(()=>showCommsTab&&showCommsTab('prep'),40)">${t('trip_open_pack')}</button>
              <button type="button" class="btn small outline" onclick="openFactoryPrep(${m.id})">${t('trip_open_visit')}</button>
            </div>
          </div>
        </details>
      </article>`;
    }
    const a = stop.activity;
    return `<article class="trip-stop trip-stop-manual ${isFocus ? 'is-focused' : ''}" data-stop-id="${safe(stop.id)}">
      <button type="button" class="trip-stop-hit" onclick="focusTripStop('${safe(stop.id)}')">
        <span class="trip-stop-seq" aria-hidden="true">${stop.seq}</span>
        <span class="trip-stop-main">
          <span class="trip-stop-kicker">${t('trip_stop_manual')}${hasPin ? '' : ` · ${t('trip_needs_map_pin')}`}</span>
          <strong class="trip-stop-title">${safe(displayPlaceName(stop.title))}</strong>
          <span class="trip-stop-meta">${safe(stop.date)} ${safe(stop.time)}</span>
          <span class="trip-stop-loc">${stop.location ? safe(stop.location) : `<span class="tag amber">${t('trip_location_needed')}</span>`}</span>
        </span>
      </button>
      ${mapPinBtnHtml(stop.id)}
      <details class="trip-stop-more">
        <summary>${t('trip_stop_more')}</summary>
        <div class="trip-stop-more-body">
          ${a.notes ? `<p class="trip-stop-objective">${safe(a.notes)}</p>` : ''}
          <div class="trip-stop-more-actions">
            <button type="button" class="btn small outline" onclick="removeTripActivity('${a.id}')">${t('remove')}</button>
          </div>
        </div>
      </details>
    </article>`;
  }

  function renderItineraryHtml(c, meetings, plan, dest, opts) {
    const homeCountry = (opts && opts.homeCountry) || homeCountryOf(c);
    const hostMode = !!(opts && opts.hostMode);
    const thread = buildVisitThread(meetings, plan);
    ensureFocusedStop(thread);

    const byDate = {};
    thread.forEach(stop => {
      const d = stop.date || 'undated';
      if (!byDate[d]) byDate[d] = { morning: [], afternoon: [], evening: [] };
      byDate[d][dayPartForHour(stopHour(stop))].push(stop);
    });
    const dateKeys = Object.keys(byDate).sort();
    const dayHtml = dateKeys.map(dateKey => {
      const parts = byDate[dateKey];
      const blocks = ['morning', 'afternoon', 'evening']
        .filter(p => parts[p].length)
        .map(p => `<div class="trip-day-block" data-part="${p}">
          <h5 class="trip-day-part">${t('trip_day_' + p)}</h5>
          <div class="trip-stop-list" role="list">
            ${parts[p].map(s => renderStopArticleHtml(s, dest, homeCountry)).join('')}
          </div>
        </div>`).join('');
      return `<div class="trip-day">
        <div class="trip-day-label">${dateKey === 'undated' ? t('trip_day_undated') : safe(dateKey)}</div>
        ${blocks}
      </div>`;
    }).join('');

    return `<div class="trip-stops-block">
      <div class="trip-stops-head">
        <h4 class="trip-subhead">${hostMode ? t('trip_host_schedule') : t('trip_sec_agenda')}</h4>
        ${hostMode ? '' : `<button type="button" class="btn small outline" onclick="openTripActivityModal()">${t('trip_add_activity')}</button>`}
      </div>
      <p class="muted trip-itinerary-lead">${hostMode ? t('trip_host_schedule_lead') : t('trip_itinerary_lead')}</p>
      ${thread.length ? dayHtml : `<div class="empty" role="status">${t('trip_itinerary_empty')}</div>`}
    </div>`;
  }

  function renderMapShellHtml(dest, plan) {
    const starts = startOptionsFor(dest.country);
    return `<div class="trip-map-toolbar">
        <div class="trip-map-start">
          <label for="tripStartSelect">${t('trip_start_point')}</label>
          <select id="tripStartSelect" onchange="updateTripField('startKey',this.value)">
            ${starts.map(o => `<option value="${o.key}" ${plan.startKey === o.key ? 'selected' : ''}>${safe(o.label)}</option>`).join('')}
          </select>
        </div>
        <p class="trip-route-hint">${t('trip_visit_route')}</p>
      </div>
      <div id="tripMap" class="trip-map" role="img" aria-label="${t('trip_sec_map')}"></div>
      <div id="tripFocusStrip" class="trip-focus-strip"></div>
      <p class="trip-map-footnote">${t('trip_map_note')}</p>`;
  }

  function renderFocusedStopStripHtml(stop, start, dest, homeCountry) {
    if (!stop) {
      return `<p class="trip-focus-empty" role="status">${t('trip_map_no_stops')}</p>`;
    }
    const hasPin = stopHasCoords(stop);
    const dir = directionsUrl(start, stop);
    const when = stop.kind === 'meeting'
      ? formatLocalTime(stop.meeting, dest.country, { homeCountry })
      : `${safe(stop.date)} ${safe(stop.time)}`.trim();
    const visitBtn = stop.kind === 'meeting'
      ? `<button type="button" class="btn small outline" onclick="openFactoryPrep(${stop.meeting.id})">${t('trip_open_visit')}</button>`
      : '';
    return `<div class="trip-focus-bar ${stop.kind === 'manual' ? 'is-manual' : ''}" aria-live="polite">
      <div class="trip-focus-bar-copy">
        <span class="trip-stop-seq" aria-hidden="true">${stop.seq}</span>
        <div>
          <strong>${safe(displayPlaceName(stop.title))}</strong>
          <span class="trip-focus-bar-meta">${when}${hasPin ? '' : ` · ${t('trip_needs_map_pin')}`}</span>
        </div>
      </div>
      <div class="trip-focus-actions">
        ${dir ? `<a class="btn small" href="${dir}" target="_blank" rel="noopener">${t('trip_directions')}</a>` : ''}
        ${visitBtn}
      </div>
    </div>`;
  }

  function renderFocusedStopStrip() {
    const node = byId('tripFocusStrip');
    if (!node) return;
    const c = ac();
    if (!c) return;
    const meetings = eligibleMeetings(c);
    const plan = ensureTripPlan(c);
    const dest = destinationFromMeetings(c, meetings);
    const start = resolveStart(plan, dest.country);
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    node.innerHTML = renderFocusedStopStripHtml(focus, start, dest, homeCountryOf(c));
  }

  function numberedMarkerIcon(seq, focused, manual) {
    const cls = `trip-map-num ${focused ? 'is-focused' : ''} ${manual ? 'is-manual' : ''}`;
    return L.divIcon({
      className: 'trip-map-num-wrap',
      html: `<span class="${cls}">${seq}</span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });
  }

  /* Lucide icons (ISC) — stroke SVGs, no emoji placeholders */
  const DOC_SVG_PATHS = {
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    stamp: '<path d="M5 22h14"/><path d="M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5c0-.66-.26-1.3-.73-1.77z"/><path d="M14 13V8.5C14 7 15 5 12 5S10 7 10 8.5V13"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
    map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    notebook: '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M16 2v20"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.7 4.7a2 2 0 0 0 2 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>'
  };

  const DOC_THUMB_ICONS = {
    passport: 'book', visa: 'stamp', insurance: 'shield', invitation: 'mail', entry_docs: 'folder',
    flight: 'plane', airport_transfer: 'car', local_transport: 'bus', between_meetings: 'map',
    hotel: 'building', checkin: 'calendar', hotel_area: 'pin', hotel_ref: 'receipt',
    meeting_pack: 'notebook', presentation: 'chart', catalogue: 'book', specs: 'file',
    samples: 'package', readiness_qs: 'help', commercial_points: 'handshake'
  };

  function docThumbSvg(itemId) {
    const key = DOC_THUMB_ICONS[itemId] || 'file';
    const paths = DOC_SVG_PATHS[key] || DOC_SVG_PATHS.file;
    return `<svg class="trip-doc-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  function prepItemPriority(id) {
    if (PREP_REQUIRED[id]) return 'required';
    if (PREP_IF_APPLICABLE[id]) return 'if_applicable';
    return 'optional';
  }

  function prepItemLabel(item) {
    if (item.kind === 'visit') {
      const key = 'trip_visit_' + item.id;
      const translated = t(key);
      return translated !== key ? translated : item.label;
    }
    const key = 'trip_item_' + item.id;
    const translated = t(key);
    return translated !== key ? translated : item.label;
  }

  function prepStatusOf(plan, item) {
    if (item.kind === 'visit') {
      const vc = plan.visitChecklists[item.partnerKey] || { items: {} };
      return vc.items[item.id] || 'not_started';
    }
    return plan.travelPrep[item.id] || 'not_started';
  }

  function prepStatusId(item) {
    return item.kind === 'visit' ? `visit:${item.partnerKey}:${item.id}` : item.id;
  }

  function isPrepDone(status) {
    return status === 'prepared' || status === 'not_applicable';
  }

  function matchesPrepFilter(status) {
    if (prepFilter === 'todo') return status === 'not_started' || status === 'needs_verification';
    if (prepFilter === 'prepared') return status === 'prepared';
    if (prepFilter === 'na') return status === 'not_applicable';
    return true;
  }

  function buildPrepAreas(c, plan, meetings, partner) {
    const focus = meetings[0] ? meetingCompany(meetings[0]) : partner;
    const partnerKey = focus ? String(focus.id) : '';
    if (focus && !plan.visitChecklists[partnerKey]) {
      plan.visitChecklists[partnerKey] = { items: {}, notes: '', followUps: '' };
    }
    const travelItems = (TBCase.TRAVEL_PREP_ITEMS || []).map(i => ({
      ...i, kind: 'travel', priority: prepItemPriority(i.id)
    }));
    const visitItems = focus
      ? TBCase.visitChecklistCatalog(focus.type).map(i => ({
        ...i, kind: 'visit', partnerKey, priority: prepItemPriority(i.id)
      }))
      : [];
    return [
      { id: 'entry', title: t('trip_area_entry'), items: travelItems.filter(i => i.group === 'entry') },
      {
        id: 'travel_stay',
        title: t('trip_area_travel_stay'),
        items: travelItems.filter(i => i.group === 'transport' || i.group === 'accommodation'),
        bookingNotes: true
      },
      { id: 'business', title: t('trip_area_business'), items: travelItems.filter(i => i.group === 'business') },
      {
        id: 'visit',
        title: t('trip_area_visit'),
        items: visitItems,
        visitMeta: focus ? {
          name: displayPlaceName(focus.name),
          type: focus.type,
          roleLabel: /manufactur|supplier|technology/i.test(focus.type || '')
            ? t('trip_visit_mfr') : t('trip_visit_dist'),
          meetingId: meetings[0]?.id || null,
          partnerKey
        } : null
      }
    ];
  }

  function areaStats(plan, area) {
    const items = area.items || [];
    const required = items.filter(i => i.priority === 'required');
    const pool = required.length ? required : items;
    let done = 0;
    let started = 0;
    pool.forEach(i => {
      const st = prepStatusOf(plan, i);
      if (isPrepDone(st)) done += 1;
      else if (st !== 'not_started') started += 1;
    });
    const total = pool.length || 1;
    let status = 'not_started';
    if (done >= total) status = 'completed';
    else if (done > 0 || started > 0) status = 'in_progress';
    return { done, total, status, label: t('trip_area_status_' + status) };
  }

  function sortPrepCandidates(incomplete) {
    incomplete.sort((a, b) => {
      const pa = a.priority === 'required' ? 0 : a.priority === 'if_applicable' ? 2 : 1;
      const pb = b.priority === 'required' ? 0 : b.priority === 'if_applicable' ? 2 : 1;
      if (pa !== pb) return pa - pb;
      const ia = PREP_BLOCKER_ORDER.indexOf(a.id);
      const ib = PREP_BLOCKER_ORDER.indexOf(b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return incomplete;
  }

  function findNextPrepAction(plan, areas, onlyRequired) {
    const flat = [];
    areas.forEach(a => a.items.forEach(i => flat.push({ ...i, areaId: a.id, areaTitle: a.title })));
    let incomplete = flat.filter(i => !isPrepDone(prepStatusOf(plan, i)));
    if (onlyRequired) incomplete = incomplete.filter(i => i.priority === 'required');
    if (!incomplete.length) return null;
    return sortPrepCandidates(incomplete)[0];
  }

  function renderPrepItemRow(plan, item) {
    const status = prepStatusOf(plan, item);
    if (!matchesPrepFilter(status)) return '';
    const id = prepStatusId(item);
    const label = prepItemLabel(item);
    const pri = item.priority;
    const ready = status === 'prepared';
    const iconKey = item.kind === 'visit' ? 'file' : item.id;
    const link = item.id === 'meeting_pack'
      ? `<button type="button" class="btn small outline" onclick="go('meetings');setTimeout(()=>showCommsTab&&showCommsTab('prep'),40)">${t('trip_open_pack')}</button>`
      : item.id === 'readiness_qs'
        ? `<button type="button" class="btn small outline" onclick="go('readiness')">${t('trip_open_readiness')}</button>`
        : '';
    return `<div class="trip-prep-item ${ready ? 'is-ready' : ''} ${status === 'needs_verification' ? 'is-verify' : ''}" data-prep-id="${safe(id)}">
      <button type="button" class="trip-prep-check" aria-pressed="${ready ? 'true' : 'false'}"
        onclick="toggleTravelPrepReady('${safe(id)}')" title="${t('trip_mark_prepared')}">
        <span class="box" aria-hidden="true">${ready ? '✓' : ''}</span>
      </button>
      <div class="trip-prep-item-icon" aria-hidden="true">${docThumbSvg(iconKey)}</div>
      <div class="trip-prep-item-main">
        <div class="trip-prep-item-top">
          <strong>${safe(label)}</strong>
          <span class="trip-pri ${pri}">${safe(t('trip_pri_' + pri))}</span>
        </div>
        <div class="trip-prep-item-meta">${safe(t('trip_prep_' + status))}</div>
        ${link ? `<div class="trip-prep-item-link">${link}</div>` : ''}
      </div>
      <details class="trip-prep-more">
        <summary>${t('trip_prep_more')}</summary>
        <div class="trip-prep-more-menu">
          <button type="button" onclick="setTravelPrepStatus('${safe(id)}','prepared')">${t('trip_prep_prepared')}</button>
          <button type="button" onclick="setTravelPrepStatus('${safe(id)}','needs_verification')">${t('trip_prep_needs_verification')}</button>
          <button type="button" onclick="setTravelPrepStatus('${safe(id)}','not_applicable')">${t('trip_prep_not_applicable')}</button>
          <button type="button" onclick="setTravelPrepStatus('${safe(id)}','not_started')">${t('trip_prep_not_started')}</button>
        </div>
      </details>
    </div>`;
  }

  function renderBookingNotesHtml(plan) {
    const notes = plan.travelNotes || {};
    return `<div class="trip-prep-booking">
      <h5>${t('trip_booking_notes')}</h5>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_flight')}</label>
          <input value="${safe(notes.flights || '')}" onchange="updateTravelNote('flights',this.value)" placeholder="${t('trip_booking_ph')}"></div>
        <div class="formgroup"><label>${t('trip_item_airport_transfer')}</label>
          <input value="${safe(notes.transfers || '')}" onchange="updateTravelNote('transfers',this.value)" placeholder="${t('trip_booking_ph')}"></div>
      </div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_hotel')}</label>
          <input value="${safe(notes.hotel || '')}" onchange="updateTravelNote('hotel',this.value)" placeholder="${t('trip_booking_ph')}"></div>
        <div class="formgroup"><label>${t('trip_item_hotel_area')}</label>
          <input value="${safe(notes.hotelArea || '')}" onchange="updateTravelNote('hotelArea',this.value)"></div>
      </div>
      <div class="formrow">
        <div class="formgroup"><label>${t('trip_item_checkin')}</label>
          <input type="date" value="${safe(notes.checkIn || '')}" onchange="updateTravelNote('checkIn',this.value)"> /
          <input type="date" value="${safe(notes.checkOut || '')}" onchange="updateTravelNote('checkOut',this.value)"></div>
        <div class="formgroup"><label>${t('trip_item_hotel_ref')}</label>
          <input value="${safe(notes.bookingRef || '')}" onchange="updateTravelNote('bookingRef',this.value)" placeholder="${t('trip_booking_ph')}"></div>
      </div>
    </div>`;
  }

  function renderVisitExtrasHtml(meta, plan) {
    if (!meta) return `<div class="empty">${t('trip_visit_empty')}</div>`;
    const vc = plan.visitChecklists[meta.partnerKey] || { notes: '', followUps: '' };
    return `<div class="trip-prep-visit-meta">
      <strong>${safe(meta.name)}</strong>
      <div class="mi-meta">${safe(meta.type)} · ${safe(meta.roleLabel)}</div>
    </div>
    <p class="muted" style="margin:0;font-size:12px">${t('trip_visit_lead')}</p>
    <div class="formgroup" style="margin-top:8px"><label>${t('trip_visit_notes')}</label>
      <textarea rows="2" onchange="updateVisitField('${meta.partnerKey}','notes',this.value)">${safe(vc.notes || '')}</textarea></div>
    <div class="formgroup"><label>${t('trip_visit_followups')}</label>
      <textarea rows="2" onchange="updateVisitField('${meta.partnerKey}','followUps',this.value)">${safe(vc.followUps || '')}</textarea></div>
    ${meta.meetingId != null ? `<button class="btn small outline" onclick="openFactoryPrep(${meta.meetingId})">${t('trip_open_visit')}</button>` : ''}`;
  }

  function renderPrepHtml(c, plan, dest, meetings, partner, opts) {
    const hostMode = !!(opts && opts.hostMode);
    const guidance = hostMode
      ? { title: t('trip_host_prep_title'), disclaimer: t('trip_host_prep_lead'), sources: [] }
      : TBCase.travelDocGuidance(c.originCountry, dest.country || c.targetCountry);
    const areas = buildPrepAreas(c, plan, meetings || [], partner);
    const stats = areas.map(a => ({ id: a.id, ...areaStats(plan, a) }));
    const readyAreas = stats.filter(s => s.status === 'completed').length;
    const nextRequired = findNextPrepAction(plan, areas, true);
    const nextOptional = nextRequired ? null : findNextPrepAction(plan, areas, false);
    const next = nextRequired || nextOptional;

    if (prepGroupOpen == null || !areas.some(a => a.id === prepGroupOpen)) {
      const firstIncomplete = stats.find(s => s.status !== 'completed');
      prepGroupOpen = next?.areaId || firstIncomplete?.id || areas[0]?.id || null;
    }

    let nextHtml;
    if (nextRequired) {
      nextHtml = `<div class="trip-prep-next">
          <div class="trip-prep-next-copy">
            <span class="eyebrow">${t('trip_next_action')}</span>
            <strong>${safe(prepItemLabel(nextRequired))}</strong>
            <span class="muted">${safe(nextRequired.areaTitle)} · ${safe(t('trip_pri_required'))}</span>
          </div>
          <button type="button" class="btn small" onclick="toggleTravelPrepReady('${safe(prepStatusId(nextRequired))}');setPrepGroupOpen('${nextRequired.areaId}')">${t('trip_mark_prepared')}</button>
        </div>`;
    } else if (nextOptional) {
      nextHtml = `<div class="trip-prep-next is-optional">
          <div class="trip-prep-next-copy">
            <span class="eyebrow">${t('trip_required_done')}</span>
            <strong>${t('trip_optional_next')}: ${safe(prepItemLabel(nextOptional))}</strong>
            <span class="muted">${safe(nextOptional.areaTitle)}</span>
          </div>
          <button type="button" class="btn small outline" onclick="toggleTravelPrepReady('${safe(prepStatusId(nextOptional))}');setPrepGroupOpen('${nextOptional.areaId}')">${t('trip_mark_prepared')}</button>
        </div>`;
    } else {
      nextHtml = `<div class="trip-prep-next is-ready">
          <div class="trip-prep-next-copy">
            <span class="eyebrow">${t('trip_next_action')}</span>
            <strong>${t('trip_areas_ready_all')}</strong>
            <span class="muted">${safe(dest.city)}, ${safe(dest.country)}</span>
          </div>
        </div>`;
    }

    const filters = [
      { id: 'all', label: t('trip_filter_all') },
      { id: 'todo', label: t('trip_filter_todo') },
      { id: 'prepared', label: t('trip_filter_prepared') },
      { id: 'na', label: t('trip_filter_na') }
    ];

    const areasHtml = areas.map(area => {
      const st = stats.find(s => s.id === area.id) || areaStats(plan, area);
      const open = prepGroupOpen === area.id;
      const required = area.items.filter(i => i.priority === 'required');
      const optional = area.items.filter(i => i.priority !== 'required');
      const showOpt = !!prepShowOptional[area.id] || prepFilter !== 'all';
      const reqRows = required.map(i => renderPrepItemRow(plan, i)).join('');
      const optRows = optional.map(i => renderPrepItemRow(plan, i)).join('');
      const visibleOptCount = optional.filter(i => matchesPrepFilter(prepStatusOf(plan, i))).length;
      return `<div class="trip-prep-area ${open ? 'is-open' : ''} status-${st.status}">
        <button type="button" class="trip-prep-area-head" onclick="setPrepGroupOpen('${area.id}')" aria-expanded="${open ? 'true' : 'false'}">
          <span class="trip-prep-area-title">
            <strong>${safe(area.title)}</strong>
            <span class="trip-prep-area-count">${st.done}/${st.total}</span>
          </span>
          <span class="trip-prep-area-badge">${safe(st.label)}</span>
          <span class="trip-prep-chevron" aria-hidden="true">${open ? '▾' : '▸'}</span>
        </button>
        <div class="trip-prep-area-body" style="display:${open ? '' : 'none'}">
          ${reqRows || (prepFilter === 'all' ? `<p class="mi-meta">${t('trip_area_no_required')}</p>` : '')}
          ${optional.length ? `
            <button type="button" class="trip-prep-optional-toggle" onclick="togglePrepOptional('${area.id}')">
              ${showOpt ? t('trip_hide_optional') : t('trip_show_optional')} (${visibleOptCount})
            </button>
            <div class="trip-prep-optional" style="display:${showOpt ? '' : 'none'}">${optRows}</div>` : ''}
          ${area.bookingNotes ? renderBookingNotesHtml(plan) : ''}
          ${area.id === 'visit' ? renderVisitExtrasHtml(area.visitMeta, plan) : ''}
        </div>
      </div>`;
    }).join('');

    return `<div class="trip-prep">
      <div class="trip-prep-summary">
        <div>
          <strong>${t('trip_areas_progress', { ready: readyAreas, total: areas.length })}</strong>
          <p class="muted">${hostMode ? t('trip_host_prep_lead') : t('trip_prep_lead')}</p>
        </div>
        <div class="trip-prep-progress" aria-hidden="true">
          <span style="width:${Math.round((readyAreas / Math.max(areas.length, 1)) * 100)}%"></span>
        </div>
      </div>
      ${nextHtml}
      <div class="insight trip-prep-guidance">
        <strong>${safe(guidance.title)}</strong>
        <p class="muted" style="font-size:12px;margin:6px 0 0">${safe(guidance.disclaimer || t('trip_prep_lead'))}</p>
        ${guidance.sources?.length ? `<p class="travel-doc-sources" style="margin:8px 0 0">${guidance.sources.map(s => `<a href="${safe(s.url)}" target="_blank" rel="noopener">${safe(s.name)}</a>`).join(' · ')}</p>` : ''}
      </div>
      <div class="trip-prep-filters" role="tablist">
        ${filters.map(f => `<button type="button" class="trip-prep-filter ${prepFilter === f.id ? 'active' : ''}" onclick="setPrepFilter('${f.id}')">${f.label}</button>`).join('')}
      </div>
      <div class="trip-prep-areas">${areasHtml}</div>
    </div>`;
  }

  window.setPrepGroupOpen = function (id) {
    prepGroupOpen = id;
    activeTripTab = 'prep';
    renderTripPlanning();
  };

  window.togglePrepOptional = function (areaId) {
    prepShowOptional[areaId] = !prepShowOptional[areaId];
    renderTripPlanning();
  };

  window.setPrepFilter = function (id) {
    prepFilter = id || 'all';
    renderTripPlanning();
  };

  window.updateTripField = function (field, value) {
    const c = ac();
    const plan = ensureTripPlan(c);
    if (['arrivalDate', 'departureDate', 'accommodationNotes', 'tripNotes', 'purpose', 'startKey', 'destinationCity', 'destinationCountry'].includes(field)) {
      plan[field] = String(value || '').slice(0, field.includes('Date') ? 20 : 2000);
    }
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    if (field === 'startKey' && activeTripTab === 'map') renderTripMap();
  };

  window.updateTripStayLine = function (value) {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    plan.travelNotes = plan.travelNotes || {};
    const raw = String(value || '').trim().slice(0, 200);
    if (!raw) {
      plan.travelNotes.hotel = '';
      plan.travelNotes.hotelArea = '';
    } else {
      const parts = raw.split('·').map(s => s.trim());
      plan.travelNotes.hotel = parts[0] || raw;
      plan.travelNotes.hotelArea = parts[1] || plan.travelNotes.hotelArea || '';
    }
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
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

  window.toggleTravelPrepReady = function (rawId) {
    const c = ac();
    const plan = ensureTripPlan(c);
    let cur = 'not_started';
    if (String(rawId).startsWith('visit:')) {
      const parts = String(rawId).split(':');
      const partnerId = parts[1];
      const itemId = parts.slice(2).join(':');
      cur = (plan.visitChecklists[partnerId]?.items || {})[itemId] || 'not_started';
    } else {
      cur = plan.travelPrep[rawId] || 'not_started';
    }
    setTravelPrepStatus(rawId, cur === 'prepared' ? 'not_started' : 'prepared');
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
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);

    renderFocusedStopStrip();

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
      mapMarkerByStop = {};
      const bounds = [];
      const routePts = [[start.lat, start.lng]];

      L.circleMarker([start.lat, start.lng], { radius: 8, color: '#2f7a81', fillColor: '#7dd3c7', fillOpacity: 0.9 })
        .addTo(markersLayer).bindPopup(safe(displayPlaceName(start.name)) + '<br><em>' + t('trip_map_demo_start') + '</em>');
      bounds.push([start.lat, start.lng]);

      thread.forEach(stop => {
        if (!stopHasCoords(stop)) return;
        const focused = focus && focus.id === stop.id;
        const marker = L.marker([stop.lat, stop.lng], {
          icon: numberedMarkerIcon(stop.seq, focused, stop.kind === 'manual'),
          zIndexOffset: focused ? 600 : 0
        }).addTo(markersLayer);
        const popup = `<strong>${stop.seq}. ${safe(displayPlaceName(stop.title))}</strong><br>${safe(stop.location || t('trip_location_needed'))}<br><em>${stop.kind === 'manual' ? t('trip_stop_manual') : t('trip_map_fictional_pin')}</em>`;
        marker.bindPopup(popup);
        marker.on('click', () => {
          focusedStopId = stop.id;
          updateListFocusClasses();
          renderFocusedStopStrip();
          refreshNearbyPanel();
          refreshMapFocusVisuals(thread);
        });
        mapMarkerByStop[stop.id] = marker;
        bounds.push([stop.lat, stop.lng]);
        routePts.push([stop.lat, stop.lng]);
      });

      if (routePts.length > 1) {
        L.polyline(routePts, {
          color: '#0a7f78',
          weight: 3,
          opacity: 0.65,
          dashArray: '6 8'
        }).addTo(markersLayer);
      }

      const nearby = nearbyPlacesFor(dest, nearbyCategory);
      let focusNearby = null;
      nearby.forEach(p => {
        const isHi = highlightedNearbyId === p.id;
        const color = nearbyCategory === 'dining' ? '#a66b22' : nearbyCategory === 'after' ? '#5a7388' : '#0a7f78';
        const marker = L.circleMarker([p.lat, p.lng], {
          radius: isHi ? 9 : 7,
          color,
          fillColor: color,
          fillOpacity: isHi ? 0.95 : 0.55,
          weight: isHi ? 3 : 1.5
        }).addTo(markersLayer);
        marker.bindPopup(`<strong>${safe(displayPlaceName(p.name))}</strong><br>${safe(t(p.reasonKey))}<br><em>${t('trip_near_demo')}</em>`);
        marker.on('click', () => {
          highlightedNearbyId = p.id;
          refreshNearbyPanel();
        });
        bounds.push([p.lat, p.lng]);
        if (isHi) focusNearby = p;
      });

      if (focusNearby) {
        map.setView([focusNearby.lat, focusNearby.lng], 13);
        setTimeout(() => {
          try {
            markersLayer.eachLayer(layer => {
              if (layer.getLatLng && Math.abs(layer.getLatLng().lat - focusNearby.lat) < 1e-6) layer.openPopup();
            });
          } catch (_) {}
        }, 160);
      } else if (focus && stopHasCoords(focus) && mapMarkerByStop[focus.id]) {
        map.setView([focus.lat, focus.lng], 12);
        setTimeout(() => {
          try { mapMarkerByStop[focus.id].openPopup(); } catch (_) {}
        }, 160);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [28, 28] });
      }
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 120);
    } catch (e) {
      mapEl.innerHTML = `<div class="empty" style="padding:24px">${t('trip_map_failed')}</div>`;
    }
  };

  // Alias used by go('itinerary')
  window.renderTripPlanningPage = window.renderTripPlanning;
})();
