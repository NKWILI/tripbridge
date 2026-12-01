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
      name: 'European Commission — EU–Indonesia trade relations',
      url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia_en',
      scope: 'IEU–CEPA legal status'
    },
    gsp: {
      name: 'EU Generalised Scheme of Preferences (GSP)',
      url: 'https://taxation-customs.ec.europa.eu/customs/rules-origin-goods/preferential-rules-origin/generalised-system-preferences-gsp_en',
      scope: 'GSP / REX preferential origin (through 31 Dec 2026)'
    },
    unece: {
      name: 'UNECE World Forum for Harmonization of Vehicle Regulations (WP.29)',
      url: 'https://unece.org/transport/vehicle-regulations-wp29',
      scope: 'UN vehicle regulations (e.g. R90, R10)'
    }
  };

  /** Research framing — do not invent EIF dates, staging schedules, or product duty rates. */
  const CEPA = {
    agreementName: 'EU–Indonesia Comprehensive Economic Partnership Agreement (IEU–CEPA)',
    status: 'signed_not_in_force',
    statusLabel: 'Signed 21 Nov 2026 — not yet in force; EU and Indonesian ratification / provisional-application notifications still required',
    signatureDate: '2026-11-21',
    entryIntoForce: {
      status: 'not_in_force',
      note: 'Preferential CEPA treatment applies only after entry into force or provisional application on both sides. Early 2027 is a stated target — not guaranteed; confirm notifications on official EC/Indonesia notices before quoting EIF.'
    },
    lastVerified: '2026-12-01',
    currentImportTariff: {
      value: null,
      status: 'pending_research',
      note: 'Look up MFN/applied duty for the verified HS/BTKI or CN code on Access2Markets or INSW/INTR — TripBridge is not a duty calculator. Research context only (not verified product duty): many automotive parts in HS 8708 and 8421 often appear in typical EU MFN ranges around 2.7%–4.5%; confirm the exact code officially.'
    },
    potentialCepaTariff: {
      value: null,
      status: 'pending_research',
      note: 'Preferential CEPA staging is unavailable until EIF/provisional application and product-specific eligibility are confirmed from official schedules. Do not assume 0% or quote preferential savings.'
    },
    gspTransition: {
      indonesiaLeavesGsp: '2027-01-01',
      regulation: 'Commission Delegated Regulation (EU) 2025/1951',
      regulationUrl: 'https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng',
      status: 'verified',
      note: 'Independently checked 2026-12-01: Indonesia is removed from the EU GSP beneficiary list with application from 1 January 2027 (Reg. (EU) 2025/1951). GSP REX preferences apply only to consignments clearing EU customs through 31 Dec 2026. From 1 Jan 2027 Indonesian exports to the EU fall back to MFN unless CEPA or another preference is in force. Do not assume every product currently qualifies for GSP, and do not assume CEPA automatically replaces GSP on 1 Jan 2027.'
    },
    rulesOfOrigin: {
      status: 'needs_verification',
      text: 'After EIF, CEPA preferential origin typically requires meeting product-specific rules (commonly change in tariff heading and/or regional value content — confirm in the legal text for the verified CN/BTKI code). Direct transport and non-alteration conditions apply; third-country transit or storage does not automatically invalidate preference — verify against the agreement and supporting proofs. Maintain BOM / cost records for the required retention period. REX self-certification under EU GSP does not automatically carry over to CEPA.'
    },
    businessBenefit: {
      status: 'illustrative',
      text: 'If and when CEPA enters into force for eligible products, preferential tariffs and clearer origin procedures may improve landed-cost competitiveness versus MFN — validate schedules, rules of origin, and product coverage before quoting savings or contract pricing.'
    },
    sources: [
      OFFICIAL.ecCepa,
      OFFICIAL.a2m,
      OFFICIAL.gsp,
      {
        name: 'EUR-Lex — Commission Delegated Regulation (EU) 2025/1951',
        url: 'https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng',
        scope: 'Indonesia GSP graduation from 1 Jan 2027'
      },
      OFFICIAL.insw,
      OFFICIAL.unece
    ]
  };

  /**
   * Six-digit research HS candidates — NOT final BTKI/CN/TARIC codes.
   * Never auto-assign as verified classification.
   */
  const HS_CANDIDATES = {
    oil_filters: [
      {
        code: '8421.23',
        label: 'Oil / fuel filters for internal combustion engines',
        scope: 'Research heading used for bilateral trade of oil/fuel filter elements. May blend OEM and aftermarket; confirm exact construction.',
        status: 'research_candidate'
      }
    ],
    air_filters: [
      {
        code: '8421.31',
        label: 'Intake air filters for internal combustion engines',
        scope: 'Research heading for air filters. Cabin filters and non-ICE filters may use different lines — confirm product use.',
        status: 'research_candidate'
      }
    ],
    brake_pads: [
      {
        code: '6813.81',
        label: 'Friction materials / pads for brakes (mounted or not)',
        scope: 'Often used for friction pads and linings. Exact construction (mounted pad vs lining material) matters.',
        status: 'research_candidate'
      },
      {
        code: '8708.30',
        label: 'Brakes and servo-brakes; parts thereof',
        scope: 'Broader braking components heading. Pads may fall here or under 6813 depending on how the good is presented — do not pick from the label alone.',
        status: 'research_candidate'
      }
    ],
    brake_discs: [
      {
        code: '8708.30',
        label: 'Brakes and servo-brakes; parts thereof',
        scope: 'Common research heading for discs/drums and related brake parts. Confirm whether a friction-material heading also applies.',
        status: 'research_candidate'
      },
      {
        code: '6813.81',
        label: 'Friction materials (where applicable)',
        scope: 'Relevant mainly when the article is classified as friction material rather than a brake part — verify construction.',
        status: 'research_candidate'
      }
    ],
    shock_absorbers: [
      {
        code: '8708.80',
        label: 'Suspension systems and parts (incl. shock absorbers)',
        scope: 'Research heading for shock absorbers / dampers. Other chassis brackets are not automatically the same line.',
        status: 'research_candidate'
      }
    ]
  };

  const CLASSIFICATION_STATUSES = [
    'research_candidate',
    'user_proposed',
    'verified_with_evidence',
    'unresolved',
    // legacy aliases still accepted in persistence
    'unverified',
    'needs_expert',
    'verified'
  ];

  const APPLICABILITY = ['required', 'conditional', 'needs_verification', 'not_applicable'];
  const PREP_STATUSES = ['not_started', 'in_progress', 'ready', 'needs_expert', 'not_applicable'];
  const STAGES = ['A', 'B', 'C'];

  function req(opts) {
    return {
      id: opts.id,
      name: opts.name,
      abbreviation: opts.abbreviation || '',
      shortLabel: opts.shortLabel || '',
      what: opts.what || '',
      why: opts.why || '',
      when: opts.when || '',
      researchNote: opts.researchNote || '',
      remainingQuestion: opts.remainingQuestion || '',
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
      evidenceType: opts.evidenceType || 'regulatory', // regulatory | commercial | technical
      lastVerificationDate: opts.lastVerificationDate || null
    };
  }

  function resolveHsCandidates(productId) {
    const list = HS_CANDIDATES[productId] || [];
    return list.map(c => ({ ...c }));
  }

  function normalizeClassificationStatus(status) {
    const s = String(status || 'unresolved');
    if (s === 'unverified') return 'unresolved';
    if (s === 'needs_expert') return 'user_proposed';
    if (s === 'verified') return 'verified_with_evidence';
    if (CLASSIFICATION_STATUSES.includes(s)) return s;
    return 'unresolved';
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
    // Indonesia destination (Germany → Indonesia export path)
    req({
      id: 'id_nib_api',
      name: 'NIB — Nomor Induk Berusaha (business ID) & importer context',
      abbreviation: 'NIB',
      shortLabel: 'Indonesian business identification number',
      what: 'NIB is Indonesia’s single business identity number issued via OSS. For importers it is the starting registration context for lawful commercial activity.',
      why: 'Without a valid NIB (and matching KBLI activities), an Indonesian partner cannot normally act as a commercial importer of record.',
      when: 'Before the first commercial import into Indonesia.',
      researchNote: 'Research checklist treats NIB as a core importer registration check for DE→ID shipments; exact KBLI codes (e.g. trading vs manufacturing) must still be confirmed for the partner.',
      remainingQuestion: 'Does the selected partner’s NIB/KBLI cover importing these automotive parts for resale or own use?',
      responsible: 'Indonesian importer of record',
      applicability: 'conditional',
      destinations: ['Indonesia'],
      verificationSource: 'OSS / DJBC',
      sourceUrl: OFFICIAL.oss.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm whether the partner’s NIB/KBLI covers importing these parts.'
    }),
    req({
      id: 'id_api',
      name: 'API — Angka Pengenal Importir',
      abbreviation: 'API',
      shortLabel: 'Importer identification (API-U / API-P)',
      what: 'API identifies the Indonesian party authorised to import. API-U typically covers general trading/resale; API-P is tied to production/own-use import pathways.',
      why: 'Wrong or missing importer identification blocks clearance even when the goods themselves are unrestricted.',
      when: 'Before commercial imports; confirm type matches the business model (resale vs production).',
      researchNote: 'Research separates API-U (commercial resale) from API-P (own production). TripBridge does not auto-select the type.',
      remainingQuestion: 'Is API-U or API-P required for this partner and product flow, and is it active?',
      responsible: 'Indonesian importer of record',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'OSS / DJBC',
      sourceUrl: OFFICIAL.oss.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm API type against the partner’s business model — do not assume API-U for every case.'
    }),
    req({
      id: 'id_btki',
      name: 'BTKI — Indonesian tariff classification',
      abbreviation: 'BTKI',
      shortLabel: 'Indonesia tariff line used to look up measures',
      what: 'BTKI is Indonesia’s goods classification used to investigate duties, Lartas, and related import measures.',
      why: 'Six-digit research HS codes are not enough — PI/LS/SNI/duty outcomes depend on the verified 8-digit BTKI.',
      when: 'During classification research, before quoting landed cost or booking shipment.',
      researchNote: 'Research points users to INSW/INTR for the verified BTKI after choosing a 6-digit candidate.',
      remainingQuestion: 'Which 8-digit BTKI line will the Indonesian broker use to clear this exact SKU?',
      responsible: 'Indonesian importer + customs broker',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW/INTR',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Proposed BTKI must be verified on INSW/INTR — Lartas, PI/LS, and duties depend on the exact 8-digit code.'
    }),
    req({
      id: 'id_pi',
      name: 'PI — Persetujuan Impor (Import Approval)',
      abbreviation: 'PI',
      shortLabel: 'Import approval for certain regulated products',
      what: 'An authorisation required for certain regulated products entering Indonesia when the BTKI line is restricted.',
      why: 'If PI applies and is missing, goods can be held or refused at the border.',
      when: 'Only when the verified BTKI is listed as requiring PI under current Lartas rules — not for every auto part.',
      researchNote: 'Research flags PI as conditional after INSW screening (e.g. under applicable Permendag measures). Not auto-mandatory.',
      remainingQuestion: 'Does the verified BTKI for this SKU currently require PI?',
      responsible: 'Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW Lartas / INTR',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Only if the verified BTKI code is listed as requiring PI — do not assume for all auto parts.'
    }),
    req({
      id: 'id_ls',
      name: 'LS — Laporan Surveyor (Surveyor Report)',
      abbreviation: 'LS',
      shortLabel: 'Preshipment surveyor report where required',
      what: 'A surveyor report that may be required before or for clearance of restricted goods.',
      why: 'Where LS is mandated, shipping without it creates clearance risk.',
      when: 'Only when Lartas/import rules for the verified BTKI demand a surveyor report.',
      researchNote: 'Research treats LS as conditional on the same BTKI screen as PI — never universal for filters/brakes/shocks.',
      remainingQuestion: 'Is LS required for this exact BTKI before dispatch?',
      responsible: 'Indonesian importer / appointed surveyor',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW Lartas / INTR',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Conditional on product HS/BTKI listing — verify before shipment planning.'
    }),
    req({
      id: 'id_sni',
      name: 'SNI — Standar Nasional Indonesia',
      abbreviation: 'SNI',
      shortLabel: 'Indonesian national standard / mandatory certification screen',
      what: 'Indonesia’s national standards system. Some products require mandatory (SNI Wajib) certification; many do not.',
      why: 'If mandatory SNI applies, uncertified goods face market or clearance barriers.',
      when: 'Only when the product/BTKI is listed under mandatory SNI — never assume for every automotive part.',
      researchNote: 'Research explicitly warns not to treat SNI as automatic for brake pads or filters.',
      remainingQuestion: 'Is this SKU under mandatory SNI for the intended Indonesian use?',
      responsible: 'Manufacturer / importer (as applicable)',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'BSN / INSW product measures',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Never assume every brake pad or auto part requires SNI — confirm the exact product and intended use.'
    }),
    req({
      id: 'id_npb',
      name: 'NPB — Nomor Pendaftaran Barang',
      abbreviation: 'NPB',
      shortLabel: 'Product registration number where applicable',
      what: 'A product registration number that may apply to certain regulated goods categories.',
      why: 'Where NPB applies, trading without registration can breach product-control rules.',
      when: 'Only if current Indonesian product-registration rules cover this category.',
      researchNote: 'Research lists NPB as a verification item — applicability is product- and regulation-specific.',
      remainingQuestion: 'Does this product category currently require NPB registration?',
      responsible: 'Indonesian party as required',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW / sector ministry guidance',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Applicability depends on product category and current Indonesian regulations.'
    }),
    req({
      id: 'id_product_restrictions',
      name: 'Lartas — Larangan dan Pembatasan (prohibitions & restrictions)',
      abbreviation: 'Lartas',
      shortLabel: 'Indonesian import prohibition/restriction screen',
      what: 'Indonesia’s framework of import prohibitions and restrictions tied to tariff lines and product measures.',
      why: 'Lartas determines whether PI, LS, sector approvals or bans apply.',
      when: 'After a candidate BTKI exists; re-check before each shipment if rules change.',
      researchNote: 'Research requires screening the verified BTKI on INSW — industry labels alone are insufficient.',
      remainingQuestion: 'What Lartas measures appear for the verified BTKI of this SKU?',
      responsible: 'Importer + exporter jointly research',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'INSW/INTR for verified BTKI',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Screen the verified code — industry label alone is not enough.'
    }),
    req({
      id: 'id_pib',
      name: 'PIB — Pemberitahuan Impor Barang',
      abbreviation: 'PIB',
      shortLabel: 'Indonesian import customs declaration',
      what: 'The Indonesian import declaration filed to clear goods into free circulation (or another regime).',
      why: 'No PIB means no formal import clearance for commercial consignments.',
      when: 'When a shipment is planned — not a “missing document” before shipping is contemplated.',
      researchNote: 'Research checklist includes PIB procedure research for DE→ID flows; timing depends on Incoterms and broker process.',
      remainingQuestion: 'Who will file PIB and which supporting docs does the broker require for this BTKI?',
      responsible: 'Indonesian importer / customs broker',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      verificationSource: 'DJBC / authorised PPJK',
      sourceUrl: OFFICIAL.beacukai.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm PIB filing channel, supporting documents, and timing — not auto-flagged as missing until import is planned.'
    }),
    req({
      id: 'id_product_specs',
      name: 'Product specifications / technical evidence pack',
      shortLabel: 'Commercial technical pack for partner diligence',
      what: 'Part numbers, drawings/specs, materials and performance data shared with the partner.',
      why: 'Buyers use this pack for diligence and fitment; it is separate from border licences unless a measure mandates a specific certificate.',
      when: 'Before or during partner assessment; update when SKUs change.',
      researchNote: 'Research treats quality certificates as commercial unless a Lartas listing mandates them.',
      remainingQuestion: 'Which technical documents does the Indonesian partner require before PO?',
      responsible: 'Manufacturer (exporter)',
      applicability: 'conditional',
      destinations: ['Indonesia'],
      verificationSource: 'Buyer / importer technical requirements',
      evidenceType: 'commercial',
      lastVerificationDate: '2026-11-30',
      note: 'Commercial/technical item data — separate from legally required licences unless mandated.'
    }),
    // Germany / EU destination (Indonesia → Germany export path)
    req({
      id: 'de_eori',
      name: 'EORI — Economic Operators Registration and Identification',
      abbreviation: 'EORI',
      shortLabel: 'EU customs operator identifier',
      what: 'A unique EU identifier for economic operators interacting with customs.',
      why: 'Import/export customs filings in the EU generally require an EORI for the responsible operator.',
      when: 'Before the EU party acts as importer/exporter of record.',
      researchNote: 'Research lists EORI as mandatory for German/EU import pathways in the compliance checklist.',
      remainingQuestion: 'Which EU party holds EORI for this import?',
      responsible: 'EU economic operator acting in customs',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'German Customs / EU EORI',
      sourceUrl: 'https://taxation-customs.ec.europa.eu/customs/customs-procedures-import-and-export/customs-operations/economic-operators-registration-and-identification-number-eori_en',
      lastVerificationDate: '2026-12-01',
      note: 'Confirm who holds EORI for import into Germany/EU.'
    }),
    req({
      id: 'de_cn_taric',
      name: 'EU CN / TARIC classification verification',
      abbreviation: 'CN/TARIC',
      shortLabel: 'EU Combined Nomenclature and TARIC measures',
      what: 'The EU goods code (CN) plus TARIC measures that can add duties, restrictions or document codes.',
      why: 'Duty, VAT treatment and product measures depend on the verified CN/TARIC line — not the 6-digit research heading alone.',
      when: 'During classification research, before quoting duty.',
      researchNote: 'Research requires verifying the 11-digit Zolltarifnummer / CN before clearance.',
      remainingQuestion: 'What is the verified CN/TARIC code for this exact SKU?',
      responsible: 'EU importer + customs broker',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Access2Markets / TARIC',
      sourceUrl: OFFICIAL.a2m.url,
      lastVerificationDate: '2026-11-30',
      note: 'Verify Combined Nomenclature code and any TARIC additional codes before quoting duty or clearance.'
    }),
    req({
      id: 'de_customs_declaration',
      name: 'EU import customs declaration (e.g. ATLAS)',
      shortLabel: 'Electronic import entry into the EU',
      what: 'The electronic import declaration that clears goods into the EU/Germany.',
      why: 'Without a valid import declaration, goods are not released into free circulation.',
      when: 'When the shipment is cleared — not “missing” before shipping is planned.',
      researchNote: 'Research references ATLAS import declaration practice for Germany.',
      remainingQuestion: 'Who files the import declaration and under which procedure?',
      responsible: 'EU importer of record / customs representative',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'German Customs (Zoll) / EU CDS',
      sourceUrl: OFFICIAL.zoll.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm who files and which procedure applies for the shipment.'
    }),
    req({
      id: 'de_ics2_ens',
      name: 'ICS2 Entry Summary Declaration (ENS)',
      abbreviation: 'ICS2 / ENS',
      shortLabel: 'Advance cargo security filing into the EU',
      what: 'An advance Entry Summary Declaration under the EU ICS2 safety/security system for goods brought into the customs territory.',
      why: 'Missing or late ENS can delay loading/carriage or customs handling.',
      when: 'Before arrival into the EU, according to the transport mode timelines — confirm the filing party (often carrier/forwarder, sometimes with trader data).',
      researchNote: 'Research checklist includes ICS2 ENS for ID→DE automotive imports. Exact filing party depends on contract and mode.',
      remainingQuestion: 'Who lodges ENS for this consignment, and are the trader data elements complete?',
      responsible: 'Carrier / forwarder (often) + trader data providers',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'EU ICS2 / German Customs guidance',
      sourceUrl: OFFICIAL.zoll.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm responsible filing party and data hand-off; do not assume the manufacturer always files ENS.'
    }),
    req({
      id: 'de_duties_vat',
      name: 'Import duties and import VAT (EUSt) — rate research',
      shortLabel: 'MFN/preferential duty + German import VAT research',
      what: 'Customs duty (if any) plus import VAT payable on importation into Germany/EU.',
      why: 'Landed-cost quotes fail if duty/VAT assumptions are invented.',
      when: 'After a candidate CN code exists; re-check if preference regime changes (GSP cliff / CEPA EIF).',
      researchNote: 'GSP only through 31 Dec 2026; CEPA rates only after EIF. Typical research MFN ranges are illustrative, not verified product duties.',
      remainingQuestion: 'What are the Access2Markets/TARIC duty and VAT outcomes for the verified CN code on the planned clearance date?',
      responsible: 'EU importer of record',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Access2Markets / TARIC / national VAT rules',
      sourceUrl: OFFICIAL.a2m.url,
      lastVerificationDate: '2026-12-01',
      note: 'Look up MFN/applied duty and import VAT for the verified CN code. Do not invent schedules.'
    }),
    req({
      id: 'de_gsp_rex',
      name: 'GSP / REX preferential origin (time-bounded)',
      abbreviation: 'GSP / REX',
      shortLabel: 'EU GSP preference via REX — ends 1 Jan 2027 for Indonesia',
      what: 'Preferential origin statements under EU GSP using the REX system for eligible Indonesian goods.',
      why: 'Incorrect preference claims create duty risk; after Indonesia’s GSP exit, GSP claims are no longer available.',
      when: 'Only for consignments clearing EU customs through 31 Dec 2026, and only if the product qualifies.',
      researchNote: 'Independently verified: Reg. (EU) 2025/1951 removes Indonesia from GSP beneficiaries from 1 Jan 2027. Do not assume CEPA fills the gap automatically.',
      remainingQuestion: 'Does this product currently qualify for GSP, and will clearance occur before 1 Jan 2027?',
      responsible: 'Indonesian exporter + EU importer',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'EUR-Lex Reg. (EU) 2025/1951 · EU GSP / REX',
      sourceUrl: 'https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng',
      lastVerificationDate: '2026-12-01',
      note: 'REX/GSP only through 31 Dec 2026 clearance. From 1 Jan 2027 plan MFN unless CEPA or another preference is in force.'
    }),
    req({
      id: 'de_product_regs',
      name: 'Applicable EU product / vehicle-component rules',
      shortLabel: 'Product-law screen (not automatic CE marking)',
      what: 'EU/national rules that may apply to vehicle components beyond customs classification.',
      why: 'Customs clearance and product-law compliance are different obligations.',
      when: 'During product diligence for EU sale/import — scope depends on the exact article.',
      researchNote: 'Research warns not to claim all automotive components need CE marking.',
      remainingQuestion: 'Which product-law regime applies to this exact SKU and sales channel?',
      responsible: 'Manufacturer + EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Access2Markets / EU legislation for exact product',
      sourceUrl: OFFICIAL.a2m.url,
      lastVerificationDate: '2026-11-30',
      note: 'Do not claim all automotive components need CE marking — verify the exact product and use.'
    }),
    req({
      id: 'de_type_approval',
      name: 'Relevant type approvals (where required)',
      shortLabel: 'Vehicle-component type approval screen',
      what: 'Type-approval or UNECE regulation conformity that may apply to certain replacement parts.',
      why: 'Generic CE certificates are not a substitute for in-scope vehicle safety approvals.',
      when: 'Only for product categories where type approval/UNECE rules apply.',
      researchNote: 'Research highlights UN R90 for many aftermarket brake pads/discs into the EU — still needs product-scope confirmation.',
      remainingQuestion: 'Is this SKU inside a type-approval / UN regulation scope for EU sale?',
      responsible: 'Manufacturer / authorised representative',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'UNECE WP.29 / EU type-approval rules for the exact category',
      sourceUrl: OFFICIAL.unece.url,
      lastVerificationDate: '2026-11-30',
      note: 'Product- and use-specific. Never auto-require for every part category.'
    }),
    req({
      id: 'de_import_restrictions',
      name: 'Applicable EU import restrictions / measures',
      shortLabel: 'TARIC remedies and product measures',
      what: 'Anti-dumping, safeguards or other TARIC measures that can apply on top of MFN duty.',
      why: 'A 0% preferential scenario can still coexist with other measures.',
      when: 'When verifying the CN/TARIC line.',
      researchNote: 'Research asks users to monitor product measures including possible downstream steel rules — verify per code.',
      remainingQuestion: 'Are any TARIC measures active for this CN code?',
      responsible: 'EU importer of record',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'TARIC / Access2Markets',
      sourceUrl: OFFICIAL.a2m.url,
      lastVerificationDate: '2026-11-30',
      note: 'Check remedies and product measures for the verified HS/CN code.'
    }),
    req({
      id: 'de_conformity',
      name: 'Product-specific conformity evidence',
      shortLabel: 'Technical evidence pack for EU diligence',
      what: 'Test reports, markings and conformity files relevant to the SKU.',
      why: 'Separates legally required evidence from buyer-requested packs.',
      when: 'During partner/buyer diligence and before first shipment where product law applies.',
      researchNote: 'Research distinguishes legal documents from commercial technical packs.',
      remainingQuestion: 'Which conformity documents are legally required vs buyer-requested?',
      responsible: 'Manufacturer (supply) / importer (hold)',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      verificationSource: 'Buyer specs + applicable EU rules',
      sourceUrl: OFFICIAL.a2m.url,
      evidenceType: 'technical',
      lastVerificationDate: '2026-11-30',
      note: 'Distinguish legally required documents from buyer-requested technical packs.'
    }),
    req({
      id: 'de_iatf_iso',
      name: 'IATF 16949 / ISO 9001 quality documentation',
      shortLabel: 'Commercial quality certificates (not automatic customs docs)',
      what: 'Plant quality-system certificates often requested by automotive buyers.',
      why: 'Useful for qualification — not a universal EU legal import requirement.',
      when: 'When the buyer’s vendor matrix requires them.',
      researchNote: 'Research lists IATF/ISO under commercial qualification, not automatic border law.',
      remainingQuestion: 'Does the German buyer contractually require IATF/ISO evidence?',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      destinations: ['Germany'],
      verificationSource: 'Buyer qualification matrix',
      evidenceType: 'commercial',
      lastVerificationDate: '2026-11-30',
      note: 'Commercial qualification evidence — not a universal EU legal import requirement unless mandated.'
    }),
    // Product overlays — conditional / needs_verification; never auto-required
    req({
      id: 'brake_approval_id',
      name: 'Brake friction — Indonesian standards & Lartas screen',
      shortLabel: 'ID import measures for pads/discs (not EU UN R90)',
      what: 'Product-specific Indonesian screen for brake pads/discs covering Lartas, possible SNI and sector approvals.',
      why: 'EU UN R90 rules do not automatically apply to Indonesian imports — investigate Indonesian requirements separately.',
      when: 'After a BTKI candidate exists for the brake SKU.',
      researchNote: 'Research checklist for DE→ID brakes focuses on NIB/API, BTKI/PIB and conditional PI/LS/SNI — not automatic UN R90 for Indonesia.',
      remainingQuestion: 'Which Indonesian measures apply to this brake SKU’s verified BTKI?',
      responsible: 'Manufacturer + Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      families: ['braking'],
      verificationSource: 'INSW + product standards bodies',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Do not impose EU UN R90 as an Indonesian import mandate. Confirm PI/LS/SNI/NPB only if the BTKI screen requires them.'
    }),
    req({
      id: 'filter_lartas_id',
      name: 'Filtration — BTKI & Lartas screen (Indonesia)',
      shortLabel: 'Oil/air filter Indonesian import screen',
      what: 'Classification and Lartas screen for oil/air filter elements entering Indonesia.',
      why: 'Filter constructions can map to different BTKI lines with different measures.',
      when: 'During Indonesian import preparation for filtration SKUs.',
      researchNote: 'Research keeps ISO/IATF as commercial unless a measure mandates them.',
      remainingQuestion: 'Which BTKI line and Lartas measures apply to this filter element?',
      responsible: 'Manufacturer + Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      productIds: ['oil_filters', 'air_filters', 'fuel_filters'],
      families: ['filtration'],
      verificationSource: 'INSW/INTR',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Verify licences and standards per verified code — do not auto-require ISO/IATF as customs documents.'
    }),
    req({
      id: 'shock_lartas_id',
      name: 'Shock absorber — BTKI & import measures screen (Indonesia)',
      shortLabel: 'Damper Indonesian import screen',
      what: 'Indonesian import-measure screen for shock absorbers / dampers.',
      why: 'Chassis brackets are not automatically the same line or measure set as complete dampers.',
      when: 'During Indonesian import preparation for suspension SKUs.',
      researchNote: 'Research flags used/remanufactured damper restrictions separately — verify before shipping non-new goods.',
      remainingQuestion: 'Does the verified BTKI for this damper trigger PI/LS/SNI or used-goods restrictions?',
      responsible: 'Manufacturer + Indonesian importer',
      applicability: 'needs_verification',
      destinations: ['Indonesia'],
      productIds: ['shock_absorbers'],
      families: ['suspension'],
      verificationSource: 'INSW/INTR',
      sourceUrl: OFFICIAL.insw.url,
      lastVerificationDate: '2026-11-30',
      note: 'Do not generalise from other chassis parts.'
    }),
    req({
      id: 'brake_r90_de',
      name: 'UN Regulation No. 90 — replacement braking conformity screen',
      abbreviation: 'UN R90',
      shortLabel: 'EU aftermarket brake pad/disc approval screen',
      what: 'UNECE Regulation No. 90 conformity (E-mark / equivalent) that may apply to aftermarket replacement brake pads, linings and discs sold in the EU.',
      why: 'Generic CE marking is not a substitute for in-scope braking safety approvals.',
      when: 'For EU/Germany sales of in-scope replacement friction products — not automatically for Indonesian imports.',
      researchNote: 'Research treats UN R90 as a core EU-market check for aftermarket pads/discs, still requiring product-scope confirmation.',
      remainingQuestion: 'Is this exact pad/disc inside UN R90 scope for the intended EU sales channel?',
      responsible: 'Manufacturer / EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      productIds: ['brake_pads', 'brake_discs', 'calipers'],
      families: ['braking'],
      verificationSource: 'UNECE R90 / national type-approval practice',
      sourceUrl: OFFICIAL.unece.url,
      lastVerificationDate: '2026-11-30',
      note: 'Verify; do not mark mandatory by default for every braking SKU. Never auto-apply to Indonesian import checklists.'
    }),
    req({
      id: 'filter_specs',
      name: 'Filtration technical / materials documentation',
      shortLabel: 'Filter specs & cross-reference pack',
      what: 'Technical specifications, materials and fitment cross-references for oil/air filters.',
      why: 'Buyers use these for commercial qualification; they are not automatically customs licences.',
      when: 'During partner diligence for filtration cases.',
      researchNote: 'Research separates commercial quality certificates from legally required import documents.',
      remainingQuestion: 'Which filter specs and certificates does the buyer require?',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['oil_filters', 'air_filters', 'fuel_filters'],
      families: ['filtration'],
      verificationSource: 'Buyer / OEM cross-reference requirements',
      evidenceType: 'technical',
      lastVerificationDate: '2026-11-30',
      note: 'Usually commercial/technical evidence — not automatically a customs licence.'
    }),
    req({
      id: 'shock_replacement_de',
      name: 'Shock absorbers — ordinary OEM/replacement conformity screen',
      shortLabel: 'Like-for-like damper screen (no universal TÜV/ABE)',
      what: 'Conformity/marking check for ordinary replacement shock absorbers sold in Germany/EU.',
      why: 'Not every damper needs TÜV/ABE or full WVTA — over-claiming creates false blockers.',
      when: 'For standard replacement dampers (not performance modification kits).',
      researchNote: 'Research distinguishes ordinary replacements from suspension modifications.',
      remainingQuestion: 'Is this SKU a like-for-like replacement or a type-approval-changing modification?',
      responsible: 'Manufacturer / EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      productIds: ['shock_absorbers'],
      families: ['suspension'],
      verificationSource: 'Buyer specs + UNECE / national guidance for dampers',
      sourceUrl: OFFICIAL.unece.url,
      lastVerificationDate: '2026-11-30',
      note: 'Do not assume all suspension imports need German type approval.'
    }),
    req({
      id: 'shock_modified_de',
      name: 'Shock absorbers / suspension — modifications (TÜV / ABE / WVTA screen)',
      abbreviation: 'TÜV / ABE',
      shortLabel: 'Modification / performance kit approval screen',
      what: 'Approval screen for dampers or kits that change vehicle type approval (e.g. lowering/performance).',
      why: 'Modification parts can require ABE, EC type approval or national registration that ordinary replacements do not.',
      when: 'Only when marketed/used as modifying components — not for every standard replacement.',
      researchNote: 'Research lists TÜV/ABE for aftermarket suspension modifications, not as a universal damper rule.',
      remainingQuestion: 'Does this product change the vehicle’s approved configuration?',
      responsible: 'Manufacturer / EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      productIds: ['shock_absorbers', 'control_arms', 'steering_components'],
      families: ['suspension'],
      verificationSource: 'KBA / TÜV / EU WVTA rules for modified vehicle components',
      sourceUrl: OFFICIAL.zoll.url,
      lastVerificationDate: '2026-11-30',
      note: 'Not for every standard replacement part.'
    }),
    req({
      id: 'shock_electronic_de',
      name: 'Electronically controlled dampers — EMC (UN R10) screen',
      abbreviation: 'UN R10',
      shortLabel: 'Active electronic damper EMC screen',
      what: 'EMC / UN R10 screen for dampers with active electronic control.',
      why: 'Passive hydraulic replacements typically fall outside R10; electronic units may not.',
      when: 'Only where the damper integrates active electronics.',
      researchNote: 'Research explicitly separates electronic adaptive dampers from passive replacements.',
      remainingQuestion: 'Does this damper include electronic control that triggers R10/EMC obligations?',
      responsible: 'Manufacturer / EU importer',
      applicability: 'needs_verification',
      destinations: ['Germany'],
      productIds: ['shock_absorbers'],
      families: ['suspension'],
      verificationSource: 'UNECE R10 / EU EMC framework for in-scope electronics',
      sourceUrl: OFFICIAL.unece.url,
      lastVerificationDate: '2026-11-30',
      note: 'Confirm scope before claiming EMC approval is required.'
    }),
    req({
      id: 'suspension_compat',
      name: 'Suspension vehicle-compatibility & performance docs',
      shortLabel: 'Fitment and performance pack',
      what: 'Vehicle-compatibility and performance documentation for suspension parts.',
      why: 'Buyer-requested evidence; legal marking is confirmed separately.',
      when: 'During commercial diligence.',
      researchNote: 'Commercial pack item in research checklist.',
      remainingQuestion: 'Which fitment evidence does the buyer require?',
      responsible: 'Manufacturer',
      applicability: 'conditional',
      productIds: ['shock_absorbers', 'control_arms', 'steering_components'],
      families: ['suspension'],
      verificationSource: 'Buyer technical pack',
      evidenceType: 'technical',
      lastVerificationDate: '2026-11-30',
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
      // PEB only when origin is Indonesia — never active for Germany→Indonesia as export declaration
      if (copy.id === 'c_peb' && query.originCountry !== 'Indonesia') {
        copy.applicability = 'not_applicable';
        copy.gateNote = 'PEB applies to Indonesian exports only — not for Germany→Indonesia as the export filing.';
      }
      if (copy.id === 'c_pib' && destination !== 'Indonesia') {
        copy.applicability = 'not_applicable';
        copy.gateNote = 'PIB is the Indonesian import declaration — not used when Germany/EU is the import destination.';
      }
      if (copy.id === 'c_eori' && destination !== 'Germany' && query.originCountry !== 'Germany') {
        copy.applicability = 'not_applicable';
      }
      if (copy.id === 'c_export_decl') {
        if (query.originCountry === 'Indonesia') {
          copy.name = 'Export Customs Declaration (PEB / Indonesian export filing)';
          copy.note = 'Indonesian PEB (or applicable export filing) when goods leave Indonesia.';
        } else if (query.originCountry === 'Germany') {
          copy.name = 'Export Customs Declaration (EU export / ATLAS export MRN)';
          copy.note = 'EU export declaration when goods leave Germany/EU — not an Indonesian PEB.';
        }
      }
      if (copy.id === 'c_import_decl') {
        if (destination === 'Indonesia') {
          copy.name = 'Import Customs Declaration (PIB)';
          copy.note = 'Indonesian PIB when goods enter Indonesia.';
        } else if (destination === 'Germany') {
          copy.name = 'Import Customs Declaration (EU / ATLAS import)';
          copy.note = 'EU import declaration when goods enter Germany/EU — not an Indonesian PIB.';
        }
      }
      // Distinguish not-due-yet from true not-applicable for stage gating notes
      if (copy.gateNote && /not missing until|Prepare when|after a partner/i.test(copy.gateNote)) {
        copy.dueState = 'not_due_yet';
      } else if (copy.applicability === 'not_applicable') {
        copy.dueState = 'not_applicable';
      } else {
        copy.dueState = 'in_scope';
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
    HS_CANDIDATES,
    CLASSIFICATION_STATUSES,
    APPLICABILITY,
    PREP_STATUSES,
    STAGES,
    REQUIREMENTS,
    DOCUMENTS,
    resolveRequirements,
    resolveDocuments,
    resolveCepa,
    resolveHsCandidates,
    normalizeClassificationStatus,
    classificationLinks
  };
})(typeof window !== 'undefined' ? window : globalThis);
