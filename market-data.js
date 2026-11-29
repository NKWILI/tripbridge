/* TripBridge product-specific market research library (static POC).
 * Numbers stay null until verified. Never invent market sizes or company identities.
 */
(function (global) {
  const STATUSES = ['verified', 'illustrative', 'pending_research', 'unavailable'];

  const OFFICIAL = {
    a2m: { name: 'EU Access2Markets', url: 'https://trade.ec.europa.eu/access-to-markets/en/home', date: null, year: null, scope: 'HS / duty lookup portal', status: 'verified' },
    gtai: { name: 'GTAI', url: 'https://www.gtai.de/', date: null, year: null, scope: 'Germany trade & sector research portal', status: 'verified' },
    insw: { name: 'INSW / Indonesia National Single Window', url: 'https://www.insw.go.id/', date: null, year: null, scope: 'Indonesian BTKI / Lartas / trade repository', status: 'verified' },
    ecId: { name: 'European Commission — EU–Indonesia agreements', url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia/eu-indonesia-agreements_en', date: 'Reviewed for POC framing 2026', year: 2026, scope: 'IEU–CEPA legal status (not product statistics)', status: 'verified' },
    destatis: { name: 'Destatis (German Federal Statistical Office)', url: 'https://www.destatis.de/', date: null, year: null, scope: 'German trade statistics portal', status: 'verified' },
    bps: { name: 'BPS Statistics Indonesia', url: 'https://www.bps.go.id/', date: null, year: null, scope: 'Indonesian official statistics portal', status: 'verified' }
  };

  function metric(value, status, note) {
    return { value: value == null ? null : value, status: status || 'pending_research', note: note || '' };
  }

  function channel(type, relevance, status) {
    return { type, relevance, status: status || 'illustrative' };
  }

  function competitor(opts) {
    return {
      name: opts.name == null ? null : opts.name,
      products: opts.products || '',
      positioning: opts.positioning || '',
      pricing: opts.pricing == null ? null : opts.pricing,
      status: opts.status || 'pending_research',
      source: opts.source || null,
      note: opts.note || ''
    };
  }

  function entryStrategies(destination) {
    const local = destination === 'Indonesia' ? 'Indonesian' : 'German / EU';
    return [
      { id: 'distributor', title: `${local} distributor / importer`, how: `Appoint a ${destination} partner to stock, sell and support the selected parts.`, pros: 'Faster channel access; local relationships.', risks: 'Margin share; brand and service control.', investigate: ['Importer capability', 'Warehouse', 'After-sales', 'Product-family coverage'] },
      { id: 'agent', title: 'Commercial agent', how: 'Commission-based representation without stock obligation.', pros: 'Lower commitment.', risks: 'Weaker after-sales leverage.', investigate: ['Network quality', 'Who acts as importer of record'] },
      { id: 'direct', title: 'Direct key accounts', how: 'Sell to workshops, fleets or OEM accounts with a contracted logistics partner.', pros: 'Closer customer control.', risks: 'Higher sales cost; compliance still required.', investigate: ['Key accounts', 'Service SLA'] },
      { id: 'presence', title: 'Local presence / later-stage JV', how: 'Consider only after product-market fit is proven.', pros: 'Depth in market.', risks: 'Investment and licensing complexity.', investigate: ['Foreign investment rules', 'Governance'] }
    ];
  }

  function supplierStrategies(originLabel) {
    return [
      { id: 'distributor', title: `Appoint ${originLabel} manufacturer as principal`, how: 'Source branded or private-label parts from a foreign manufacturer for local distribution.', pros: 'Access to product range and documentation.', risks: 'Exclusivity and MOQ constraints.', investigate: ['Export readiness', 'Quality docs', 'Lead times'] },
      { id: 'direct', title: 'Direct manufacturer supply', how: 'Import directly from the manufacturer without an intermediate EU/ID stockist.', pros: 'Margin control.', risks: 'You carry importer duties and stock risk.', investigate: ['Importer licence', 'MOQ', 'Warranty process'] },
      { id: 'agent', title: 'Sourcing agent / buying office', how: 'Use an intermediary to shortlist manufacturers.', pros: 'Lower search cost.', risks: 'Less direct technical dialogue.', investigate: ['Agent incentives', 'Who owns the relationship'] },
      { id: 'presence', title: 'Framework / dual sourcing', how: 'Qualify two manufacturers for the same product family.', pros: 'Supply resilience.', risks: 'Split volumes; tooling cost.', investigate: ['Interchangeability', 'Quality parity'] }
    ];
  }

  /** Shared qualitative framing — no invented numbers. */
  function basePack(cfg) {
    const dest = cfg.country;
    const isId = dest === 'Indonesia';
    const partnerCountry = dest;
    const opposite = isId ? 'Germany' : 'Indonesia';
    return {
      country: dest,
      productCategory: cfg.productCategory,
      product: cfg.product,
      productIds: cfg.productIds.slice(),
      productGroup: cfg.productGroup,
      family: cfg.family,
      targetCustomer: cfg.targetCustomer || 'Automotive distributors / importers',
      marketSize: metric(null, 'pending_research', `Product-specific market size for ${cfg.product} in ${dest} is not curated in this POC.`),
      growthRate: metric(null, 'pending_research', `Growth rate for ${cfg.product} in ${dest} is not curated in this POC.`),
      marketDemand: {
        text: cfg.demandText,
        status: 'pending_research',
        note: 'Validate with official trade statistics and local distributor interviews before quoting.'
      },
      importsFromGermany: metric(null, 'pending_research', isId
        ? `Germany → Indonesia import values for ${cfg.product} (exact HS) are not curated here.`
        : `Not the primary corridor for this destination pack.`),
      importsFromIndonesia: metric(null, 'pending_research', !isId
        ? `Indonesia → Germany import values for ${cfg.product} (exact HS) are not curated here.`
        : `Not the primary corridor for this destination pack.`),
      exportsToGermany: metric(null, 'pending_research', isId
        ? `Indonesia → Germany export values for ${cfg.product} are not curated here.`
        : null),
      exportsToIndonesia: metric(null, 'pending_research', !isId
        ? `Germany → Indonesia export values for ${cfg.product} are not curated here.`
        : null),
      hsClassification: {
        code: null,
        note: cfg.hsNote,
        status: 'pending_research',
        scope: 'product-specific — do not treat broad HS chapter totals as brake/filter/etc. market size'
      },
      tradeTrends: {
        text: `Historical bilateral trade trends for the exact HS code covering ${cfg.product} must be checked in Access2Markets / national statistics. TripBridge does not invent time-series.`,
        status: 'pending_research'
      },
      competitors: cfg.competitors,
      distributionChannels: cfg.channels,
      opportunities: cfg.opportunities,
      risks: cfg.risks,
      potentialDistributors: [], // demo companies linked at runtime
      potentialPartnersHint: {
        partnerTypes: cfg.partnerTypes || ['Distribution partner'],
        country: partnerCountry,
        productFocus: cfg.family,
        productLabel: cfg.product
      },
      sources: [OFFICIAL.a2m, isId ? OFFICIAL.insw : OFFICIAL.destatis, OFFICIAL.gtai, OFFICIAL.ecId, isId ? OFFICIAL.bps : OFFICIAL.a2m],
      questions: cfg.questions,
      strategies: entryStrategies(dest),
      supplierStrategies: supplierStrategies(opposite),
      overview: cfg.overview,
      overviewStatus: 'pending_research',
      dataStatus: 'pending_research',
      missingInformation: [
        `Verified market size for ${cfg.product} in ${dest}`,
        `Verified bilateral import/export values for the exact HS code`,
        `Named competitor share and pricing (requires primary research)`,
        `Confirmed importer / distributor shortlist with licences`
      ]
    };
  }

  const PRODUCT_GROUPS = [
    {
      productGroup: 'brake_friction',
      family: 'braking',
      productCategory: 'Braking Systems',
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      label: 'Brake pads and brake discs',
      primaryProduct: 'Brake pads',
      hsNote: 'Confirm the exact HS/BTKI or CN code for friction materials / brake pads and discs with a customs specialist. Do not reuse a broad “vehicle parts” total as product market size.'
    },
    {
      productGroup: 'filtration',
      family: 'filtration',
      productCategory: 'Filtration Systems',
      productIds: ['oil_filters', 'air_filters', 'fuel_filters'],
      label: 'Oil filters and air filters',
      primaryProduct: 'Oil filters',
      hsNote: 'Confirm the exact HS/BTKI or CN code for oil / air filter elements. Broad filter-media chapters are not product-specific market size.'
    },
    {
      productGroup: 'shock_absorbers',
      family: 'suspension',
      productCategory: 'Suspension & Steering',
      productIds: ['shock_absorbers', 'control_arms', 'steering_components'],
      label: 'Shock absorbers',
      primaryProduct: 'Shock absorbers',
      hsNote: 'Confirm HS/BTKI or CN for shock absorbers / suspension dampers separately from other chassis parts.'
    },
    {
      productGroup: 'clutches',
      family: 'transmission',
      productCategory: 'Transmission & Drivetrain',
      productIds: ['clutches', 'gearboxes', 'drive_shafts'],
      label: 'Clutches',
      primaryProduct: 'Clutches',
      hsNote: 'Confirm HS/BTKI or CN for clutch assemblies / friction discs — not the entire transmission chapter.'
    },
    {
      productGroup: 'rotating_electrical',
      family: 'electrical',
      productCategory: 'Electrical Components',
      productIds: ['starters', 'alternators', 'sensors'],
      label: 'Starters and alternators',
      primaryProduct: 'Starters',
      hsNote: 'Confirm HS/BTKI or CN for starter motors and alternators separately from sensors/ECUs.'
    },
    {
      productGroup: 'radiators',
      family: 'cooling',
      productCategory: 'Cooling Systems',
      productIds: ['radiators', 'cooling_fans', 'thermostats'],
      label: 'Radiators',
      primaryProduct: 'Radiators',
      hsNote: 'Confirm HS/BTKI or CN for radiators / heat exchangers — not the whole cooling-system chapter.'
    }
  ];

  function groupContent(group, country) {
    const product = group.primaryProduct;
    const isId = country === 'Indonesia';
    const cityHint = isId ? 'Greater Jakarta and West Java' : 'Baden-Württemberg, Bavaria and North Rhine-Westphalia';
    const demandText = isId
      ? `Aftermarket and workshop demand for ${group.label.toLowerCase()} in Indonesia should be validated by vehicle parc, OEM/aftermarket channel interviews and exact HS import statistics — not assumed from total automotive output.`
      : `German / EU aftermarket and OEM demand for ${group.label.toLowerCase()} should be validated via buyer qualification gates, authorised distributors and exact HS import statistics — not assumed from total vehicle production.`;

    const channels = isId ? [
      channel('Importers / API-U holders', `Relevant when foreign ${product.toLowerCase()} must be cleared and stocked before resale.`, 'illustrative'),
      channel('Regional distributors', `Cover ${cityHint} and secondary cities; important for workshop replenishment.`, 'illustrative'),
      channel('Wholesalers', `Bulk movers of fast-moving ${group.label.toLowerCase()} into dealer networks.`, 'illustrative'),
      channel('Automotive parts retailers', 'Counter sales and light commercial walk-in demand.', 'illustrative'),
      channel('Repair workshops', `End installers for ${product.toLowerCase()}; often buy via distributors rather than import directly.`, 'illustrative')
    ] : [
      channel('Importers / EORI holders', `Relevant when ${product.toLowerCase()} enter the EU customs territory.`, 'illustrative'),
      channel('Regional distributors', `DACH aftermarket stockists covering ${cityHint}.`, 'illustrative'),
      channel('Wholesalers', `Bulk IAM supply of ${group.label.toLowerCase()}.`, 'illustrative'),
      channel('Automotive parts retailers', 'Independent stores and franchise counters.', 'illustrative'),
      channel('Repair workshops', `Installers; usually supplied by distributors for ${product.toLowerCase()}.`, 'illustrative')
    ];

    const competitors = [
      competitor({
        name: null,
        note: `Identify competing ${group.label.toLowerCase()} brands present in ${country} via trade fairs, distributor line cards and customs brand reports.`,
        products: group.label,
        positioning: 'To validate',
        pricing: null,
        status: 'pending_research'
      }),
      competitor({
        name: 'Illustrative international brand cluster',
        products: group.label,
        positioning: 'Demo only — represents typical OEM + IAM presence; not a named real shortlist',
        pricing: null,
        status: 'illustrative',
        source: { name: 'TripBridge demo framing', url: null, date: 'POC', status: 'illustrative' },
        note: 'Do not treat as verified competitors.'
      })
    ];

    const opportunities = [
      { text: `Qualify distributors who already stock adjacent ${group.productCategory.toLowerCase()} lines.`, status: 'illustrative' },
      { text: `Prioritise partners with warehouse and technical support for ${product.toLowerCase()}.`, status: 'illustrative' },
      { text: 'Track IEU–CEPA signature / ratification / EIF separately before any preference claim.', status: 'verified', source: OFFICIAL.ecId }
    ];

    const risks = [
      { text: `Product-specific demand evidence for ${product} in ${country} is still pending research.`, status: 'pending_research' },
      { text: 'Competitive intensity is expected to be high; verify installed brands before exclusivity talks.', status: 'illustrative' },
      { text: isId
        ? 'Import licences, standards and importer status (e.g. API-U) may apply — confirm on INSW for the exact BTKI code.'
        : 'EU importer-of-record, EORI and product rules must be confirmed per HS code.', status: 'pending_research' },
      { text: 'Logistics / stock depth for critical SKUs can block workshop acceptance.', status: 'illustrative' }
    ];

    const questions = [
      `Where can we verify aftermarket demand for ${product} in ${country}?`,
      `Which HS / ${isId ? 'BTKI' : 'CN'} code applies to ${product}?`,
      `Who can act as importer of record for ${product}?`,
      `Which distributors already stock ${group.label.toLowerCase()} in ${cityHint}?`,
      'What documentation and warranty process do buyers expect before a first order?'
    ];

    const overview = isId
      ? `Research focus: ${group.label} in Indonesia for partnership preparation. Industry-level automotive growth does not equal verified demand for ${product}. Use official portals below; TripBridge leaves market size and import values empty until sourced.`
      : `Research focus: ${group.label} in Germany / the EU for partnership preparation. Broad automotive output is not a substitute for ${product}-specific evidence. Use official portals below; TripBridge leaves market size and import values empty until sourced.`;

    return basePack({
      country,
      productCategory: group.productCategory,
      product,
      productIds: group.productIds,
      productGroup: group.productGroup,
      family: group.family,
      targetCustomer: isId ? 'Indonesian automotive distributors and importers' : 'German / EU automotive distributors and buyers',
      demandText,
      hsNote: group.hsNote,
      competitors,
      channels,
      opportunities,
      risks,
      questions,
      overview,
      partnerTypes: ['Distribution partner', 'Commercial agent', 'Service partner']
    });
  }

  const ENTRIES = [];
  PRODUCT_GROUPS.forEach(g => {
    ENTRIES.push(groupContent(g, 'Indonesia'));
    ENTRIES.push(groupContent(g, 'Germany'));
  });

  function matchGroup(productId, family, label) {
    const id = String(productId || '').toLowerCase();
    const fam = String(family || '').toLowerCase();
    const text = String(label || '').toLowerCase();
    return PRODUCT_GROUPS.find(g =>
      g.productIds.includes(id) ||
      g.family === fam ||
      g.productIds.some(pid => text.includes(pid.replace(/_/g, ' '))) ||
      text.includes(g.primaryProduct.toLowerCase()) ||
      (fam && g.family === fam)
    ) || null;
  }

  function findEntry(destinationCountry, productId, family, label) {
    const group = matchGroup(productId, family, label);
    if (!group) return null;
    const country = destinationCountry === 'Germany' ? 'Germany' : destinationCountry === 'Indonesia' ? 'Indonesia' : null;
    if (!country) return null;
    return ENTRIES.find(e => e.country === country && e.productGroup === group.productGroup) || null;
  }

  function viewModeForObjective(objective) {
    if (objective === 'find_manufacturer' || objective === 'find_supplier' || objective === 'find_tech_partner') {
      return 'supplier_landscape';
    }
    if (objective === 'find_buyers') return 'buyer_landscape';
    return 'destination_market';
  }

  function pendingShell(destinationCountry, productLabel) {
    const dest = destinationCountry === 'Germany' ? 'Germany' : destinationCountry === 'Indonesia' ? 'Indonesia' : destinationCountry || 'destination market';
    const product = productLabel || 'selected replacement parts';
    return {
      country: dest,
      productCategory: 'Automotive Replacement Parts',
      product,
      productIds: [],
      productGroup: 'unsupported',
      family: 'general_auto',
      targetCustomer: 'Automotive distributors',
      marketSize: metric(null, 'unavailable', `No curated pack for ${product} in ${dest}.`),
      growthRate: metric(null, 'unavailable'),
      marketDemand: { text: `Market research for ${product} in ${dest} is being prepared.`, status: 'unavailable', note: '' },
      importsFromGermany: metric(null, 'unavailable'),
      importsFromIndonesia: metric(null, 'unavailable'),
      exportsToGermany: metric(null, 'unavailable'),
      exportsToIndonesia: metric(null, 'unavailable'),
      hsClassification: { code: null, note: 'Classify the exact part before using any HS totals.', status: 'pending_research', scope: 'product-specific' },
      tradeTrends: { text: 'No curated bilateral trend series for this product×country pair.', status: 'unavailable' },
      competitors: [],
      distributionChannels: [],
      opportunities: [],
      risks: [{ text: 'Research data unavailable — do not invent statistics.', status: 'unavailable' }],
      potentialDistributors: [],
      potentialPartnersHint: { partnerTypes: ['Distribution partner'], country: dest, productFocus: 'general_auto', productLabel: product },
      sources: [OFFICIAL.a2m, OFFICIAL.gtai],
      questions: [
        `Where can we verify demand for ${product} in ${dest}?`,
        'Which HS code applies to this exact part?'
      ],
      strategies: entryStrategies(dest === 'Germany' ? 'Germany' : 'Indonesia'),
      supplierStrategies: supplierStrategies(dest === 'Germany' ? 'Indonesia' : 'Germany'),
      overview: `Market research for ${product} in ${dest} is being prepared. You can continue to Partner Discovery or Trade Preparation. TripBridge will not invent market sizes or import values.`,
      overviewStatus: 'unavailable',
      dataStatus: 'unavailable',
      missingInformation: [`Curated research pack for ${product} × ${dest}`],
      unavailable: true
    };
  }

  function resolve(query = {}) {
    const destination = query.destinationCountry || query.country || 'Indonesia';
    const entry = findEntry(destination, query.productId, query.family, query.productLabel || query.product);
    const pack = entry ? JSON.parse(JSON.stringify(entry)) : pendingShell(destination, query.productLabel || query.product);
    pack.viewMode = viewModeForObjective(query.objective);
    pack.originCountry = query.originCountry || (destination === 'Indonesia' ? 'Germany' : 'Indonesia');
    pack.objective = query.objective || 'find_distributor';
    pack.matched = !pack.unavailable;
    return pack;
  }

  function listSupportedProducts() {
    return PRODUCT_GROUPS.map(g => ({
      productGroup: g.productGroup,
      family: g.family,
      productCategory: g.productCategory,
      productIds: g.productIds.slice(),
      label: g.label,
      primaryProduct: g.primaryProduct
    }));
  }

  function formatMetric(m) {
    if (!m) return { display: 'Data pending research', status: 'pending_research' };
    if (m.value == null) {
      const status = m.status || 'pending_research';
      const label = status === 'unavailable' ? 'Data unavailable'
        : status === 'pending_research' ? 'Data pending research'
          : status === 'illustrative' ? 'Illustrative — not a real statistic'
            : 'Not published in this POC';
      return { display: label, status, note: m.note || '' };
    }
    return { display: String(m.value), status: m.status || 'verified', note: m.note || '' };
  }

  global.TBMarketData = {
    STATUSES,
    OFFICIAL,
    PRODUCT_GROUPS,
    ENTRIES,
    resolve,
    findEntry,
    matchGroup,
    viewModeForObjective,
    listSupportedProducts,
    formatMetric,
    pendingShell
  };
})(typeof window !== 'undefined' ? window : globalThis);
