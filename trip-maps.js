/* PartPakt — Business Trip Planning (Leaflet map + case-scoped itinerary) */
(function () {
  let map = null;
  let markersLayer = null;
  /* UX: one job per page — 3 tabs (same on desktop + phone) */
  let activeTripTab = 'agenda';
  let focusedStopId = null; /* meeting id or manual:<id> — shared list+map focus */
  let mapMarkerByStop = {};
  let pendingScrollToMap = false;
  let nearbyCategory = 'dining'; /* dining | stay | after */
  let highlightedNearbyId = null;
  let prepOpenAreas = null; /* Set of open checklist areas; null = not opened yet this visit */
  let nearbyOpen = false;
  let prepFilter = 'all';
  let prepShowOptional = {};
  let tripMapOpen = false; /* phones: map is a toggle; desktop: always beside the plan */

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
      Frankfurt: {
        stay: [
          { id: 'de-fra-stay-1', name: 'Trade Fair District Business Hotel (demo)', reasonKey: 'trip_near_reason_near_meetings', lat: 50.1110, lng: 8.6520, area: 'Westend / Messe' },
          { id: 'de-fra-stay-2', name: 'Hauptbahnhof Transit Stay (demo)', reasonKey: 'trip_near_reason_transit', lat: 50.1070, lng: 8.6640, area: 'Bahnhofsviertel' },
          { id: 'de-fra-stay-3', name: 'Airport Gateway Overnight (demo)', reasonKey: 'trip_near_reason_early_start', lat: 50.0510, lng: 8.5710, area: 'Flughafen' }
        ],
        dining: [
          { id: 'de-fra-dine-1', name: 'Sachsenhausen client dinner (demo)', reasonKey: 'trip_near_reason_client_dinner', lat: 50.1030, lng: 8.6870, area: 'Sachsenhausen' },
          { id: 'de-fra-dine-2', name: 'Business lunch near Messe (demo)', reasonKey: 'trip_near_reason_business_lunch', lat: 50.1120, lng: 8.6560, area: 'Westend' },
          { id: 'de-fra-dine-3', name: 'Quiet partner table (demo)', reasonKey: 'trip_near_reason_quiet_talk', lat: 50.1150, lng: 8.6800, area: 'Innenstadt' }
        ],
        after: [
          { id: 'de-fra-after-1', name: 'Main riverside walk (demo)', reasonKey: 'trip_near_reason_short_walk', lat: 50.1080, lng: 8.6800, area: 'Mainkai' },
          { id: 'de-fra-after-2', name: 'Hotel lounge wind-down (demo)', reasonKey: 'trip_near_reason_after_hours', lat: 50.1110, lng: 8.6520, area: 'Westend / Messe' },
          { id: 'de-fra-after-3', name: 'Römerberg old town area (demo)', reasonKey: 'trip_near_reason_local_context', lat: 50.1106, lng: 8.6821, area: 'Altstadt' }
        ]
      },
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

  /**
   * Why there is no trip yet, and the one thing to do next.
   * none → propose in person · pending → confirm it · online only → no trip needed · done → follow-up.
   */
  function tripStateHtml(c) {
    const all = (window.state.meetings || []).filter(m => TBCase.meetingBelongsToCase(m, c?.id) && m.status !== 'Cancelled');
    const pending = all.find(m => m.format === 'in_person' && m.status !== 'Confirmed' && m.status !== 'Completed');
    const done = all.find(m => m.format === 'in_person' && m.status === 'Completed');
    const btn = (label, onclick, outline) => `<button type="button" class="btn${outline ? ' outline' : ''}" onclick="${onclick}">${label}</button>`;
    let title, body, actions;
    if (pending) {
      const co = meetingCompany(pending);
      const pname = co?.name ? displayPlaceName(co.name) : '';
      title = pname ? t('trip_st_pending_t', { partner: pname }) : t('trip_st_pending_t0');
      body = t('trip_st_pending_b', { title: pending.title || '', date: pending.date || '' });
      actions = btn(t('trip_st_open_meeting'), 'openMeetingsTab()');
    } else if (done) {
      title = t('trip_st_done_t');
      body = t('trip_st_done_b');
      actions = btn(t('trip_st_followup'), "openPartnerTab('meetings','results')") + btn(t('trip_st_propose'), "openMeetingsTab('in_person')", true);
    } else if (all.length) {
      title = t('trip_st_online_t');
      body = t('trip_st_online_b');
      actions = btn(t('trip_st_followup'), "openPartnerTab('meetings','results')") + btn(t('trip_st_propose'), "openMeetingsTab('in_person')", true);
    } else if (!(c?.selectedPartners || []).length) {
      title = t('trip_st_none_t');
      body = t('trip_st_nopartner_b');
      actions = btn(t('trip_st_choose_partner'), "go('partners')");
    } else {
      title = t('trip_st_none_t');
      body = t('trip_st_none_b');
      actions = btn(t('trip_st_propose'), "openMeetingsTab('in_person')");
    }
    return `<div class="trip-state">
      <h2>${safe(title)}</h2>
      <p>${safe(body)}</p>
      <div class="trip-state-actions">${actions}</div>
    </div>`;
  }

  /* ---------- dates, time zones, icons ---------- */
  const LOCALES = { en: 'en-GB', de: 'de-DE', id: 'id-ID' };
  function uiLocale() { return LOCALES[(window.state && state.lang) || 'en'] || 'en-GB'; }
  function isoOk(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')); }
  function isoToUtcMs(iso) { const p = iso.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function addDaysIso(iso, n) { return new Date(isoToUtcMs(iso) + n * 86400000).toISOString().slice(0, 10); }
  function daysBetweenIso(a, b) { return Math.round((isoToUtcMs(b) - isoToUtcMs(a)) / 86400000); }
  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** A calendar date in the interface language. Plain text (Intl output), escape before use in HTML. */
  function fmtDay(iso, opts) {
    if (!isoOk(iso)) return String(iso || '');
    try {
      return new Intl.DateTimeFormat(uiLocale(), { timeZone: 'UTC', ...(opts || { weekday: 'short', day: 'numeric', month: 'short' }) })
        .format(new Date(isoToUtcMs(iso)));
    } catch (_) { return iso; }
  }

  function fmtRange(a, b) {
    if (!isoOk(a)) return '';
    if (!isoOk(b) || a === b) return fmtDay(a, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    return `${fmtDay(a, { day: 'numeric', month: 'short' })} – ${fmtDay(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  function zoneOffsetMin(tz, ms) {
    try {
      const p = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date(ms));
      const g = k => Number(p.find(x => x.type === k)?.value || 0);
      return Math.round((Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - ms) / 60000);
    } catch (_) { return 0; }
  }

  /** The instant of a wall-clock date + time in a zone (the meeting is stored as business-local time). */
  function wallToUtcMs(date, time, tz) {
    if (!isoOk(date)) return null;
    const hm = String(time || '12:00').split(':').map(Number);
    const guess = isoToUtcMs(date) + ((hm[0] || 0) * 60 + (hm[1] || 0)) * 60000;
    let ms = guess - zoneOffsetMin(tz, guess) * 60000;
    ms = guess - zoneOffsetMin(tz, ms) * 60000;
    return ms;
  }

  function fmtClock(ms, tz) {
    try {
      return new Intl.DateTimeFormat(uiLocale(), { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
    } catch (_) { return ''; }
  }

  function isoInZone(ms, tz) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
    } catch (_) { return ''; }
  }

  function countryName(country) {
    return typeof countryLabel === 'function' ? countryLabel(country) : country;
  }

  /* Lucide stroke icons, from the shared path table below */
  function tripIcon(key, size) {
    const s = size || 16;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DOC_SVG_PATHS[key] || DOC_SVG_PATHS.file}</svg>`;
  }

  /* ---------- A. trip header ---------- */
  function tzDiffText(homeCountry, destCountry, refMs) {
    if (!homeCountry || !destCountry || homeCountry === destCountry) return '';
    const ms = refMs || Date.now();
    const diff = (zoneOffsetMin(zoneForCountry(destCountry), ms) - zoneOffsetMin(zoneForCountry(homeCountry), ms)) / 60;
    const vars = { place: cityLabelForCountry(destCountry), home: cityLabelForCountry(homeCountry), h: String(Math.abs(diff)) };
    if (!diff) return t('trip_hero_tz_same', vars);
    return t(diff > 0 ? 'trip_hero_tz_ahead' : 'trip_hero_tz_behind', vars);
  }

  function countdownText(iso) {
    if (!isoOk(iso)) return '';
    const n = daysBetweenIso(todayIso(), iso);
    if (n < 0) return t('trip_hero_past');
    if (n === 0) return t('trip_hero_today');
    if (n === 1) return t('trip_hero_tomorrow');
    return t('trip_hero_in_days', { n });
  }

  /** Required items done, and the next one. A host does not travel: only the visit confirmations count. */
  function prepProgress(c, plan, meetings, partner, hostMode) {
    const areas = buildPrepAreas(c, plan, meetings, partner).filter(a => !hostMode || a.id === 'visit');
    let done = 0;
    let total = 0;
    areas.forEach(a => a.items.filter(i => i.priority === 'required').forEach(i => {
      total += 1;
      if (isPrepDone(prepStatusOf(plan, i))) done += 1;
    }));
    return { done, total, next: findNextPrepAction(plan, areas, true) };
  }

  function renderTripHeroHtml(c, partner, dest, meetings, plan, opts) {
    const hostMode = !!opts.hostMode;
    const homeCountry = opts.homeCountry;
    const m = meetings[0];
    const last = meetings[meetings.length - 1];
    const co = meetingCompany(m) || partner;
    const partnerName = displayPlaceName(co?.name || partner?.name || '');
    const prog = prepProgress(c, plan, meetings, partner, hostMode);
    const range = hostMode
      ? fmtRange(m.date, last.date)
      : fmtRange(plan.arrivalDate || m.date, plan.departureDate || last.date);
    const countdown = countdownText(hostMode ? m.date : (plan.arrivalDate || m.date));
    const tz = hostMode ? '' : tzDiffText(homeCountry, dest.country, wallToUtcMs(m.date, m.time, zoneForCountry(dest.country)));
    const facts = [
      range && { icon: 'calendar', text: range },
      countdown && { icon: 'clock', text: countdown },
      tz && { icon: 'globe', text: tz },
      !hostMode && (() => {
        const h = tripHotel(plan);
        const nights = h ? hotelStay(plan).nights : '';
        return { icon: 'building', text: h ? [displayPlaceName(h.name), nights].filter(Boolean).join(' · ') : t('trip_hero_no_hotel'), action: 'goTripHotel()', todo: !h };
      })(),
      prog.total && { icon: 'check', text: t('trip_hero_prep', { done: prog.done, total: prog.total }) }
    ].filter(Boolean);
    const next = prog.next
      ? `<button type="button" class="btn" onclick="openTripPrepArea('${safe(prog.next.areaId)}')">${safe(t('trip_hero_next', { item: prepItemLabel(prog.next) }))}</button>`
      : `<span class="trip-hero-ready">${tripIcon('check')}<span>${t('trip_hero_all_ready')}</span></span>`;
    const title = hostMode
      ? safe(t('trip_hero_host_title', { partner: partnerName }))
      : `${safe(countryName(homeCountry))} → ${safe(dest.city)}`;
    const sub = hostMode
      ? [productLabel(c), dest.city].filter(Boolean).join(' · ')
      : [partnerName, productLabel(c)].filter(Boolean).join(' · ');
    return `<section class="trip-hero" aria-labelledby="tripHeroTitle">
      <div class="trip-hero-main">
        <span class="trip-hero-eyebrow">${tripIcon(hostMode ? 'handshake' : 'plane', 14)}<span>${hostMode ? t('trip_hero_host_eyebrow') : t('trip_hero_eyebrow')}</span></span>
        <h2 class="trip-hero-title" id="tripHeroTitle">${title}</h2>
        ${sub ? `<p class="trip-hero-sub">${safe(sub)}</p>` : ''}
        <ul class="trip-hero-facts" aria-label="${t('trip_hero_facts')}">
          ${facts.map(f => f.action
            ? `<li class="is-action${f.todo ? ' is-todo' : ''}"><button type="button" onclick="${f.action}">${tripIcon(f.icon)}<span>${safe(f.text)}</span></button></li>`
            : `<li>${tripIcon(f.icon)}<span>${safe(f.text)}</span></li>`).join('')}
        </ul>
      </div>
      <div class="trip-hero-actions">
        ${next}
        <button type="button" class="linklike" onclick="openMeetingsTab()">${t('trip_back_meeting')}</button>
        <button type="button" class="linklike" onclick="openFactoryPrep(${Number(m.id)})">${t('trip_open_visit')}</button>
      </div>
    </section>`;
  }

  window.openTripPrepArea = function (areaId) {
    prepOpenAreas = new Set(areaId ? [String(areaId)] : []);
    activeTripTab = 'prep';
    renderTripPlanning();
    const tabs = document.querySelector('#tripWorkspace .tabs');
    if (tabs && tabs.scrollIntoView) {
      try { tabs.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
    }
  };

  /* ---------- C. travel legs on the timeline ---------- */
  function tripLegs(plan) {
    const n = plan.travelNotes || {};
    const a = isoOk(plan.arrivalDate) ? plan.arrivalDate : '';
    const d = isoOk(plan.departureDate) ? plan.departureDate : a;
    const legs = [
      { id: 'flight_out', date: a, order: 1, icon: 'plane', title: t('trip_leg_flight_out'), value: n.flights || '', field: 'flights', prep: 'flight', ph: t('trip_leg_add_flight') },
      { id: 'transfer', date: a, order: 2, icon: 'car', title: t('trip_leg_transfer'), value: n.transfers || '', field: 'transfers', prep: 'airport_transfer', ph: t('trip_leg_add_transfer') }
    ];
    if (n.hotel) {
      legs.push({ id: 'checkout', date: isoOk(n.checkOut) ? n.checkOut : d, order: 97, icon: 'building', title: t('trip_leg_checkout'), value: n.hotel, readonly: true });
    }
    legs.push({ id: 'flight_back', date: d, order: 98, icon: 'plane', title: t('trip_leg_flight_back'), value: n.flightBack || '', field: 'flightBack', prep: 'flight', ph: t('trip_leg_add_flight_back') });
    return legs;
  }

  function renderLegHtml(leg) {
    const set = !!leg.value;
    const head = `<span class="trip-leg-icon">${tripIcon(leg.icon, 16)}</span>
      <span class="trip-leg-main">
        <span class="trip-leg-kicker">${safe(leg.title)}</span>
        <strong>${safe(set ? leg.value : leg.ph)}</strong>
      </span>`;
    if (leg.readonly) return `<div class="trip-leg is-set is-static">${head}</div>`;
    const inputId = 'tripLeg_' + leg.id;
    return `<details class="trip-leg ${set ? 'is-set' : 'is-todo'}">
      <summary>${head}<span class="trip-leg-edit">${set ? t('trip_leg_edit') : t('trip_leg_add')}</span></summary>
      <div class="trip-leg-form">
        <label for="${inputId}">${safe(leg.title)}</label>
        <div class="trip-leg-row">
          <input id="${inputId}" value="${safe(leg.raw != null ? leg.raw : leg.value)}" placeholder="${safe(t('trip_leg_ph_' + leg.id))}" maxlength="200"
            onkeydown="if(event.key==='Enter'){event.preventDefault();saveTripLeg('${leg.field}','${leg.prep}','${inputId}')}">
          <button type="button" class="btn small" onclick="saveTripLeg('${leg.field}','${leg.prep}','${inputId}')">${t('trip_leg_save')}</button>
        </div>
      </div>
    </details>`;
  }

  /* ---------- Hotels: choose a partner hotel (demo), request it, see it on the map ---------- */
  /* Demo traits for the fictional hotels in NEARBY_DEMO — illustrative, not real offers. */
  const HOTEL_DEMO_TRAITS = [
    { price: 'trip_price_mid', features: ['trip_hf_meeting_room', 'trip_hf_invoice', 'trip_hf_breakfast'] },
    { price: 'trip_price_upper', features: ['trip_hf_shuttle', 'trip_hf_meeting_room', 'trip_hf_wifi'] },
    { price: 'trip_price_budget', features: ['trip_hf_quiet', 'trip_hf_invoice', 'trip_hf_breakfast'] }
  ];

  function demoHotels(dest) {
    return nearbyPlacesFor(dest, 'stay').map((p, i) => ({ ...p, ...HOTEL_DEMO_TRAITS[i % HOTEL_DEMO_TRAITS.length] }));
  }

  function kmBetween(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }

  function fmtKm(km) {
    try { return new Intl.NumberFormat(uiLocale(), { maximumFractionDigits: 1 }).format(km); } catch (_) { return km.toFixed(1); }
  }

  function nightsText(a, b) {
    if (!isoOk(a) || !isoOk(b)) return '';
    const n = daysBetweenIso(a, b);
    if (n <= 0) return '';
    return n === 1 ? t('trip_nights_one') : t('trip_nights', { n });
  }

  /** The chosen hotel. A hotel typed before this step existed (travelNotes only) counts as one the user booked. */
  function tripHotel(plan) {
    if (plan.hotel && plan.hotel.name) return plan.hotel;
    const n = plan.travelNotes || {};
    if (n.hotel) return { own: true, name: n.hotel, area: n.hotelArea || '', status: n.bookingRef ? 'confirmed' : 'chosen', ref: n.bookingRef || '' };
    return null;
  }

  function hotelStay(plan) {
    const n = plan.travelNotes || {};
    const a = isoOk(n.checkIn) ? n.checkIn : plan.arrivalDate;
    const d = isoOk(n.checkOut) ? n.checkOut : plan.departureDate;
    return { a, d, nights: nightsText(a, d), range: fmtRange(a, d) };
  }

  function hotelCardHtml(h, meetingPoint, partnerName) {
    const km = kmBetween(h, meetingPoint);
    const where = [h.area, km != null ? t('trip_hotel_dist', { km: fmtKm(km), place: partnerName }) : ''].filter(Boolean).join(' · ');
    return `<article class="trip-hotel-card">
      <div class="trip-hotel-media"><img src="${safe(h.image)}" alt="" loading="lazy" decoding="async" width="320" height="180">
        <span class="trip-hotel-badge">${t('trip_hotel_partner')}</span></div>
      <div class="trip-hotel-body">
        <strong>${safe(displayPlaceName(h.name))}</strong>
        <span class="trip-hotel-where">${safe(where)}</span>
        <span class="trip-hotel-price">${t(h.price)}</span>
        <ul class="trip-hotel-features">${h.features.map(f => `<li>${t(f)}</li>`).join('')}</ul>
        <p class="trip-hotel-referral">${safe(t('trip_hotel_referral'))}</p>
        <div class="trip-hotel-actions">
          <button type="button" class="btn small" onclick="selectTripHotel('${safe(h.id)}')">${t('trip_hotel_select')}</button>
          <button type="button" class="btn small outline" onclick="showHotelOnMap('${safe(h.id)}')">${t('trip_show_on_map')}</button>
        </div>
      </div>
    </article>`;
  }

  function hotelStatusActionsHtml(h) {
    if (h.status === 'confirmed') {
      return h.ref ? `<p class="trip-hotel-line">${safe(t('trip_hotel_ref_line', { ref: h.ref }))}</p>` : '';
    }
    const refForm = `<div class="trip-hotel-ref">
        <label for="tripHotelRef">${t('trip_hotel_ref')}</label>
        <div class="trip-leg-row">
          <input id="tripHotelRef" maxlength="80" value="${safe(h.ref || '')}" placeholder="${t('trip_hotel_ref_ph')}">
          <button type="button" class="btn small" onclick="confirmTripHotel()">${t('trip_hotel_mark_confirmed')}</button>
        </div>
      </div>`;
    if (h.own || h.status === 'requested') {
      const req = h.request
        ? `<p class="trip-hotel-line">${safe([t('trip_room_' + h.request.room), t('trip_hotel_guests_n', { n: h.request.guests }), h.request.invoice ? t('trip_hf_invoice') : ''].filter(Boolean).join(' · '))}</p>`
        : '';
      return req + refForm;
    }
    return `<details class="trip-hotel-request">
      <summary class="btn">${t('trip_hotel_request')}</summary>
      <div class="trip-hotel-request-body">
        <div class="trip-hotel-request-grid">
          <div class="formgroup"><label for="tripHotelGuests">${t('trip_hotel_guests')}</label>
            <input id="tripHotelGuests" type="number" min="1" max="9" value="1"></div>
          <div class="formgroup"><label for="tripHotelRoom">${t('trip_hotel_room')}</label>
            <select id="tripHotelRoom"><option value="single">${t('trip_room_single')}</option><option value="double">${t('trip_room_double')}</option></select></div>
        </div>
        <label class="trip-hotel-check"><input id="tripHotelInvoice" type="checkbox" checked> ${t('trip_hotel_invoice')}</label>
        <button type="button" class="btn small" onclick="requestTripHotel()">${t('trip_hotel_send')}</button>
      </div>
    </details>`;
  }

  /** Day 1: the hotel step — a picker until a hotel is chosen, then a booking card with its status. */
  function renderHotelStepHtml(plan, dest, meetings) {
    const co = meetings[0] ? meetingCompany(meetings[0]) : null;
    const meetingPoint = co && co.lat != null ? { lat: co.lat, lng: co.lng } : null;
    const partnerName = displayPlaceName(co?.name || '');
    const h = tripHotel(plan);
    const icon = `<span class="trip-leg-icon">${tripIcon('building', 16)}</span>`;
    if (!h) {
      return `<section class="trip-hotel" id="tripHotel" aria-labelledby="tripHotelTitle">
        <div class="trip-hotel-head">${icon}
          <span class="trip-leg-main">
            <span class="trip-leg-kicker">${t('trip_leg_checkin')}</span>
            <strong id="tripHotelTitle">${t('trip_hotel_choose_t')}</strong>
            <span class="trip-hotel-lead">${t('trip_hotel_choose_b')}</span>
          </span>
        </div>
        <div class="trip-hotel-list">${demoHotels(dest).map(x => hotelCardHtml(x, meetingPoint, partnerName)).join('')}</div>
        <details class="trip-hotel-own">
          <summary>${t('trip_hotel_own')}</summary>
          <div class="trip-leg-row">
            <input id="tripHotelOwn" maxlength="120" placeholder="${t('trip_leg_ph_checkin')}" aria-label="${t('trip_leg_ph_checkin')}">
            <button type="button" class="btn small" onclick="saveOwnHotel()">${t('trip_leg_save')}</button>
          </div>
        </details>
        <p class="trip-hotel-note">${t('trip_hotel_demo_note')}</p>
      </section>`;
    }
    const stay = hotelStay(plan);
    const km = kmBetween(h, meetingPoint);
    const where = [h.area, km != null ? t('trip_hotel_dist', { km: fmtKm(km), place: partnerName }) : ''].filter(Boolean).join(' · ');
    const status = h.status === 'confirmed' ? 'confirmed' : h.status === 'requested' ? 'requested' : 'chosen';
    return `<section class="trip-hotel is-chosen" id="tripHotel" aria-labelledby="tripHotelTitle">
      <div class="trip-hotel-booked">
        ${h.image ? `<img class="trip-hotel-thumb" src="${safe(h.image)}" alt="" loading="lazy" decoding="async" width="160" height="120">` : icon}
        <div class="trip-hotel-booked-main">
          <span class="trip-leg-kicker">${t('trip_hotel_your')}${h.own ? ` · ${t('trip_hotel_own_badge')}` : ` · ${t('trip_hotel_partner')}`}</span>
          <strong id="tripHotelTitle">${safe(displayPlaceName(h.name))}</strong>
          ${where ? `<span class="trip-hotel-where">${safe(where)}</span>` : ''}
          ${stay.range ? `<span class="trip-hotel-where">${safe([stay.nights, stay.range].filter(Boolean).join(' · '))}</span>` : ''}
          <span class="trip-hotel-status is-${status}">${t('trip_hotel_st_' + status)}</span>
        </div>
      </div>
      ${hotelStatusActionsHtml(h)}
      <div class="trip-hotel-foot">
        <button type="button" class="linklike" onclick="changeTripHotel()">${t('trip_hotel_change')}</button>
        ${h.own ? '' : `<span class="trip-hotel-note">${t('trip_hotel_demo_note')}</span>`}
      </div>
    </section>`;
  }

  function hotelSaved(c, plan, msgKey) {
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    if (msgKey) toast(t(msgKey));
    activeTripTab = 'agenda';
    renderTripPlanning();
    const el = byId('tripHotel');
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} }
  }

  function syncHotelNotes(plan) {
    const h = plan.hotel;
    plan.travelNotes = plan.travelNotes || {};
    plan.travelNotes.hotel = h ? h.name : '';
    plan.travelNotes.hotelArea = h ? (h.area || '') : '';
    plan.travelNotes.bookingRef = h ? (h.ref || '') : '';
    if (h) {
      if (!isoOk(plan.travelNotes.checkIn) && isoOk(plan.arrivalDate)) plan.travelNotes.checkIn = plan.arrivalDate;
      if (!isoOk(plan.travelNotes.checkOut) && isoOk(plan.departureDate)) plan.travelNotes.checkOut = plan.departureDate;
      plan.travelPrep.hotel = 'prepared';
      if (plan.travelNotes.checkIn && plan.travelNotes.checkOut) plan.travelPrep.checkin = 'prepared';
      if (h.area) plan.travelPrep.hotel_area = 'prepared';
    }
  }

  window.selectTripHotel = function (id) {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    const dest = destinationFromMeetings(c, eligibleMeetings(c));
    const h = demoHotels(dest).find(x => x.id === id);
    if (!h) return;
    plan.hotel = { id: h.id, name: displayPlaceName(h.name), area: h.area, lat: h.lat, lng: h.lng, image: h.image, status: 'chosen', ref: '', own: false };
    // A stay added earlier from the nearby list is now the hotel itself
    plan.activities = (plan.activities || []).filter(a => !(a.nearbyId && a.type === 'lodging'));
    syncHotelNotes(plan);
    plan.startKey = 'my_hotel';
    hotelSaved(c, plan, 'toast_trip_hotel_chosen');
  };

  window.saveOwnHotel = function () {
    const c = ac();
    if (!c) return;
    const name = String(byId('tripHotelOwn')?.value || '').trim().slice(0, 120);
    if (!name) return;
    const plan = ensureTripPlan(c);
    plan.hotel = { own: true, name, area: '', status: 'chosen', ref: '' };
    syncHotelNotes(plan);
    if (plan.startKey === 'my_hotel') plan.startKey = '';
    hotelSaved(c, plan, 'toast_trip_hotel_chosen');
  };

  window.requestTripHotel = function () {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    if (!plan.hotel) return;
    const guests = Math.min(9, Math.max(1, Number(byId('tripHotelGuests')?.value) || 1));
    const room = byId('tripHotelRoom')?.value === 'double' ? 'double' : 'single';
    plan.hotel.request = { guests, room, invoice: !!byId('tripHotelInvoice')?.checked, at: new Date().toISOString() };
    plan.hotel.status = 'requested';
    hotelSaved(c, plan, 'toast_trip_hotel_requested');
  };

  window.confirmTripHotel = function () {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    if (!plan.hotel) plan.hotel = tripHotel(plan);
    if (!plan.hotel) return;
    plan.hotel.ref = String(byId('tripHotelRef')?.value || '').trim().slice(0, 80);
    plan.hotel.status = 'confirmed';
    syncHotelNotes(plan);
    if (plan.hotel.ref) plan.travelPrep.hotel_ref = 'prepared';
    hotelSaved(c, plan, 'toast_trip_hotel_confirmed');
  };

  window.changeTripHotel = function () {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    plan.hotel = null;
    syncHotelNotes(plan);
    if (plan.startKey === 'my_hotel') plan.startKey = '';
    hotelSaved(c, plan, '');
  };

  window.showHotelOnMap = function (id) {
    nearbyCategory = 'stay';
    showNearbyOnMap(id);
  };

  window.goTripHotel = function () {
    activeTripTab = 'agenda';
    renderTripPlanning();
    const el = byId('tripHotel');
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} }
  };

  /** Filling in a leg is the booking note; it also ticks the matching Preparation item. */
  window.saveTripLeg = function (field, prepId, inputId) {
    if (!['flights', 'flightBack', 'transfers'].includes(field)) return;
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    const val = String(byId(inputId)?.value || '').trim().slice(0, 200);
    plan.travelNotes = plan.travelNotes || {};
    plan.travelNotes[field] = val;
    if (val && prepId && plan.travelPrep[prepId] !== 'prepared') plan.travelPrep[prepId] = 'prepared';
    plan.updatedAt = new Date().toISOString();
    touchCase(c); persist();
    toast(t('toast_trip_leg_saved'));
    renderTripPlanning();
  };

  /* ---------- B. plan and map side by side ---------- */
  function renderPlanSplitHtml(c, meetings, plan, dest, opts) {
    return `<div class="trip-plan${tripMapOpen ? ' map-open' : ''}" id="tripPlan">
      <button type="button" class="btn small outline trip-map-toggle" aria-controls="tripPlanMap" aria-expanded="${tripMapOpen ? 'true' : 'false'}"
        onclick="toggleTripMap()">${tripIcon('map')}<span>${tripMapOpen ? t('trip_map_hide') : t('trip_map_show')}</span></button>
      <aside class="trip-plan-map" id="tripPlanMap" aria-label="${t('trip_sec_map')}">
        <div class="trip-map-block">${renderMapShellHtml(dest, plan)}</div>
      </aside>
      <div class="trip-plan-list">${renderAgendaPanelHtml(c, meetings, plan, dest, opts)}</div>
    </div>`;
  }

  function mapPaneVisible() {
    const el = byId('tripPlanMap');
    return !!(el && el.offsetParent !== null);
  }

  window.toggleTripMap = function () {
    tripMapOpen = !tripMapOpen;
    const wrap = byId('tripPlan');
    if (!wrap) { renderTripPlanning(); return; }
    wrap.classList.toggle('map-open', tripMapOpen);
    const btn = wrap.querySelector('.trip-map-toggle');
    if (btn) {
      btn.setAttribute('aria-expanded', tripMapOpen ? 'true' : 'false');
      const label = btn.querySelector('span');
      if (label) label.textContent = tripMapOpen ? t('trip_map_hide') : t('trip_map_show');
    }
    if (tripMapOpen) setTimeout(() => { if (mapPaneVisible()) renderTripMap(); }, 30);
    else destroyMap();
  };

  function eligibleMeetings(c) {
    return TBCase.tripEligibleMeetings(window.state.meetings || [], c?.id);
  }

  function meetingCompany(m) {
    return companies.find(x => x.id === m.companyId || x.id === Number(m.companyId));
  }

  /**
   * Where the trip goes, recomputed on every render. The location typed in the meeting
   * form is the single source; without one, the partner's city is used and labelled as such.
   */
  function destinationFromMeetings(c, meetings) {
    const typed = meetings.find(m => (m.location || '').trim());
    if (typed) {
      const co = meetingCompany(typed);
      return { city: typed.location.trim(), country: co?.country || c.targetCountry || '', typed: true };
    }
    const first = meetings[0] && meetingCompany(meetings[0]);
    if (first) return { city: first.city, country: first.country, partnerBased: true };
    const partner = resolvePartner(c);
    if (partner) return { city: partner.city, country: partner.country, partnerBased: true };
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

  function formatLocalTime(m, destCountry, opts) {
    const destTz = zoneForCountry(destCountry);
    const destCity = cityLabelForCountry(destCountry);
    const homeCountry = opts?.homeCountry || null;
    const timeOnly = !!opts?.timeOnly;
    let ms = (m?.date && m?.time) ? wallToUtcMs(m.date, m.time, destTz) : null;
    if (ms == null) {
      const utc = meetingUtcDate(m);
      if (utc) ms = utc.getTime();
    }

    let primary;
    if (m?.date && m?.time) {
      primary = timeOnly
        ? `${safe(m.time)} · ${safe(destCity)}`
        : `${safe(fmtDay(m.date))} · ${safe(m.time)} · ${safe(destCity)}`;
    } else if (ms != null) {
      primary = `${safe(fmtDay(isoInZone(ms, destTz)))} · ${safe(fmtClock(ms, destTz))} · ${safe(destCity)}`;
    } else if (m?.proposedAt) {
      primary = `${safe(String(m.proposedAt).replace('T', ' ').slice(0, 16))} · ${safe(destCity)}`;
    } else {
      primary = '—';
    }

    if (homeCountry && homeCountry !== destCountry && ms != null) {
      const homeTz = zoneForCountry(homeCountry);
      const homeDay = isoInZone(ms, homeTz);
      const when = fmtClock(ms, homeTz) + (homeDay !== isoInZone(ms, destTz) ? ` (${fmtDay(homeDay)})` : '');
      return `${primary}<span class="trip-time-home">${safe(t('trip_your_time', { place: cityLabelForCountry(homeCountry), when }))}</span>`;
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

  /** First visit: a traveller arrives the day before the first meeting and leaves the day after the last; a host needs only the visit days. */
  function seedTripDatesFromMeetings(plan, meetings, hostMode) {
    const dates = (meetings || []).map(m => m.date).filter(isoOk).sort();
    if (!dates.length) return plan;
    const pad = hostMode ? 0 : 1;
    if (!plan.arrivalDate) plan.arrivalDate = addDaysIso(dates[0], -pad);
    if (!plan.departureDate) plan.departureDate = addDaysIso(dates[dates.length - 1], pad);
    return plan;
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
      try { map.stop(); map.closePopup(); map.off(); } catch (e) {}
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
    if (el && el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      if (r.height && r.top >= 0 && r.bottom <= (window.innerHeight || 0)) return;
    }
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
    if (plan.startKey === 'my_hotel') {
      const h = plan.hotel;
      if (h && h.lat != null && h.lng != null) return { name: h.name, lat: h.lat, lng: h.lng, mine: true };
      plan.startKey = '';
    }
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
    if (id === 'map') { tripMapOpen = true; id = 'agenda'; }
    activeTripTab = id;
    renderTripPlanning();
  };

  window.openTripMapPage = function (rawId) {
    if (rawId) focusedStopId = String(rawId);
    pendingScrollToMap = true;
    tripMapOpen = true;
    activeTripTab = 'agenda';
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
    plan.destinationCity = dest.city;
    plan.destinationCountry = dest.country;
    const hostMode = isHostRole(c, dest);
    const homeCountry = homeCountryOf(c);
    seedTripDatesFromMeetings(plan, meetings, hostMode);

    if (!plan.purpose) {
      plan.purpose = t('trip_purpose_default', {
        product: productLabel(c) || 'automotive parts',
        partner: displayPlaceName(partner?.name || '') || t('trip_partner_tbd')
      });
    }

    if (byId('tripPageTitle')) byId('tripPageTitle').textContent = t('itinerary_h1');
    // The trip header (or the state card) says where things stand; the page lead would repeat it.
    if (byId('tripPageLead')) {
      byId('tripPageLead').textContent = '';
      byId('tripPageLead').hidden = true;
    }
    if (byId('tripCaseStrip')) byId('tripCaseStrip').innerHTML = '';

    const node = byId('tripWorkspace');
    if (!node) return;

    if (!meetings.length) {
      destroyMap();
      node.innerHTML = tripStateHtml(c);
      return;
    }

    const tabs = [
      { id: 'agenda', label: t('trip_sec_plan'), hint: t('trip_sec_agenda_hint') },
      { id: 'details', label: t('trip_sec_details'), hint: t('trip_sec_details_hint') },
      { id: 'prep', label: t('trip_sec_prep_combined'), hint: t('trip_sec_prep_hint') }
    ];
    if (activeTripTab === 'map') { tripMapOpen = true; activeTripTab = 'agenda'; }
    if (!tabs.some(tab => tab.id === activeTripTab)) activeTripTab = 'agenda';

    const panels = {
      agenda: () => renderPlanSplitHtml(c, meetings, plan, dest, { hostMode, homeCountry }),
      details: () => renderOverviewHtml(c, partner, dest, meetings, plan, { hostMode }),
      prep: () => renderPrepHtml(c, plan, dest, meetings, partner, { hostMode })
    };

    const activePanel = (panels[activeTripTab] || panels.agenda)();

    destroyMap();
    node.innerHTML = `
      ${renderTripHeroHtml(c, partner, dest, meetings, plan, { hostMode, homeCountry })}
      <div class="tabs" role="tablist" aria-label="${t('itinerary_h1')}">
        ${tabs.map(tab => `
          <button type="button" class="tab ${activeTripTab === tab.id ? 'active' : ''}"
            role="tab" id="trip-tab-${tab.id}" aria-selected="${activeTripTab === tab.id ? 'true' : 'false'}"
            aria-controls="trip-panel-${tab.id}" onclick="setTripTab('${tab.id}')">${tab.label}</button>`).join('')}
      </div>
      <div class="card trip-tab-panel" role="tabpanel" id="trip-panel-${activeTripTab}" aria-labelledby="trip-tab-${activeTripTab}">
        ${activePanel}
      </div>
      <div class="trip-actions">
        <button class="btn" onclick="saveTripPlan()">${t('trip_save')}</button>
        <button class="btn outline" onclick="openPartnerTab('meetings','results')">${t('trip_continue_followup')}</button>
      </div>`;

    // Keep legacy hidden fields in sync for any leftover listeners
    if (byId('tripCity')) byId('tripCity').value = dest.city;
    if (byId('tripDate') && plan.arrivalDate) byId('tripDate').value = plan.arrivalDate;
    if (byId('tripStart')) byId('tripStart').value = plan.startKey;

    if (activeTripTab === 'agenda') {
      setTimeout(() => {
        if (!mapPaneVisible()) { pendingScrollToMap = false; return; }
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

  /** Places already put on the plan are not suggested again. */
  function addedNearbyIds() {
    const c = ac();
    const plan = c ? ensureTripPlan(c) : { activities: [] };
    return new Set((plan.activities || []).map(x => x.nearbyId).filter(Boolean));
  }

  function nearbyCardHtml(p, opts) {
    const active = highlightedNearbyId === p.id;
    const added = opts.added.has(p.id);
    const dateArg = opts.date ? `,'${safe(opts.date)}'` : '';
    return `<article class="trip-near-card ${active ? 'is-active' : ''}" data-near-id="${safe(p.id)}">
      <div class="trip-near-card-media">
        <img src="${safe(p.image)}" alt="" loading="lazy" decoding="async" width="320" height="180">
      </div>
      <div class="trip-near-card-body">
        <div class="trip-near-card-main">
          <strong>${safe(displayPlaceName(p.name))}</strong>
          <span class="trip-near-reason">${safe(t(p.reasonKey))} · ${safe(p.area)}</span>
        </div>
        <div class="trip-near-card-actions">
          <button type="button" class="btn small outline" onclick="showNearbyOnMap('${safe(p.id)}')">${t('trip_show_on_map')}</button>
          ${opts.stay
            ? `<button type="button" class="btn small" onclick="selectTripHotel('${safe(p.id)}')">${t('trip_hotel_select')}</button>`
            : added
            ? `<span class="trip-near-added">${tripIcon('check', 14)}<span>${t('trip_near_on_plan')}</span></span>`
            : `<button type="button" class="btn small" onclick="addNearbyToDay('${safe(p.id)}'${dateArg})">${t('trip_near_add')}</button>`}
        </div>
      </div>
    </article>`;
  }

  /** Restaurant ideas right under a meeting day, the way trip apps suggest where to eat. */
  function renderDayDiningHtml(dest, dateIso) {
    const added = addedNearbyIds();
    const places = nearbyPlacesFor(dest, 'dining').filter(p => !added.has(p.id));
    if (!places.length) return '';
    return `<div class="trip-suggest">
      <div class="trip-suggest-head">
        <span class="trip-suggest-icon">${tripIcon('utensils', 16)}</span>
        <span><strong>${t('trip_suggest_dining_t')}</strong><span class="trip-suggest-lead">${t('trip_suggest_dining_b')}</span></span>
      </div>
      <div class="trip-suggest-row">${places.map(p => nearbyCardHtml(p, { added, date: dateIso })).join('')}</div>
      <p class="trip-near-demo">${t('trip_near_demo')}</p>
    </div>`;
  }

  function renderNearbyHtml(dest, focus) {
    if (!['stay', 'dining', 'after'].includes(nearbyCategory)) nearbyCategory = 'dining';
    const places = nearbyPlacesFor(dest, nearbyCategory);
    const anchor = displayPlaceName(focus?.title || dest.city);
    const added = addedNearbyIds();
    const chips = [
      { id: 'dining', label: t('trip_near_dining') },
      { id: 'stay', label: t('trip_near_stay') },
      { id: 'after', label: t('trip_near_after') }
    ];
    const cards = places.map(p => nearbyCardHtml(p, { added, stay: nearbyCategory === 'stay' })).join('');
    return `<section class="trip-nearby" id="tripNearby" aria-labelledby="tripNearbyTitle">
      <div class="trip-nearby-head">
        <h4 class="trip-subhead" id="tripNearbyTitle">${t('trip_near_title')}</h4>
        <p class="trip-nearby-lead">${t('trip_near_lead', { place: anchor })}</p>
      </div>
      <div class="trip-nearby-body">
        <div class="trip-near-chips" role="tablist" aria-label="${t('trip_near_title')}">
          ${chips.map(c => `<button type="button" class="trip-near-chip ${nearbyCategory === c.id ? 'active' : ''}"
            role="tab" aria-selected="${nearbyCategory === c.id ? 'true' : 'false'}"
            onclick="setNearbyCategory('${c.id}')">${c.label}</button>`).join('')}
        </div>
        <div class="trip-near-list">${cards || `<p class="empty" role="status">${t('trip_near_empty')}</p>`}</div>
        <p class="trip-near-demo">${t('trip_near_demo')}</p>
      </div>
    </section>`;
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
    nearbyCategory = ['stay', 'dining', 'after'].includes(id) ? id : 'dining';
    highlightedNearbyId = null;
    refreshNearbyPanel();
    if (mapIsLive()) renderTripMap();
  };

  window.showNearbyOnMap = function (rawId) {
    highlightedNearbyId = String(rawId || '');
    pendingScrollToMap = true;
    tripMapOpen = true;
    activeTripTab = 'agenda';
    renderTripPlanning();
  };

  window.addNearbyToDay = function (rawId, dayIso) {
    const c = ac();
    if (!c) return;
    const plan = ensureTripPlan(c);
    const meetings = eligibleMeetings(c);
    const dest = destinationFromMeetings(c, meetings);
    const place = nearbyPlaceById(dest, rawId);
    if (!place) return;
    const thread = buildVisitThread(meetings, plan);
    const focus = ensureFocusedStop(thread);
    const date = isoOk(dayIso) ? dayIso : (focus?.date || plan.arrivalDate || new Date().toISOString().slice(0, 10));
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
        ${confirms.map(x => `<button type="button" class="btn small ${x.done ? 'outline' : ''}" onclick="setTravelPrepStatus('${x.id}','prepared')">${x.done ? '✓ ' : ''}${safe(x.label)}</button>`).join('')}
      </div>
      <div class="trip-host-visitor-prep">
        <h5>${t('trip_host_visitor_prep')}</h5>
        <ul>${readyBits.map(b => `<li class="${b.done ? 'is-ready' : ''}">${b.done ? '✓' : '○'} ${safe(b.label)}</li>`).join('')}</ul>
      </div>
    </section>`;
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
        <div class="mi-meta" style="margin-top:6px">${safe(productLabel(c))} · ${destLabel(dest)} · ${safe(partnershipLabel(c))}</div>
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

  /** One label for the destination: the place exactly as typed, or the partner's city named as such. Returns escaped HTML. */
  function destLabel(dest) {
    if (dest.typed) return safe(dest.city);
    const place = [dest.city, typeof countryLabel === 'function' ? countryLabel(dest.country) : dest.country].filter(Boolean).join(', ');
    return dest.partnerBased ? safe(t('trip_partner_based', { place })) : safe(place);
  }

  function locationLine(m, co) {
    const typed = (m.location || '').trim();
    if (typed) return safe(typed);
    const address = (co?.address || '').trim();
    if (address) return `${t('trip_partner_address')}: ${safe(address)}`;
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
            <span class="trip-stop-meta">${formatLocalTime(m, dest.country, { homeCountry, timeOnly: true })}</span>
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
          <span class="trip-stop-meta">${safe(stop.time || '')}</span>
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

    // Stops sort by time; arrival legs come before them, departure legs after.
    const items = thread.map(st => ({
      date: isoOk(st.date) ? st.date : '',
      sort: '1' + (st.time || '12:00'),
      meeting: st.kind === 'meeting',
      dining: st.kind === 'manual' && st.activity?.type === 'dining',
      html: renderStopArticleHtml(st, dest, homeCountry)
    }));
    if (!hostMode) {
      tripLegs(plan).forEach(l => items.push({
        date: l.date,
        sort: (l.order < 50 ? '0' : '2') + String(l.order).padStart(2, '0'),
        html: renderLegHtml(l)
      }));
      const stay = hotelStay(plan);
      items.push({ date: isoOk(stay.a) ? stay.a : '', sort: '003', html: renderHotelStepHtml(plan, dest, meetings) });
    }

    const a = isoOk(plan.arrivalDate) ? plan.arrivalDate : '';
    const d = isoOk(plan.departureDate) ? plan.departureDate : '';
    const dates = new Set(items.map(i => i.date).filter(Boolean));
    if (!hostMode && a && d && d >= a && daysBetweenIso(a, d) <= 21) {
      for (let x = a; x <= d; x = addDaysIso(x, 1)) dates.add(x);
    }
    const timeline = list => `<ol class="trip-timeline">${list
      .sort((x, y) => x.sort.localeCompare(y.sort))
      .map(i => `<li>${i.html}</li>`).join('')}</ol>`;

    const dayHtml = [...dates].sort().map(key => {
      const list = items.filter(i => i.date === key);
      const n = !hostMode && a && key >= a ? daysBetweenIso(a, key) + 1 : null;
      const tag = hostMode ? '' : key === a ? t('trip_day_arrival') : key === d ? t('trip_day_departure') : '';
      return `<section class="trip-day">
        <header class="trip-day-head">
          ${n ? `<span class="trip-day-num">${safe(t('trip_day_n', { n }))}</span>` : ''}
          <h5 class="trip-day-label">${safe(fmtDay(key, { weekday: 'long', day: 'numeric', month: 'long' }))}</h5>
          ${tag ? `<span class="trip-day-tag">${safe(tag)}</span>` : ''}
        </header>
        ${list.length ? timeline(list) + (list.some(i => i.meeting) && !list.some(i => i.dining) ? renderDayDiningHtml(dest, key) : '') : `<p class="trip-day-free">${t('trip_day_free')}
          <button type="button" class="linklike" onclick="openTripActivityModal()">${t('trip_add_activity')}</button></p>`}
      </section>`;
    }).join('');
    const undated = items.filter(i => !i.date);
    const undatedHtml = undated.length ? `<section class="trip-day">
        <header class="trip-day-head"><h5 class="trip-day-label">${t('trip_day_undated')}</h5></header>
        ${timeline(undated)}
      </section>` : '';

    return `<div class="trip-stops-block">
      <div class="trip-stops-head">
        <h4 class="trip-subhead">${hostMode ? t('trip_host_schedule') : t('trip_sec_agenda')}</h4>
        ${hostMode ? '' : `<button type="button" class="btn small outline" onclick="openTripActivityModal()">${t('trip_add_activity')}</button>`}
      </div>
      <p class="muted trip-itinerary-lead">${hostMode ? t('trip_host_schedule_lead') : t('trip_itinerary_lead')}</p>
      ${thread.length ? dayHtml + undatedHtml : `<div class="empty" role="status">${t('trip_itinerary_empty')}</div>`}
    </div>`;
  }

  function renderMapShellHtml(dest, plan) {
    const starts = startOptionsFor(dest.country);
    if (plan.hotel && plan.hotel.lat != null) starts.unshift({ key: 'my_hotel', label: t('trip_start_my_hotel', { name: plan.hotel.name }) });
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
    const when = stop.kind === 'meeting'
      ? formatLocalTime(stop.meeting, dest.country, { homeCountry })
      : `${safe(fmtDay(stop.date))} ${safe(stop.time)}`.trim();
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
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    check: '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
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

    if (prepOpenAreas == null) {
      // First visit: open the area with the next action, as before. After that the user decides.
      const firstIncomplete = stats.find(s => s.status !== 'completed');
      const first = next?.areaId || firstIncomplete?.id || areas[0]?.id;
      prepOpenAreas = new Set(first ? [first] : []);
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
            <span class="muted">${destLabel(dest)}</span>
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
      const open = prepOpenAreas.has(area.id);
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
      </div>
      <div class="trip-prep-filters" role="tablist">
        ${filters.map(f => `<button type="button" class="trip-prep-filter ${prepFilter === f.id ? 'active' : ''}" onclick="setPrepFilter('${f.id}')">${f.label}</button>`).join('')}
      </div>
      <div class="trip-prep-areas">${areasHtml}</div>
    </div>`;
  }

  /** Toggle one checklist area; other open areas stay open so people can compare. */
  window.setPrepGroupOpen = function (id) {
    if (prepOpenAreas == null) prepOpenAreas = new Set();
    if (prepOpenAreas.has(id)) prepOpenAreas.delete(id); else prepOpenAreas.add(id);
    activeTripTab = 'prep';
    renderTripPlanning();
  };

  window.tripNearbyToggled = function (open) { nearbyOpen = !!open; };

  // Open/closed state belongs to one visit of Business Trip Planning.
  const goBeforeTrip = window.go;
  if (typeof goBeforeTrip === 'function') {
    window.go = function (page) {
      if (window.currentPage === 'itinerary' && page !== 'itinerary') { prepOpenAreas = null; nearbyOpen = false; }
      return goBeforeTrip.apply(this, arguments);
    };
  }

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
    if (field === 'startKey' && mapIsLive()) renderTripMap();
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
        .addTo(markersLayer).bindPopup(safe(displayPlaceName(start.name)) + '<br><em>' + (start.mine ? t('trip_hotel_your') : t('trip_map_demo_start')) + '</em>');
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
        const color = nearbyCategory === 'dining' ? '#8a5a12' : nearbyCategory === 'after' ? '#5a7388' : '#0a7f78';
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

      const live = map; /* timers below must not touch a map that a re-render already removed */
      if (focusNearby) {
        map.setView([focusNearby.lat, focusNearby.lng], 13, { animate: false });
        setTimeout(() => {
          if (live !== map) return;
          try {
            markersLayer.eachLayer(layer => {
              if (layer.getLatLng && Math.abs(layer.getLatLng().lat - focusNearby.lat) < 1e-6) layer.openPopup();
            });
          } catch (_) {}
        }, 160);
      } else if (focus && stopHasCoords(focus) && mapMarkerByStop[focus.id]) {
        map.setView([focus.lat, focus.lng], 12, { animate: false });
        setTimeout(() => {
          if (live !== map) return;
          try { mapMarkerByStop[focus.id].openPopup(); } catch (_) {}
        }, 160);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [28, 28], animate: false });
      }
      setTimeout(() => { if (live === map) { try { map.invalidateSize(); } catch (_) {} } }, 120);
    } catch (e) {
      mapEl.innerHTML = `<div class="empty" style="padding:24px">${t('trip_map_failed')}</div>`;
    }
  };

  // Alias used by go('itinerary')
  window.renderTripPlanningPage = window.renderTripPlanning;
})();
