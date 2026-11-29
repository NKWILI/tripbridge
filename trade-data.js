/* TripBridge Trade Preparation & CEPA library (static POC).
 * Requirements and documents are research prompts — never treat as verified legal advice.
 * No fabricated HS codes, tariff rates, or automatic SNI/CE/R90 claims.
 */
(function (global) {
  const OFFICIAL = {
    a2m: { name: 'EU Access2Markets', url: 'https://trade.ec.europa.eu/access-to-markets/en/home', scope: 'HS / duty / RoO lookup' },
    zoll: { name: 'German Customs (Zoll)', url: 'https://www.zoll.de', scope: 'DE/EU customs procedures' },
    beacukai: { name: 'Indonesian Customs (DJBC)', url: 'https://www.beacukai.go.id', scope: 'Indonesian customs procedures' },
    insw: { name: 'Indonesia National Trade Repository (INSW/INTR)', url: 'https://insw.go.id/intr', scope: 'BTKI / Lartas / trade measures' },
    oss: { name: 'Indonesian OSS', url: 'https://oss.go.id', scope: 'NIB / business licensing' },
    ecCepa: {
      name: 'European Commission — EU–Indonesia agreements',
      url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia/eu-indonesia-agreements_en',
      scope: 'IEU–CEPA legal status'
    }
  };

  /** Verified-enough POC framing: do not invent EIF dates or preferential rates. */
  const CEPA = {
    agreementName: 'EU–Indonesia Comprehensive Economic Partnership Agreement (IEU–CEPA)',
    status: 'pending_entry_into_force',
    statusLabel: 'Signed / concluded for research framing — entry into force not assumed',
    lastVerified: '2026-11-10',
    currentImportTariff: { value: null, status: 'pending_research', note: 'Look up MFN/applied duty for the verified HS/BTKI code on Access2Markets or INSW.' },
    potentialCepaTariff: { value: null, status: 'unavailable', note: 'Preferential staging only after EIF and product eligibility are confirmed from official schedules.' },
    rulesOfOrigin: {
      status: 'needs_verification',
      text: 'Preferential origin rules apply only when claiming CEPA preference after entry into force. Confirm product-specific rules and origin evidence with official texts.'
    },
    businessBenefit: {
      status: 'illustrative',
      text: 'If and when CEPA enters into force for eligible products, preferential tariffs may improve landed-cost competitiveness — validate schedules before quoting savings.'
    },
    sources: [OFFICIAL.ecCepa, OFFICIAL.a2m, OFFICIAL.insw]
  };

  const APPLICABILITY = ['required', 'conditional', 'needs_verification', 'not_applicable'];
  const PREP_STATUSES = ['not_started', 'in_progress', 'ready', 'needs_expert', 'not_applicable'];
  const STAGES = ['A', 'B', 'C'];

  function req(opts) {
    return {
      id: opts.id,
      name: opts.name,
      responsible: opts.responsible || 'To confirm',
      applicability: opts.applicability || 'needs_verification',
      verificationSource: opts.verificationSource || '',
      sourceUrl: opts.sourceUrl || '',
      productIds: opts.productIds || null,
      families: opts.families || null,
      destinations: opts.destinations || null,
      roles: opts.roles || null,
      objectives: opts.objectives || null,
      note: opts.note || '',
      evidenceType: opts.evidenceType || 'regulatory' // regulatory | commercial | technical
    };
  }

  function doc(opts) {
    return {
      id: opts.id,
      name: opts.name,
      stage: opts.stage || 'C',
      responsible: opts.responsible || 'To confirm',
      applicability: opts.applicability || 'conditional',
      verificationSource: opts.verificationSource || '',
      sourceUrl: opts.sourceUrl || '',
      productIds: opts.productIds || null,
      families: opts.families || null,
      destinations: opts.destinations || null,
      roles: opts.roles || null,
      note: opts.note || '',
      legalCustoms: !!opts.legalCustoms,
      technicalEvidence: !!opts.technicalEvidence
    };
  }

  /** Import-destination requirements (research checklist — most need verification). */
  const REQUIREMENTS = [
    // Indonesia destination
    req({
      id: 'id_nib_api',
      name: 'NIB and applicable API registration (importer)',
      responsible: 'Indonesian importer of record',
      applicability: 'conditional',
      destinations: ['Indonesia'],
      verificationSource: 'OSS / DJBC',
      sourceUrl: OFFICIAL.oss.url,
      note: 'Confirm whether the partner’s NIB/KBLI and API type cover importing these parts.'
    }),
    req({
      id: 'id_pi',
      name: 'Persetujuan Impor (PI)',
      responsible: 'Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW Lartas / INTR',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Only if the verified BTKI code is listed as requiring PI — do not assume for all auto parts.'
    }),
    req({
      id: 'id_ls',
      name: 'Laporan Surveyor (LS)',
      responsible: 'Indonesian importer / appointed surveyor',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW Lartas / INTR',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Conditional on product HS/BTKI listing — verify before shipment planning.'
    }),
    req({
      id: 'id_sni',
      name: 'Mandatory SNI certification',
      responsible: 'Manufacturer / importer (as applicable)',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'BSN / INSW product measures',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Never assume every brake pad or auto part requires SNI — confirm the exact product and intended use.'
    }),
    req({
      id: 'id_npb',
      name: 'NPB registration (if applicable)',
      responsible: 'Indonesian party as required',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW / sector ministry guidance',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Applicability depends on product category and current Indonesian regulations.'
    }),
    req({
      id: 'id_product_restrictions',
      name: 'Product-specific import restrictions (Lartas)',
      responsible: 'Importer + exporter jointly research',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW/INTR for verified BTKI',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Screen the verified code — industry label alone is not enough.'
    }),
    // Germany / EU destination
    req({
      id: 'de_eori',
      name: 'EORI number (EU importer / exporter role)',
      responsible: 'EU economic operator acting in customs',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'German Customs / EU EORI',
      sourceUrl: OFFICIAL.zoll.url,
      note: 'Confirm who holds EORI for import into Germany/EU.'
    }),
    req({
      id: 'de_product_regs',
      name: 'Applicable EU product / vehicle-component rules',
      responsible: 'Manufacturer + EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Access2Markets / EU legislation for exact product',
      sourceUrl: OFFICIAL.a2m.url,
      note: 'Do not claim all automotive components need CE marking — verify the exact product and use.'
    }),
    req({
      id: 'de_type_approval',
      name: 'Relevant type approvals (where required)',
      responsible: 'Manufacturer / authorised representative',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'UNECE / EU type-approval rules for the exact category',
      sourceUrl: OFFICIAL.a2m.url,
      note: 'Example: UN R90 may apply to some replacement braking parts — never auto-require for every pad.'
    }),
    req({
      id: 'de_import_restrictions',
      name: 'Applicable EU import restrictions / measures',
      responsible: 'EU importer of record',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'TARIC / Access2Markets',
      sourceUrl: OFFICIAL.a2m.url,
      note: 'Check remedies and product measures for the verified HS/CN code.'
    }),
    req({
      id: 'de_conformity',
      name: 'Product-specific conformity evidence',
      responsible: 'Manufacturer (supply) / importer (hold)',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Buyer specs + applicable EU rules',
      sourceUrl: OFFICIAL.a2m.url,
      evidenceType: 'technical',
      note: 'Distinguish legally required documents from buyer-requested technical packs.'
    }),
    // Product overlays — still needs_verification, never auto-required
    req({
      id: 'brake_approval_id',
      name: 'Brake-pad approval / standards screen (Indonesia)',
      responsible: 'Manufacturer + Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      families: ['braking'],
      verificationSource: 'INSW + product standards bodies',
      sourceUrl: OFFICIAL.insw.url,
      note: 'Confirm whether PI/LS/SNI or other measures apply to this exact friction product — do not assume.'
    }),
    req({
      id: 'brake_r90_de',
      name: 'UN Regulation No. 90 applicability (replacement braking)',
      responsible: 'Manufacturer / EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      families: ['braking'],
      verificationSource: 'UNECE R90 scope for the exact replacement category',
      sourceUrl: OFFICIAL.a2m.url,
      note: 'R90 may apply to certain replacement pads/discs — verify; do not mark required by default.'
    }),
    req({
      id: 'filter_specs',
      name: 'Filtration technical / materials documentation',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['oil_filters', 'air_filters', 'fuel_filters'],
      families: ['filtration'],
      verificationSource: 'Buyer / OEM cross-reference requirements',
      evidenceType: 'technical',
      note: 'Usually commercial/technical evidence — not automatically a customs licence.'
    }),
    req({
      id: 'suspension_compat',
      name: 'Suspension vehicle-compatibility & performance docs',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['shock_absorbers', 'control_arms', 'steering_components'],
      families: ['suspension'],
      verificationSource: 'Buyer technical pack',
      evidenceType: 'technical',
      note: 'Buyer-requested evidence; confirm any legal marking separately.'
    })
  ];

  const DOCUMENTS = [
    // Stage A — before partner
    doc({
      id: 'a_product_id',
      name: 'Product identification and specifications',
      stage: 'A',
      responsible: 'Your company',
      applicability: 'required',
      legalCustoms: false,
      technicalEvidence: true,
      note: 'Part numbers, applications, drawings/specs for partner and classification research.'
    }),
    doc({
      id: 'a_hs_research',
      name: 'HS / BTKI or CN classification research notes',
      stage: 'A',
      responsible: 'Your company (+ customs specialist)',
      applicability: 'required',
      verificationSource: 'Access2Markets / INSW',
      sourceUrl: OFFICIAL.a2m.url,
      legalCustoms: true,
      note: 'Proposed codes only — mark verified after specialist confirmation.'
    }),
    doc({
      id: 'a_reg_screen',
      name: 'Regulatory applicability screen (licences / standards)',
      stage: 'A',
      responsible: 'Your company',
      applicability: 'required',
      verificationSource: 'INSW or TARIC for destination',
      legalCustoms: true,
      note: 'Record which measures need verification for this product×destination.'
    }),
    doc({
      id: 'a_conformity_pack',
      name: 'Available conformity / quality documentation',
      stage: 'A',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      technicalEvidence: true,
      note: 'ISO/IATF claims, test reports, material certs as available — not all are customs filings.'
    }),
    doc({
      id: 'a_brake_tests',
      name: 'Brake performance / friction test reports (if available)',
      stage: 'A',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      families: ['braking'],
      technicalEvidence: true,
      note: 'Technical evidence for partners — not automatically a customs declaration.'
    }),
    doc({
      id: 'a_filter_docs',
      name: 'Filtration specs & performance documentation',
      stage: 'A',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['oil_filters', 'air_filters', 'fuel_filters'],
      families: ['filtration'],
      technicalEvidence: true
    }),
    doc({
      id: 'a_suspension_docs',
      name: 'Suspension technical & compatibility documentation',
      stage: 'A',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['shock_absorbers', 'control_arms', 'steering_components'],
      families: ['suspension'],
      technicalEvidence: true
    }),

    // Stage B — after partner selected
    doc({
      id: 'b_importer_regs',
      name: 'Check importer’s relevant registrations',
      stage: 'B',
      responsible: 'Selected partner (importer) + your diligence',
      applicability: 'conditional',
      note: 'NIB/API (ID) or EORI/importer role (DE/EU) — after a partner is linked.'
    }),
    doc({
      id: 'b_responsibilities',
      name: 'Agree importer / exporter responsibilities',
      stage: 'B',
      responsible: 'Both parties',
      applicability: 'required',
      note: 'Who is importer of record, who pays duties/taxes, who holds licences.'
    }),
    doc({
      id: 'b_certs_discuss',
      name: 'Discuss required certifications with partner',
      stage: 'B',
      responsible: 'Both parties',
      applicability: 'required',
      note: 'Separate buyer requests from legally required measures.'
    }),
    doc({
      id: 'b_commercial_terms',
      name: 'Prepare commercial and distribution terms (draft)',
      stage: 'B',
      responsible: 'Both parties',
      applicability: 'conditional',
      note: 'Non-binding drafts for territory, exclusivity, warranty, MOQ.'
    }),

    // Stage C — before shipping
    doc({
      id: 'c_invoice',
      name: 'Commercial Invoice',
      stage: 'C',
      responsible: 'Exporter',
      applicability: 'required',
      legalCustoms: true
    }),
    doc({
      id: 'c_packing',
      name: 'Packing List',
      stage: 'C',
      responsible: 'Exporter',
      applicability: 'required',
      legalCustoms: true
    }),
    doc({
      id: 'c_transport',
      name: 'Bill of Lading (B/L) or Air Waybill (AWB)',
      stage: 'C',
      responsible: 'Carrier / forwarder',
      applicability: 'required',
      legalCustoms: true
    }),
    doc({
      id: 'c_export_decl',
      name: 'Export Customs Declaration',
      stage: 'C',
      responsible: 'Exporter / customs agent',
      applicability: 'required',
      destinations: null,
      legalCustoms: true,
      note: 'EU export declaration or Indonesian PEB when exporting from Indonesia.'
    }),
    doc({
      id: 'c_import_decl',
      name: 'Import Customs Declaration',
      stage: 'C',
      responsible: 'Importer / customs agent',
      applicability: 'required',
      legalCustoms: true,
      note: 'PIB (Indonesia) or EU import declaration (Germany/EU).'
    }),
    doc({
      id: 'c_origin',
      name: 'Proof / Certificate of Origin (when applicable)',
      stage: 'C',
      responsible: 'Exporter / importer as agreed',
      applicability: 'conditional',
      legalCustoms: true,
      note: 'Relevant for preferential claims after CEPA EIF — or buyer/commercial requests earlier.'
    }),
    doc({
      id: 'c_eori',
      name: 'EORI (Germany/EU customs identifier)',
      stage: 'C',
      responsible: 'EU customs operator',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'Zoll / EU EORI',
      sourceUrl: OFFICIAL.zoll.url,
      legalCustoms: true
    }),
    doc({
      id: 'c_peb',
      name: 'Pemberitahuan Ekspor Barang (PEB)',
      stage: 'C',
      responsible: 'Indonesian exporter',
      applicability: 'conditional',
      roles: ['exporter'],
      note: 'When goods are exported from Indonesia.'
    }),
    doc({
      id: 'c_pib',
      name: 'Pemberitahuan Impor Barang (PIB)',
      stage: 'C',
      responsible: 'Indonesian importer',
      applicability: 'conditional',
      destinations: ['Indonesia'],
      verificationSource: 'DJBC',
      sourceUrl: OFFICIAL.beacukai.url,
      legalCustoms: true
    }),
    doc({
      id: 'c_nib_api_docs',
      name: 'NIB and applicable API evidence (Indonesia)',
      stage: 'C',
      responsible: 'Indonesian importer',
      applicability: 'conditional',
      destinations: ['Indonesia'],
      sourceUrl: OFFICIAL.oss.url,
      legalCustoms: true
    })
  ];

  function matchesProduct(item, productId, family) {
    if (!item.productIds && !item.families) return true;
    if (productId && item.productIds && item.productIds.includes(productId)) return true;
    if (family && item.families && item.families.includes(family)) return true;
    if (item.productIds || item.families) return false;
    return true;
  }

  function matchesDestination(item, destination) {
    if (!item.destinations || !item.destinations.length) return true;
    return item.destinations.includes(destination);
  }

  function matchesRole(item, roleContext) {
    if (!item.roles || !item.roles.length) return true;
    return item.roles.some(r => roleContext.includes(r));
  }

  function resolveRequirements(query = {}) {
    const destination = query.importDestination || query.destinationCountry || 'Indonesia';
    const productId = query.productId || '';
    const family = query.family || '';
    const roleContext = query.roleContext || [];
    return REQUIREMENTS.filter(r =>
      matchesDestination(r, destination) &&
      matchesProduct(r, productId, family) &&
      matchesRole(r, roleContext)
    ).map(r => ({ ...r }));
  }

  function resolveDocuments(query = {}) {
    const destination = query.importDestination || query.destinationCountry || 'Indonesia';
    const productId = query.productId || '';
    const family = query.family || '';
    const roleContext = query.roleContext || [];
    const hasPartner = !!query.hasPartner;
    const shippingPlanned = !!query.shippingPlanned;

    return DOCUMENTS.filter(d => {
      if (!matchesDestination(d, destination)) return false;
      if (!matchesProduct(d, productId, family)) return false;
      if (!matchesRole(d, roleContext)) return false;
      // Stage gating: still show items, but mark shipment docs not yet applicable
      return true;
    }).map(d => {
      const copy = { ...d };
      if (copy.stage === 'B' && !hasPartner) {
        copy.applicability = 'not_applicable';
        copy.gateNote = 'Applicable after a partner is selected.';
      }
      if (copy.stage === 'C' && !shippingPlanned && !hasPartner) {
        copy.applicability = 'not_applicable';
        copy.gateNote = 'Shipment-stage — not missing until partner and shipment are planned.';
      } else if (copy.stage === 'C' && !shippingPlanned) {
        copy.applicability = copy.applicability === 'required' ? 'conditional' : copy.applicability;
        copy.gateNote = 'Prepare when a first shipment is planned.';
      }
      // PEB only when origin is Indonesia
      if (copy.id === 'c_peb' && query.originCountry !== 'Indonesia') {
        copy.applicability = 'not_applicable';
        copy.gateNote = 'PEB applies to Indonesian exports.';
      }
      if (copy.id === 'c_pib' && destination !== 'Indonesia') {
        copy.applicability = 'not_applicable';
      }
      if (copy.id === 'c_eori' && destination !== 'Germany' && query.originCountry !== 'Germany') {
        copy.applicability = 'not_applicable';
      }
      return copy;
    });
  }

  function resolveCepa() {
    return JSON.parse(JSON.stringify(CEPA));
  }

  function classificationLinks(destination) {
    const links = [
      { name: OFFICIAL.a2m.name, url: OFFICIAL.a2m.url },
      { name: OFFICIAL.insw.name, url: OFFICIAL.insw.url },
      { name: OFFICIAL.beacukai.name, url: OFFICIAL.beacukai.url },
      { name: OFFICIAL.zoll.name, url: OFFICIAL.zoll.url }
    ];
    if (destination === 'Indonesia') {
      return [links[1], links[2], links[0], links[3]];
    }
    return [links[0], links[3], links[1], links[2]];
  }

  global.TBTradeData = {
    OFFICIAL,
    CEPA,
    APPLICABILITY,
    PREP_STATUSES,
    STAGES,
    REQUIREMENTS,
    DOCUMENTS,
    resolveRequirements,
    resolveDocuments,
    resolveCepa,
    classificationLinks
  };
})(typeof window !== 'undefined' ? window : globalThis);
