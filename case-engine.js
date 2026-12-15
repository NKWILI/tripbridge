/* PartPakt Partnership Case engine — automotive Germany↔Indonesia */
(function (global) {
 const uid = () => 'case-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

 const defaultTradeTasks = () => ([
 { id: 'cls', status: 'not_started', notes: '', applicable: true },
 { id: 'eif', status: 'not_started', notes: '', applicable: true },
 { id: 'tariff', status: 'not_started', notes: '', applicable: true },
 { id: 'origin', status: 'not_started', notes: '', applicable: true },
 { id: 'ntm', status: 'not_started', notes: '', applicable: true },
 { id: 'taxes', status: 'not_started', notes: '', applicable: true },
 { id: 'transit', status: 'not_started', notes: '', applicable: true },
 { id: 'docs', status: 'not_started', notes: '', applicable: true },
 { id: 'remedies', status: 'not_started', notes: '', applicable: true },
 { id: 'contract', status: 'not_started', notes: '', applicable: true },
 { id: 'retention', status: 'not_started', notes: '', applicable: true }
 ]);

 const defaultInvestTasks = () => ([
 { id: 'inv_obj', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_kbli', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_fdi', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_struct', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_dd', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_docs', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_risk', status: 'not_started', notes: '', applicable: true },
 { id: 'inv_meet', status: 'not_started', notes: '', applicable: true }
 ]);

 /** Partner qualification items — user marks ≠ legal verification */
 const READY_STATUSES = ['unknown', 'requested', 'supplied', 'under_review', 'reviewed', 'not_applicable'];
 const READY_ANSWERS = ['yes', 'no', 'not_sure', 'not_applicable'];
 const ASSESSMENT_RESPONSES = ['confirmed', 'missing', 'needs_verification', 'not_applicable'];
 const ACTION_STATUSES = ['todo', 'in_progress', 'completed'];
 const READY_SECTIONS = [
 { id: 'product', title: 'Product Compatibility' },
 { id: 'legal', title: 'Company & Legal Registration' },
 { id: 'logistics', title: 'Logistics & Distribution' },
 { id: 'commercial', title: 'Commercial Readiness' },
 { id: 'aftersales', title: 'After-Sales & Support' }
 ];

 /** Initial Partner Screening question ids (Stage 1). All other catalog ids are Detailed Due Diligence. */
 const SCREENING_ITEM_IDS = new Set([
 'product_match', 'technical_fit', 'market_segment', 'product_specs', 'buyer_specs',
 'company_identity',
 'coverage', 'dist_network',
 'dist_experience', 'mfg_experience', 'export_experience'
 ]);

 function assessmentStageForItem(itemId) {
 return SCREENING_ITEM_IDS.has(itemId) ? 'screening' : 'diligence';
 }

 const RESPONSIBILITY_ROLES = ['our_company', 'potential_partner', 'joint', 'third_party', 'unassigned'];

 function normalizeResponsibility(v) {
 return RESPONSIBILITY_ROLES.includes(v) ? v : 'unassigned';
 }

 /** Default action owner / evidence provider for a suggested readiness action. */
 function responsibilityForSuggestion(kind, itemId, caseCompanyName) {
 if (kind === 'meeting' || kind === 'review') {
 return {
 actionOwner: 'our_company',
 evidenceProvider: 'unassigned',
 ownerLabel: caseCompanyName || 'Our company'
 };
 }
 // Evidence requests: we follow up; partner (or authority) supplies
 const thirdParty = /handelsregister|eori|nib|api_u|stp|iso|certificate|customs/i.test(String(itemId || ''));
 return {
 actionOwner: 'our_company',
 evidenceProvider: thirdParty ? 'potential_partner' : 'potential_partner',
 ownerLabel: caseCompanyName || 'Our company'
 };
 }

 const normalizeReadyStatus = (s) => {
 if (s === 'provided_unverified') return 'supplied';
 return READY_STATUSES.includes(s) ? s : 'unknown';
 };

 const normalizeAnswer = (a) => (READY_ANSWERS.includes(a) ? a : '');

 /** Map questionnaire answer → workflow status (does not overwrite requested/supplied/under_review/reviewed). */
 function answerToStatus(answer, currentStatus) {
 const cur = normalizeReadyStatus(currentStatus);
 if (['requested', 'supplied', 'under_review', 'reviewed'].includes(cur) && answer !== 'not_applicable' && answer !== 'no') {
 return cur;
 }
 if (answer === 'yes') return cur === 'unknown' || cur === 'not_applicable' ? 'supplied' : cur;
 if (answer === 'no') return 'unknown';
 if (answer === 'not_sure') return cur === 'reviewed' ? 'under_review' : (cur === 'supplied' ? 'under_review' : (cur === 'unknown' ? 'under_review' : cur));
 if (answer === 'not_applicable') return 'not_applicable';
 return cur;
 }

 /** UI assessment response derived from stored answer/status (legacy-compatible). */
 function assessmentResponseFromItem(item) {
 if (!item) return '';
 const ans = normalizeAnswer(item.answer);
 const st = normalizeReadyStatus(item.status);
 if (ans === 'not_applicable' || st === 'not_applicable') return 'not_applicable';
 if (ans === 'yes' || st === 'supplied' || st === 'reviewed') return 'confirmed';
 if (ans === 'no') return 'missing';
 if (ans === 'not_sure' || st === 'under_review' || st === 'requested') return 'needs_verification';
 return '';
 }

 function applyAssessmentResponse(item, response) {
 const r = ASSESSMENT_RESPONSES.includes(response) ? response : '';
 if (!r) return item;
 if (r === 'confirmed') {
 item.answer = 'yes';
 item.status = item.status === 'reviewed' ? 'reviewed' : 'supplied';
 if (!item.evidenceNote) item.evidenceNote = 'Self-reported / Not independently verified';
 if (!item.suppliedAt) item.suppliedAt = new Date().toISOString();
 } else if (r === 'missing') {
 item.answer = 'no';
 item.status = 'unknown';
 } else if (r === 'needs_verification') {
 item.answer = 'not_sure';
 item.status = item.status === 'requested' ? 'requested' : 'under_review';
 } else if (r === 'not_applicable') {
 item.answer = 'not_applicable';
 item.status = 'not_applicable';
 }
 return item;
 }

 /** Clear a UI assessment answer back to not assessed. */
 function clearAssessmentResponse(item) {
 if (!item) return item;
 item.answer = '';
 item.status = 'unknown';
 if (item.requestedAt) delete item.requestedAt;
 return item;
 }

 function itemAssessed(item) {
 return !!assessmentResponseFromItem(item);
 }

 function itemApplicable(item) {
 return assessmentResponseFromItem(item) !== 'not_applicable'
 && normalizeReadyStatus(item.status) !== 'not_applicable'
 && normalizeAnswer(item.answer) !== 'not_applicable';
 }

 /**
 * Shared assessment counters for all readiness views.
 * Progress = assessed applicable / applicable (completion only — not reliability).
 * Unanswered ≠ gap. N/A is assessed but excluded from applicable capability conclusions.
 */
 function assessmentProgress(pr) {
 const items = (pr && pr.items) || [];
 // Primary counters exclude later-stage (post_appointment) so overview/findings share one model.
 const primary = items.filter(i => i.category !== 'post_appointment');
 const applicable = primary.filter(itemApplicable);
 const assessed = applicable.filter(itemAssessed);
 const notAssessed = applicable.filter(i => !itemAssessed(i));
 const gapsIdentified = applicable.filter(i => assessmentResponseFromItem(i) === 'missing');
 const needsVerification = applicable.filter(i => assessmentResponseFromItem(i) === 'needs_verification');
 const notApplicable = primary.filter(i => assessmentResponseFromItem(i) === 'not_applicable');
 const later = items.filter(i => i.category === 'post_appointment');
 const unresolved = applicable.filter(i =>
 !itemAssessed(i) || ['missing', 'needs_verification'].includes(assessmentResponseFromItem(i))
 );
 const pct = applicable.length ? Math.round(assessed.length / applicable.length * 100) : 0;
 return {
 total: items.length,
 applicable: applicable.length,
 assessed: assessed.length,
 unanswered: notAssessed.length,
 notAssessed: notAssessed.length,
 gapsIdentified: gapsIdentified.length,
 needsVerification: needsVerification.length,
 notApplicable: notApplicable.length,
 later: later.length,
 unresolved: unresolved.length,
 percent: pct
 };
 }

 /** Where an answer can come from — drives readiness grouping (research / public check / partner). */
 const RESEARCH_ITEM_IDS = new Set(['product_match', 'market_segment', 'coverage', 'company_identity']);
 const CHECK_ITEM_IDS = new Set(['handelsregister', 'vat_id', 'eori', 'nib_kbli', 'api_u', 'export_licence']);
 const LATER_ITEM_IDS = new Set(['stp', 'post_appointment_docs']);
 const ANSWER_SOURCE_ORDER = ['research', 'check', 'partner', 'later'];

 function answerSourceForItem(itemId, item) {
  const id = String(itemId || (item && item.id) || '');
  if ((item && item.category === 'post_appointment') || LATER_ITEM_IDS.has(id)) return 'later';
  if (RESEARCH_ITEM_IDS.has(id)) return 'research';
  if (CHECK_ITEM_IDS.has(id)) return 'check';
  return 'partner';
 }

 /** Public-register links for "You can check this yourself" items. Labels are English; UI localises via i18n keys when present. */
 function registerCheckLinks(itemId) {
  const id = String(itemId || '');
  if (id === 'vat_id') {
   return [{
    id: 'vies',
    label: 'VIES VAT validation',
    url: 'https://ec.europa.eu/taxation_customs/vies/',
    hintKey: 'pr_check_vies_hint'
   }];
  }
  if (id === 'eori') {
   return [{
    id: 'eos',
    label: 'EOS EORI validation',
    url: 'https://ec.europa.eu/taxation_customs/dds2/eos/eori_validation.jsp',
    hintKey: 'pr_check_eori_hint'
   }];
  }
  if (id === 'handelsregister') {
   return [{
    id: 'handelsregister',
    label: 'handelsregister.de',
    url: 'https://www.handelsregister.de',
    hintKey: 'pr_check_hr_hint'
   }];
  }
  if (id === 'nib_kbli') {
   return [
    { id: 'oss', label: 'OSS NIB search', url: 'https://oss.go.id', hintKey: 'pr_check_oss_hint' },
    { id: 'ahu', label: 'AHU legal entity', url: 'https://ahu.go.id', hintKey: 'pr_check_ahu_hint' }
   ];
  }
  if (id === 'api_u' || id === 'export_licence') {
   return [{
    id: 'insw',
    label: 'INSW / INATRADE',
    url: 'https://insw.go.id/intr',
    hintKey: 'pr_check_insw_hint'
   }];
  }
  return [];
 }

 /** Short directory text for research items — never invents registration numbers; does not set assessment response. */
 function directoryPrefill(partner, c, itemId) {
  if (!partner) return '';
  const id = String(itemId || '');
  const name = String(partner.name || '').replace(' (FICTIONAL)', '');
  const city = partner.city || '';
  const country = partner.country || '';
  const type = partner.type || (Array.isArray(partner.businessTypes) ? partner.businessTypes[0] : '') || '';
  if (id === 'company_identity') {
   return [name, city, country, type].filter(Boolean).join(' · ');
  }
  if (id === 'product_match') {
   const products = Array.isArray(partner.products) ? partner.products.filter(Boolean) : [];
   const cats = Array.isArray(partner.productCategories) ? partner.productCategories.filter(Boolean) : [];
   const bits = products.length
    ? products.slice(0, 4).map(pid => {
      const meta = findProductMeta(pid) || findProductMetaByLabel(pid);
      return meta ? meta.label : String(pid);
    })
    : cats.slice(0, 4).map(cid => {
      const cat = PRODUCT_CATEGORIES.find(c => c.id === cid);
      return cat ? cat.label : String(cid);
    });
   const note = partner.productCoverageNote ? String(partner.productCoverageNote).slice(0, 160) : '';
   if (bits.length) return bits.join(', ') + (note ? ' — ' + note : '');
   return note || '';
  }
  if (id === 'market_segment') {
   const sector = partner.sector || '';
   const caps = Array.isArray(partner.capabilities) ? partner.capabilities.filter(Boolean).slice(0, 3) : [];
   if (caps.length) return [sector, caps.join(', ')].filter(Boolean).join(' · ');
   return sector || '';
  }
  if (id === 'coverage') {
   const markets = Array.isArray(partner.markets) ? partner.markets.filter(Boolean) : [];
   const target = c && (c.targetCity || c.targetCountry) ? [c.targetCity, c.targetCountry].filter(Boolean).join(', ') : '';
   const listed = markets.length ? markets.join(', ') : [city, country].filter(Boolean).join(', ');
   return target ? (listed + (listed ? ' · ' : '') + 'Case focus: ' + target) : listed;
  }
  return '';
 }

 /** Map engine side string to i18n variant key used in pr_item_<id>_<side>_<field>. */
 function readinessSideKey(sideOrPr) {
  const side = typeof sideOrPr === 'string' ? sideOrPr : (sideOrPr && sideOrPr.side) || '';
  if (side === 'german_supplier') return 'de_supplier';
  if (side === 'german_partner') return 'de_distributor';
  if (side === 'indonesian_supplier') return 'id_supplier';
  if (side === 'indonesian_distributor') return 'id_distributor';
  return '';
 }

 const partnerReadinessCatalogIdDistributor = () => ([
 { id: 'company_identity', section: 'legal', category: 'mandatory', title: 'Company identity', hint: 'Confirm legal name and location against the partner profile — not independent KYC.', question: 'Has the partner’s legal company identity been confirmed for correspondence?', evidenceAsk: 'Please confirm the exact legal company name and registered address for diligence.' },
 { id: 'nib_kbli', section: 'legal', category: 'mandatory', title: 'Company registration (NIB / KBLI)', hint: 'Business registration and licensed KBLI activities for distribution. Marks are not legal verification.', question: 'Can the distributor provide its NIB, and does registered KBLI cover automotive parts distribution?', evidenceAsk: 'Please share NIB evidence and confirm the KBLI activities covering automotive parts distribution.' },
 { id: 'api_u', section: 'legal', category: 'mandatory', title: 'Importer identification (API-U)', hint: 'Relevant if the partner will import for resale. Confirm who is importer of record — not automatically mandatory for every case.', question: 'Does the partner have appropriate API-U importer status if it will import for resale?', evidenceAsk: 'Please confirm importer-of-record responsibility and share API-U / importer-status evidence if you will import our parts for resale.' },
 { id: 'stp', section: 'legal', category: 'post_appointment', title: 'Distribution registration (STP)', hint: 'Often relevant after formal appointment — later-stage requirement.', question: 'Is STP registration relevant at the current appointment stage?', evidenceAsk: 'Is STP registration expected once a distribution appointment is signed?' },
 { id: 'product_match', section: 'product', category: 'mandatory', title: 'Specific product coverage', hint: 'Distinguish exact product listing from category-only claims in listed data.', question: 'Does the partner explicitly handle the selected product (not only the broader category)?', evidenceAsk: 'Which exact products in this family do you currently distribute?' },
 { id: 'product_certs', section: 'product', category: 'conditional', title: 'Standards & certifications', hint: 'Product-family dependent — mark N/A if not yet applicable.', question: 'Are relevant product standards or certifications addressed for this component family?', evidenceAsk: 'Which product-specific permits or certifications apply to this automotive component family?' },
 { id: 'technical_fit', section: 'product', category: 'commercial', title: 'Technical specification handling', hint: 'Ability to handle manufacturer specs — self-reported until verified.', question: 'Can the partner handle the manufacturer’s technical specifications for this product?', evidenceAsk: 'Can you confirm capability to handle our technical specifications, drawings and packaging requirements?' },
 { id: 'market_segment', section: 'product', category: 'commercial', title: 'Automotive market focus', hint: 'Aftermarket / OEM / workshop channel relevance.', question: 'Does the partner serve the relevant automotive replacement-parts market segment?', evidenceAsk: 'Which automotive customer segments do you serve with comparable parts?' },
 { id: 'dist_network', section: 'logistics', category: 'commercial', title: 'Distribution network', hint: 'Sales / dealer network claims remain unverified statements.', question: 'Does the partner operate a distribution network suitable for these components?', evidenceAsk: 'Please describe your distribution network (regions, channels, key accounts).' },
 { id: 'coverage', section: 'logistics', category: 'commercial', title: 'Geographic coverage', hint: 'City/region coverage relative to the Partnership Case preference.', question: 'Does the partner’s geographic coverage match the intended market area?', evidenceAsk: 'Which cities or regions would you cover for our product line?' },
 { id: 'warehouse', section: 'logistics', category: 'commercial', title: 'Warehouse & inventory capability', hint: 'Storage and inbound/outbound capacity for components.', question: 'Does the partner have warehouse and inventory capability suitable for these components?', evidenceAsk: 'Please describe warehouse location, capacity and inventory capability for our components.' },
 { id: 'import_customs', section: 'logistics', category: 'conditional', title: 'Import & customs handling', hint: 'Who handles customs when goods enter Indonesia — not legal advice.', question: 'Are import and customs-handling arrangements clear for this partnership?', evidenceAsk: 'Who will handle customs clearance and what forwarder/importer arrangements do you use?' },
 { id: 'dist_experience', section: 'commercial', category: 'commercial', title: 'Automotive distribution experience', hint: 'Relevant product-line distribution history (self-reported until verified).', question: 'Does the partner already distribute comparable automotive components?', evidenceAsk: 'Can you outline your experience distributing comparable automotive components (brands, channels, years)?' },
 { id: 'order_quantities', section: 'commercial', category: 'commercial', title: 'Expected order quantities', hint: 'Do not invent volumes — capture discussion status only.', question: 'Have expected order quantities or MOQ expectations been discussed?', evidenceAsk: 'What order quantities or MOQ would you expect for an initial trial and ongoing supply?' },
 { id: 'pricing_terms', section: 'commercial', category: 'commercial', title: 'Pricing & commercial expectations', hint: 'No assumed agreed prices.', question: 'Have pricing and commercial expectations been clarified (without assuming agreement)?', evidenceAsk: 'What commercial expectations should we prepare for (price lists, margins, exclusivity)?' },
 { id: 'payment_delivery', section: 'commercial', category: 'commercial', title: 'Payment & delivery terms', hint: 'Discussion status only — not negotiated contracts.', question: 'Have preferred payment and delivery terms been identified for discussion?', evidenceAsk: 'Which payment and Incoterms / delivery terms do you typically use with foreign principals?' },
 { id: 'post_appointment_docs', section: 'commercial', category: 'post_appointment', title: 'Post-appointment documentation', hint: 'Documents typically obtained only after formal appointment.', question: 'Which post-appointment documents will both parties need after signing?', evidenceAsk: 'Which commercial documents do you expect after a formal appointment?' },
 { id: 'aftersales', section: 'aftersales', category: 'commercial', title: 'Warranty & technical support', hint: 'Technicians, spare-parts stock, warranty handling.', question: 'Can the partner provide warranty handling and technical support?', evidenceAsk: 'Please share your warranty policy and technical/after-sales support procedures.' },
 { id: 'returns', section: 'aftersales', category: 'commercial', title: 'Returns handling', hint: 'Returns/RMA process claims are self-reported.', question: 'Does the partner have a returns process suitable for these components?', evidenceAsk: 'How do you handle returns, defects and credit notes for imported parts?' },
 { id: 'training', section: 'aftersales', category: 'commercial', title: 'Product training & customer service', hint: 'Workshop training and customer-service capacity.', question: 'Can the partner provide product training and customer service for this line?', evidenceAsk: 'What training and customer-service support can you provide for our products?' }
 ]);

 const partnerReadinessCatalogIdSupplier = () => ([
 { id: 'company_identity', section: 'legal', category: 'mandatory', title: 'Company identity', hint: 'Confirm legal name and manufacturing location — not independent KYC.', question: 'Has the supplier’s legal company identity been confirmed?', evidenceAsk: 'Please confirm the exact legal company name and factory address for diligence.' },
 { id: 'nib_kbli', section: 'legal', category: 'mandatory', title: 'Business registration (NIB / KBLI)', hint: 'Registration and activities covering manufacturing / supply.', question: 'Can the supplier confirm NIB/KBLI activities covering automotive component manufacturing?', evidenceAsk: 'Please share NIB evidence and confirm KBLI activities covering manufacturing of our component type.' },
 { id: 'export_licence', section: 'legal', category: 'conditional', title: 'Export-related registrations', hint: 'Mark N/A if not relevant at this enquiry stage — do not invent mandatory licences.', question: 'Are any export-related registrations relevant for this supplier relationship?', evidenceAsk: 'Which export-related registrations or documents apply to shipments of this product?' },
 { id: 'product_match', section: 'product', category: 'mandatory', title: 'Specific product capability', hint: 'Exact product vs category-level manufacturing claims.', question: 'Does the supplier manufacture or supply the exact selected product?', evidenceAsk: 'Which exact products in this family can you currently supply?' },
 { id: 'product_specs', section: 'product', category: 'mandatory', title: 'Product specifications', hint: 'Drawings, materials, tolerances — not independently verified here.', question: 'Can the supplier provide product specifications for this component?', evidenceAsk: 'Please share product specifications relevant to our enquiry.' },
 { id: 'iso_iatf', section: 'product', category: 'conditional', title: 'ISO 9001 / IATF 16949', hint: 'Customer-dependent — mark N/A if not required for this enquiry stage.', question: 'Does the supplier hold ISO 9001 or IATF 16949 where relevant to the customer?', evidenceAsk: 'Please share ISO 9001 / IATF 16949 certificate references if held (reference only).' },
 { id: 'inspection_reports', section: 'product', category: 'commercial', title: 'Testing & inspection reports', hint: 'Sample/inspection evidence for qualification.', question: 'Can the supplier provide product testing or inspection reports?', evidenceAsk: 'Please share available testing/inspection report references for this product family.' },
 { id: 'mfg_experience', section: 'logistics', category: 'commercial', title: 'Production capacity', hint: 'Stated capacity remains self-reported until verified.', question: 'Does the supplier have production capacity matching expected volumes?', evidenceAsk: 'Please outline current production capacity and typical lead times for this component.' },
 { id: 'lead_times', section: 'logistics', category: 'commercial', title: 'Lead times & delivery', hint: 'Sample and serial lead-time claims are discussion points only.', question: 'Have sample and production lead times been clarified?', evidenceAsk: 'What sample and serial-production lead times should we plan for?' },
 { id: 'export_experience', section: 'logistics', category: 'commercial', title: 'Export experience', hint: 'Prior export to EU/Germany if claimed.', question: 'Does the supplier have export experience to the EU or Germany?', evidenceAsk: 'Please summarise prior export experience to the EU/Germany if any.' },
 { id: 'traceability', section: 'logistics', category: 'commercial', title: 'Quality management & traceability', hint: 'Lot/batch traceability practices.', question: 'Does the supplier maintain production traceability for these components?', evidenceAsk: 'Please describe production traceability (lot/batch) for these components.' },
 { id: 'order_quantities', section: 'commercial', category: 'commercial', title: 'MOQ & order quantities', hint: 'Do not invent volumes.', question: 'Have MOQ and expected order quantities been discussed?', evidenceAsk: 'What MOQ and packaging quantities apply to this product?' },
 { id: 'pricing_terms', section: 'commercial', category: 'commercial', title: 'Pricing & commercial expectations', hint: 'No assumed agreed prices.', question: 'Have pricing expectations been clarified for discussion (without assuming agreement)?', evidenceAsk: 'What pricing basis and commercial expectations should we prepare for?' },
 { id: 'payment_delivery', section: 'commercial', category: 'commercial', title: 'Payment & delivery terms', hint: 'Discussion status only.', question: 'Have preferred payment and delivery terms been identified?', evidenceAsk: 'Which payment and delivery terms do you typically use for export orders?' },
 { id: 'post_appointment_docs', section: 'commercial', category: 'post_appointment', title: 'Supply-agreement stage documents', hint: 'Formal supply terms typically after technical qualification.', question: 'What commercial documents are expected before a first serial order?', evidenceAsk: 'What commercial documents do you expect before a first order?' },
 { id: 'aftersales', section: 'aftersales', category: 'commercial', title: 'Warranty policy', hint: 'Warranty claims remain self-reported.', question: 'Has the supplier’s warranty policy been clarified?', evidenceAsk: 'Please share your warranty policy for exported components.' },
 { id: 'defect_handling', section: 'aftersales', category: 'commercial', title: 'Defect & replacement handling', hint: 'How claims and replacements are handled.', question: 'How does the supplier handle defects and replacement parts?', evidenceAsk: 'Please describe your defect-claim and replacement-parts process.' },
 { id: 'tech_docs', section: 'aftersales', category: 'commercial', title: 'Technical documentation & support', hint: 'Datasheets, installation notes, support contacts.', question: 'Can the supplier provide technical documentation and product support?', evidenceAsk: 'Which technical documents and support contacts accompany shipments?' }
 ]);

 const partnerReadinessCatalogDeDistributor = () => ([
 { id: 'company_identity', section: 'legal', category: 'mandatory', title: 'Company identity', hint: 'Confirm legal name and location — not independent KYC.', question: 'Has the partner’s legal company identity been confirmed?', evidenceAsk: 'Please confirm the exact legal company name and registered address.' },
 { id: 'handelsregister', section: 'legal', category: 'mandatory', title: 'Commercial register (Handelsregister)', hint: 'Register extract / number for identity checks — not financial reliability proof.', question: 'Can the partner share current Handelsregister information?', evidenceAsk: 'Please share a current Handelsregisterauszug or register number for diligence.' },
 { id: 'vat_id', section: 'legal', category: 'mandatory', title: 'VAT identification (USt-IdNr.)', hint: 'Useful for commercial identity — not a suitability certificate.', question: 'Can the partner confirm its VAT identification for correspondence?', evidenceAsk: 'What VAT ID (USt-IdNr.) should we use for commercial correspondence?' },
 { id: 'eori', section: 'legal', category: 'conditional', title: 'EORI (if handling EU customs)', hint: 'Relevant if this company acts as EU importer of record — not automatically mandatory.', question: 'Is EORI relevant because this partner handles EU customs clearance?', evidenceAsk: 'Who is the EU importer of record, and do they hold an EORI?' },
 { id: 'product_match', section: 'product', category: 'mandatory', title: 'Specific product coverage', hint: 'Exact product vs category-only distribution claims.', question: 'Does the partner explicitly handle the selected product?', evidenceAsk: 'Which exact products in this family do you currently distribute or buy?' },
 { id: 'buyer_specs', section: 'product', category: 'mandatory', title: 'Technical & commercial expectations', hint: 'Quality, sample and documentation expectations.', question: 'What technical requirements apply to this product partnership?', evidenceAsk: 'What supplier qualification, sample approval and documentation steps do you require?' },
 { id: 'quality_expectation', section: 'product', category: 'commercial', title: 'Quality-system expectations', hint: 'ISO 9001 / IATF or other buyer-specific requirements.', question: 'Which quality certificates or process evidence are expected?', evidenceAsk: 'Which quality certificates or process evidence are mandatory for your approved-supplier list?' },
 { id: 'market_segment', section: 'product', category: 'commercial', title: 'Automotive market focus', hint: 'Aftermarket / OEM channel relevance.', question: 'Does the partner serve the relevant automotive market segment?', evidenceAsk: 'Which automotive customer segments do you serve?' },
 { id: 'procurement_auth', section: 'logistics', category: 'commercial', title: 'Distribution / procurement capability', hint: 'Purchasing authority or distribution reach as applicable.', question: 'Does the partner have distribution or procurement capabilities matching this partnership?', evidenceAsk: 'Who is authorised to approve sampling, purchasing or distribution commitments?' },
 { id: 'coverage', section: 'logistics', category: 'commercial', title: 'Geographic coverage', hint: 'German / EU coverage claims are self-reported.', question: 'Does the partner’s geographic coverage match the intended market area?', evidenceAsk: 'Which regions would you cover for this product line?' },
 { id: 'warehouse', section: 'logistics', category: 'commercial', title: 'Warehouse & logistics', hint: 'Storage and inbound capacity.', question: 'Does the partner have warehouse or logistics arrangements suitable for these components?', evidenceAsk: 'Please describe warehouse / logistics arrangements for imported components.' },
 { id: 'import_customs', section: 'logistics', category: 'conditional', title: 'Import & customs handling', hint: 'Who clears EU customs — discussion only.', question: 'Are EU import and customs-handling arrangements clear?', evidenceAsk: 'Who handles EU customs clearance for your imports?' },
 { id: 'order_quantities', section: 'commercial', category: 'commercial', title: 'Expected order quantities', hint: 'Do not invent volumes.', question: 'Have expected order quantities been discussed?', evidenceAsk: 'What trial and ongoing order quantities would you expect?' },
 { id: 'pricing_terms', section: 'commercial', category: 'commercial', title: 'Pricing & commercial expectations', hint: 'No assumed agreed prices.', question: 'Have pricing expectations been clarified for discussion?', evidenceAsk: 'What commercial expectations should we prepare for?' },
 { id: 'payment_delivery', section: 'commercial', category: 'commercial', title: 'Payment & delivery terms', hint: 'Discussion status only.', question: 'Have preferred payment and delivery terms been identified?', evidenceAsk: 'Which payment and delivery terms do you typically use?' },
 { id: 'post_appointment_docs', section: 'commercial', category: 'post_appointment', title: 'Supply-agreement stage documents', hint: 'Formal terms after qualification.', question: 'What commercial documents do you expect before a first order?', evidenceAsk: 'What commercial documents do you expect before a first order?' },
 { id: 'aftersales', section: 'aftersales', category: 'commercial', title: 'Warranty & technical support', hint: 'Self-reported capability.', question: 'Can the partner provide warranty handling and technical support?', evidenceAsk: 'Please share warranty and after-sales procedures for this product line.' },
 { id: 'returns', section: 'aftersales', category: 'commercial', title: 'Returns handling', hint: 'RMA process claims are self-reported.', question: 'Does the partner have a suitable returns process?', evidenceAsk: 'How do you handle returns and defects for imported parts?' },
 { id: 'training', section: 'aftersales', category: 'commercial', title: 'Product training & customer service', hint: 'Training capacity claims are self-reported.', question: 'Can the partner provide product training and customer service?', evidenceAsk: 'What training and customer-service support can you provide?' }
 ]);

 const partnerReadinessCatalogDeSupplier = () => ([
 { id: 'company_identity', section: 'legal', category: 'mandatory', title: 'Company identity', hint: 'Confirm legal name and manufacturing location.', question: 'Has the manufacturer’s legal company identity been confirmed?', evidenceAsk: 'Please confirm the exact legal company name and factory address.' },
 { id: 'handelsregister', section: 'legal', category: 'mandatory', title: 'Commercial register (Handelsregister)', hint: 'Register extract / number — not financial reliability proof.', question: 'Can the manufacturer share current Handelsregister information?', evidenceAsk: 'Please share a current Handelsregisterauszug or register number.' },
 { id: 'vat_id', section: 'legal', category: 'mandatory', title: 'VAT identification (USt-IdNr.)', hint: 'Commercial identity for correspondence.', question: 'Can the manufacturer confirm its VAT identification?', evidenceAsk: 'What VAT ID (USt-IdNr.) should we use for correspondence?' },
 { id: 'eori', section: 'legal', category: 'conditional', title: 'EORI (if exporting / customs)', hint: 'Relevant if the manufacturer handles EU export customs — not always mandatory.', question: 'Is EORI relevant for this manufacturer’s export process?', evidenceAsk: 'Do you hold an EORI for export customs formalities?' },
 { id: 'product_match', section: 'product', category: 'mandatory', title: 'Specific product capability', hint: 'Exact product vs category-level claims.', question: 'Does the manufacturer produce the exact selected product?', evidenceAsk: 'Which exact products in this family can you supply?' },
 { id: 'product_specs', section: 'product', category: 'mandatory', title: 'Product specifications', hint: 'Drawings, materials, tolerances.', question: 'Can the manufacturer provide product specifications for this component?', evidenceAsk: 'Please share product specifications relevant to our enquiry.' },
 { id: 'iso_iatf', section: 'product', category: 'conditional', title: 'ISO 9001 / IATF 16949', hint: 'Mark N/A if not required at this stage.', question: 'Does the manufacturer hold ISO 9001 or IATF 16949 where relevant?', evidenceAsk: 'Please share ISO 9001 / IATF 16949 certificate references if held.' },
 { id: 'quality_expectation', section: 'product', category: 'commercial', title: 'Quality evidence', hint: 'PPAP/sample/inspection expectations.', question: 'What quality evidence can the manufacturer provide for qualification?', evidenceAsk: 'Which quality documents accompany samples and serial supply?' },
 { id: 'mfg_experience', section: 'logistics', category: 'commercial', title: 'Production capacity', hint: 'Self-reported capacity.', question: 'Does the manufacturer have production capacity matching expected volumes?', evidenceAsk: 'Please outline production capacity and typical lead times.' },
 { id: 'lead_times', section: 'logistics', category: 'commercial', title: 'Lead times & delivery', hint: 'Sample and serial lead times.', question: 'Have sample and production lead times been clarified?', evidenceAsk: 'What sample and serial lead times should we plan for?' },
 { id: 'export_experience', section: 'logistics', category: 'commercial', title: 'Export experience', hint: 'Prior export to Indonesia / ASEAN if claimed.', question: 'Does the manufacturer have export experience to Indonesia or ASEAN?', evidenceAsk: 'Please summarise prior export experience to Indonesia/ASEAN if any.' },
 { id: 'traceability', section: 'logistics', category: 'commercial', title: 'Quality management & delivery', hint: 'Traceability and delivery capability.', question: 'Does the manufacturer maintain traceability and reliable delivery processes?', evidenceAsk: 'Please describe lot/batch traceability and delivery arrangements.' },
 { id: 'order_quantities', section: 'commercial', category: 'commercial', title: 'MOQ & order quantities', hint: 'Do not invent volumes.', question: 'Have MOQ and expected order quantities been discussed?', evidenceAsk: 'What MOQ applies to this product?' },
 { id: 'pricing_terms', section: 'commercial', category: 'commercial', title: 'Pricing & commercial expectations', hint: 'No assumed agreed prices.', question: 'Have pricing expectations been clarified for discussion?', evidenceAsk: 'What pricing basis should we prepare for?' },
 { id: 'payment_delivery', section: 'commercial', category: 'commercial', title: 'Payment & delivery terms', hint: 'Discussion status only.', question: 'Have preferred payment and delivery terms been identified?', evidenceAsk: 'Which payment and delivery terms do you typically use for export?' },
 { id: 'post_appointment_docs', section: 'commercial', category: 'post_appointment', title: 'Supply-agreement stage documents', hint: 'Formal terms after qualification.', question: 'What commercial documents are expected before a first order?', evidenceAsk: 'What commercial documents do you expect before a first order?' },
 { id: 'aftersales', section: 'aftersales', category: 'commercial', title: 'Warranty policy', hint: 'Self-reported.', question: 'Has the manufacturer’s warranty policy been clarified?', evidenceAsk: 'Please share your warranty policy for exported components.' },
 { id: 'defect_handling', section: 'aftersales', category: 'commercial', title: 'Defect & replacement handling', hint: 'Claims process.', question: 'How does the manufacturer handle defects and replacement parts?', evidenceAsk: 'Please describe your defect-claim and replacement-parts process.' },
 { id: 'tech_docs', section: 'aftersales', category: 'commercial', title: 'Technical documentation & support', hint: 'Datasheets and support.', question: 'Can the manufacturer provide technical documentation and product support?', evidenceAsk: 'Which technical documents and support contacts accompany shipments?' }
 ]);

 function isSupplierPartnerType(type) {
 return /manufactur|supplier|tier|technology/.test(String(type || '').toLowerCase());
 }

 function resolvePartnerProfile(partnerCountry, opts = {}) {
 const type = String(opts.partnerType || opts.type || '').toLowerCase();
 const supplier = isSupplierPartnerType(type);
 if (partnerCountry === 'Germany') {
 if (supplier) {
 return { side: 'german_supplier', catalog: partnerReadinessCatalogDeSupplier(), profile: 'german_supplier' };
 }
 return {
 side: 'german_partner',
 catalog: partnerReadinessCatalogDeDistributor(),
 profile: /buyer/.test(type) ? 'buyer' : 'german_distributor'
 };
 }
 if (supplier) {
 return { side: 'indonesian_supplier', catalog: partnerReadinessCatalogIdSupplier(), profile: 'supplier' };
 }
 return { side: 'indonesian_distributor', catalog: partnerReadinessCatalogIdDistributor(), profile: 'distributor' };
 }

 const partnerReadinessCatalog = (partnerCountry, opts = {}) =>
 resolvePartnerProfile(partnerCountry, opts).catalog;

 function emptyReadyItem(meta) {
 return {
 id: meta.id,
 category: meta.category,
 section: meta.section || 'commercial',
 status: 'unknown',
 answer: '',
 evidenceNote: '',
 notes: '',
 askPartner: '',
 requestedAt: null,
 suppliedAt: null,
 reviewedAt: null,
 reviewedBy: ''
 };
 }

 function defaultPartnerReadiness(partnerCountry, opts = {}) {
 const profile = resolvePartnerProfile(partnerCountry, opts);
 return {
 side: profile.side,
 profile: profile.profile,
 scanStep: 0,
 scanComplete: false,
 items: profile.catalog.map(emptyReadyItem),
 actionPlan: [],
 qualificationNotes: '',
 missingWarnings: []
 };
 }

 function migratePartnerReadiness(pr, partnerCountry, opts = {}) {
 if (!pr) return defaultPartnerReadiness(partnerCountry, opts);
 const profile = resolvePartnerProfile(partnerCountry, opts);
 const byId = Object.fromEntries((pr.items || []).map(i => [i.id, i]));
 pr.side = profile.side;
 pr.profile = profile.profile;
 if (pr.scanStep == null) pr.scanStep = 0;
 if (pr.scanComplete == null) pr.scanComplete = false;
 if (!Array.isArray(pr.actionPlan)) pr.actionPlan = [];
 pr.items = profile.catalog.map(meta => {
 const prev = byId[meta.id];
 if (!prev) return emptyReadyItem(meta);
 return {
 id: meta.id,
 category: meta.category,
 section: meta.section || prev.section || 'commercial',
 status: normalizeReadyStatus(prev.status),
 answer: normalizeAnswer(prev.answer),
 evidenceNote: prev.evidenceNote || '',
 notes: prev.notes || '',
 askPartner: prev.askPartner || '',
 requestedAt: prev.requestedAt || null,
 suppliedAt: prev.suppliedAt || null,
 reviewedAt: prev.reviewedAt || null,
 reviewedBy: prev.reviewedBy || ''
 };
 });
 pr.actionPlan = (pr.actionPlan || []).map(normalizeAction);
 return pr;
 }

 function normalizeAction(a = {}) {
 let st = a.status;
 if (st === 'done' || st === 'completed') st = 'completed';
 else if (st === 'open' || st === 'todo') st = 'todo';
 else if (st === 'in_progress') st = 'in_progress';
 else st = 'todo';
 return {
 id: a.id || ('act-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 title: a.title || a.text || '',
 description: a.description || '',
 itemId: a.itemId == null ? null : a.itemId,
 owner: a.owner || '',
 actionOwner: normalizeResponsibility(a.actionOwner || ''),
 evidenceProvider: normalizeResponsibility(a.evidenceProvider || ''),
 priority: Number(a.priority) || 2,
 deadline: a.deadline || '',
 status: st,
 suggestedNext: a.suggestedNext || '',
 source: a.source || 'gap_analysis',
 kind: a.kind || (a.source === 'manual' ? 'manual' : 'request'),
 archived: !!a.archived
 };
 }

 function reportStatusLabel(row) {
 const response = row.response != null ? row.response : assessmentResponseFromItem(row);
 if (response === 'not_applicable' || row.status === 'not_applicable') return 'Not applicable';
 if (row.category === 'post_appointment' && !response) return 'Later-stage requirement';
 if (response === 'confirmed' || row.status === 'supplied' || row.status === 'reviewed') {
 return 'Confirmed — self-reported (not independently verified)';
 }
 if (response === 'needs_verification' || row.status === 'under_review' || row.status === 'requested') {
 return 'Needs verification';
 }
 if (response === 'missing' || row.answer === 'no') return 'Gap identified';
 if (!response) return 'Not assessed';
 return row.status || 'Not assessed';
 }

 function emptyMeetingPack() {
 return {
 objective: '',
 partnerSnapshot: '',
 productSpecs: '',
 marketFindings: [],
 missingDocs: [],
 openTradeQuestions: [],
 techCommercialQuestions: [],
 agenda: '',
 expectedDecisions: '',
 proposedAt: '',
 meetingLink: '',
 status: 'Draft',
 updatedAt: null
 };
 }

 const DOC_REQUEST_STATUSES = ['draft', 'requested', 'received', 'closed'];

 function normalizeDocRequest(dr = {}) {
 return {
 id: dr.id || ('dr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 partnerId: dr.partnerId == null ? null : Number(dr.partnerId),
 itemId: dr.itemId == null ? null : dr.itemId,
 actionId: dr.actionId == null ? null : dr.actionId,
 title: dr.title || '',
 draftMessage: dr.draftMessage || '',
 status: DOC_REQUEST_STATUSES.includes(dr.status) ? dr.status : 'draft',
 evidenceNote: dr.evidenceNote || '',
 messageId: dr.messageId || null,
 createdAt: dr.createdAt || new Date().toISOString(),
 updatedAt: dr.updatedAt || null
 };
 }

 /** Sync draft document requests from readiness action-plan request items — no duplicates. */
 function syncDocumentRequestsFromGaps(c, companyId, partnerCountry, opts = {}) {
 ensureCaseShape(c);
 const id = Number(companyId);
 if (!c.documentRequests[id]) c.documentRequests[id] = [];
 const list = c.documentRequests[id].map(normalizeDocRequest);
 c.documentRequests[id] = list;
 const country = partnerCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 syncActionPlan(c, id, country, opts);
 const pr = c.partnerReadiness[id];
 const catalog = partnerReadinessCatalog(country, opts);
 const actions = (pr?.actionPlan || []).filter(a => a.kind === 'request' && a.itemId && a.status !== 'completed');
 actions.forEach(a => {
 if (list.some(dr => dr.itemId === a.itemId && dr.status !== 'closed')) return;
 const meta = catalog.find(x => x.id === a.itemId);
 list.push(normalizeDocRequest({
 partnerId: id,
 itemId: a.itemId,
 actionId: a.id,
 title: meta?.title || a.title,
 draftMessage: meta?.evidenceAsk || a.title || a.description,
 status: 'draft'
 }));
 });
 c.documentRequests[id] = list;
 return list;
 }

 function documentRequestsForPartner(c, companyId) {
 ensureCaseShape(c);
 const id = Number(companyId);
 if (!Array.isArray(c.documentRequests[id])) c.documentRequests[id] = [];
 c.documentRequests[id] = c.documentRequests[id].map(normalizeDocRequest);
 return c.documentRequests[id];
 }

 /** Automotive replacement-parts catalog used by onboarding + case products */
 const PRODUCT_CATEGORIES = [
 {
 id: 'braking',
 label: 'Braking Systems',
 image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'brake_pads', label: 'Brake pads', family: 'braking', inScope: true },
 { id: 'brake_discs', label: 'Brake discs', family: 'braking', inScope: true },
 { id: 'calipers', label: 'Calipers', family: 'braking', futureScope: true }
 ]
 },
 {
 id: 'filtration',
 label: 'Filtration Systems',
 image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'oil_filters', label: 'Oil filters', family: 'filtration', inScope: true },
 { id: 'air_filters', label: 'Air filters', family: 'filtration', inScope: true },
 { id: 'fuel_filters', label: 'Fuel filters', family: 'filtration', futureScope: true }
 ]
 },
 {
 id: 'suspension',
 label: 'Suspension Systems',
 image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'shock_absorbers', label: 'Shock absorbers', family: 'suspension', inScope: true },
 { id: 'control_arms', label: 'Control arms', family: 'suspension', futureScope: true },
 { id: 'steering_components', label: 'Steering components', family: 'suspension', futureScope: true }
 ]
 },
 {
 id: 'engine',
 label: 'Engine Components',
 image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'pistons', label: 'Pistons', family: 'engine', futureScope: true },
 { id: 'belts', label: 'Belts', family: 'engine', futureScope: true },
 { id: 'water_pumps', label: 'Water pumps', family: 'engine', futureScope: true }
 ]
 },
 {
 id: 'transmission',
 label: 'Transmission & Drivetrain',
 image: 'https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'clutches', label: 'Clutches', family: 'transmission', futureScope: true },
 { id: 'gearboxes', label: 'Gearboxes', family: 'transmission', futureScope: true },
 { id: 'drive_shafts', label: 'Drive shafts', family: 'transmission', futureScope: true }
 ]
 },
 {
 id: 'electrical',
 label: 'Electrical Components',
 image: 'https://images.unsplash.com/photo-1511919884225-aad5a2a3f0c5?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'sensors', label: 'Sensors', family: 'electrical', futureScope: true },
 { id: 'alternators', label: 'Alternators', family: 'electrical', futureScope: true },
 { id: 'starters', label: 'Starters', family: 'electrical', futureScope: true }
 ]
 },
 {
 id: 'cooling',
 label: 'Cooling Systems',
 image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'radiators', label: 'Radiators', family: 'cooling', futureScope: true },
 { id: 'cooling_fans', label: 'Cooling fans', family: 'cooling', futureScope: true },
 { id: 'thermostats', label: 'Thermostats', family: 'cooling', futureScope: true }
 ]
 },
 {
 id: 'other',
 label: 'Other Replacement Parts',
 image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=480&q=60',
 products: [
 { id: 'custom', label: 'Custom product', family: 'general_auto', custom: true, futureScope: true }
 ]
 }
 ];

 const PRIORITY_PRODUCT_IDS = [
 'oil_filters', 'air_filters', 'brake_pads', 'brake_discs', 'shock_absorbers'
 ];

 function isProductInResearchScope(productIdOrEntry) {
 const id = productIdOrEntry && typeof productIdOrEntry === 'object'
 ? productIdOrEntry.id
 : productIdOrEntry;
 if (!id || id === 'legacy' || id === 'custom') return false;
 const meta = findProductMeta(id);
 return !!(meta && meta.inScope);
 }

 function isCaseInResearchScope(c) {
 const primary = primaryCaseProduct(c);
 return primary ? isProductInResearchScope(primary) : false;
 }

 function listOnboardingCategories() {
 return PRODUCT_CATEGORIES
 .map(cat => ({
 ...cat,
 products: cat.products.filter(p => p.inScope)
 }))
 .filter(cat => cat.products.length > 0);
 }

 function partnerIdForShortlist(companyId) {
 if (companyId == null || companyId === '') return companyId;
 const s = String(companyId).trim();
 const n = Number(companyId);
 if (!Number.isFinite(n) || String(n) !== s) return companyId;
 return companyId;
 }

 function shortlistIdMatches(stored, companyId) {
 if (stored === companyId) return true;
 const n = Number(companyId);
 if (Number.isFinite(n) && stored === n) return true;
 return String(stored) === String(companyId);
 }

 const BUSINESS_TYPES = [
 { id: 'manufacturer', label: 'Manufacturer', objectives: [{ id: 'find_distributor', label: 'Find a distributor' }] },
 { id: 'distributor', label: 'Distributor / Importer', objectives: [{ id: 'find_manufacturer', label: 'Find a manufacturer' }] },
 { id: 'wholesaler', label: 'Wholesaler', objectives: [{ id: 'find_supplier', label: 'Find a supplier' }] }
 ];

 /** Target cities by partner/market country — single source for filters, trip, corridor inference. */
 const CITIES_BY_COUNTRY = {
 Germany: ['Berlin', 'Frankfurt', 'Hamburg', 'Munich', 'Stuttgart'],
 Indonesia: ['Jakarta', 'Bekasi', 'Bandung', 'Karawang', 'Surabaya']
 };
 const TARGET_CITY_COUNTRY = Object.fromEntries(
 Object.entries(CITIES_BY_COUNTRY).flatMap(([country, cities]) => cities.map(city => [city, country]))
 );
 function citiesForCountry(country) {
 return (CITIES_BY_COUNTRY[country] || []).slice();
 }

 function isSourcingObjective(objective) {
 return ['find_manufacturer', 'find_supplier', 'find_tech_partner'].includes(objective);
 }

 function normalizeCorridorCountry(value) {
 const s = String(value || '').trim();
 if (/^germany$/i.test(s)) return 'Germany';
 if (/^indonesia$/i.test(s)) return 'Indonesia';
 return null;
 }

 /**
 * Single case-derived trade context for Market, Partners and Trade Preparation.
 * Does not invent a corridor when home country, target country or objective are missing.
 */
 function resolveCaseTradeContext(c) {
 if (!c) {
 return {
 complete: false,
 missing: ['partnership case'],
 homeCountry: null,
 targetPartnerCountry: null,
 targetCity: 'all',
 exportOrigin: null,
 importDestination: null,
 marketResearchCountry: null,
 partnerRole: null,
 partnerTypes: null,
 objective: null,
 sourcing: null,
 viewMode: null,
 product: null,
 goodsFlowLabel: null,
 message: 'Create or open a Partnership Case to determine trade direction.'
 };
 }
 ensureCaseShape(c);

 let homeCountry = normalizeCorridorCountry(c.originCountry);
 if (!homeCountry && c.role === 'german') homeCountry = 'Germany';
 if (!homeCountry && c.role === 'indonesian') homeCountry = 'Indonesia';

 const targetCity = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
 let targetPartnerCountry = normalizeCorridorCountry(c.targetCountry);
 // Legacy heal: derive target country from known city only when target country was never saved.
 if (!targetPartnerCountry && targetCity && TARGET_CITY_COUNTRY[targetCity]) {
 targetPartnerCountry = TARGET_CITY_COUNTRY[targetCity];
 }

 const objective = c.objective || null;
 const product = primaryCaseProduct(c);
 const missing = [];
 if (!homeCountry) missing.push('home country');
 if (!targetPartnerCountry) missing.push('target partner country');
 if (!objective) missing.push('business objective');
 if (!product || isGenericProductLabel(product.customLabel || product.label)) missing.push('product');

 const complete = missing.length === 0;
 const sourcing = objective ? isSourcingObjective(objective) : null;
 let exportOrigin = null;
 let importDestination = null;
 let marketResearchCountry = null;
 if (homeCountry && targetPartnerCountry && objective) {
 if (sourcing) {
 // Find manufacturer/supplier: goods originate in target country, import into home market
 exportOrigin = targetPartnerCountry;
 importDestination = homeCountry;
 marketResearchCountry = targetPartnerCountry;
 } else {
 // Find distributor/buyers: export from home into target market
 exportOrigin = homeCountry;
 importDestination = targetPartnerCountry;
 marketResearchCountry = targetPartnerCountry;
 }
 }

 const partnerTypes = objective ? partnerTypesForObjective(objective) : null;
 const partnerRole = objective ? defaultPartnerTypeForObjective(objective) : null;
 const viewMode = sourcing == null
 ? null
 : (sourcing ? 'supplier_landscape' : 'destination_market');

 return {
 complete: complete && !!(exportOrigin && importDestination),
 missing,
 homeCountry,
 targetPartnerCountry,
 targetCity: targetCity || 'all',
 exportOrigin,
 importDestination,
 marketResearchCountry,
 partnerRole,
 partnerTypes,
 objective,
 sourcing,
 viewMode,
 product: product && !isGenericProductLabel(product.customLabel || product.label) ? product : null,
 goodsFlowLabel: (exportOrigin && importDestination) ? `${exportOrigin} → ${importDestination}` : null,
 message: missing.length
 ? `Trade direction needs: ${missing.join(', ')}. Open Edit setup to complete the Partnership Case.`
 : null
 };
 }

 function objectivesForBusinessTypes(types) {
 const seen = new Set();
 const out = [];
 (types || []).forEach(tid => {
 const bt = BUSINESS_TYPES.find(b => b.id === tid);
 (bt?.objectives || []).forEach(o => {
 if (!seen.has(o.id)) { seen.add(o.id); out.push(o); }
 });
 });
 return out;
 }

 function findProductMeta(productId) {
 for (const cat of PRODUCT_CATEGORIES) {
 const p = cat.products.find(x => x.id === productId);
 if (p) return { ...p, categoryId: cat.id, categoryLabel: cat.label, image: cat.image };
 }
 return null;
 }

 /** Match catalog product by exact/near label when id is missing or legacy. */
 function findProductMetaByLabel(label) {
 const raw = String(label || '').trim().toLowerCase();
 if (!raw || isGenericProductLabel(raw)) return null;
 const all = PRODUCT_CATEGORIES.flatMap(cat =>
 cat.products.map(p => ({ ...p, categoryId: cat.id, categoryLabel: cat.label, image: cat.image }))
 );
 const exact = all.find(p => String(p.label).toLowerCase() === raw);
 if (exact) return exact;
 // Prefer longest label contained in the free-text (avoids "filter" matching too broadly)
 const contained = all
 .filter(p => raw.includes(String(p.label).toLowerCase()))
 .sort((a, b) => String(b.label).length - String(a.label).length);
 return contained[0] || null;
 }

 function categoryIdForFamily(family) {
 if (!family || family === 'general_auto') return '';
 const cat = PRODUCT_CATEGORIES.find(c => c.id === family || c.products.some(p => p.family === family));
 return cat ? cat.id : '';
 }

 function normalizeProductEntry(p) {
 if (!p) return null;
 if (typeof p === 'string') {
 const meta = findProductMeta(p) || findProductMetaByLabel(p);
 if (meta) {
 return {
 id: meta.id,
 label: meta.label,
 categoryId: meta.categoryId,
 family: meta.family || detectProductFamily(meta.label),
 custom: !!meta.custom,
 customLabel: meta.custom ? p : ''
 };
 }
 const family = detectProductFamily(p);
 const categoryId = categoryIdForFamily(family) || 'other';
 return { id: 'legacy', label: p, categoryId, family: family || 'general_auto', custom: true, customLabel: p };
 }
 const byId = p.id && p.id !== 'legacy' && p.id !== 'custom' ? findProductMeta(p.id) : null;
 const labelHint = p.customLabel || p.label || '';
 const byLabel = (!byId && labelHint) ? findProductMetaByLabel(labelHint) : null;
 const meta = byId || byLabel || {};
 const family = p.family || meta.family || detectProductFamily(labelHint || meta.label || '');
 let categoryId = p.categoryId || meta.categoryId || '';
 // Heal mis-tagged legacy / "other" entries when family or catalog match is known
 if ((!categoryId || categoryId === 'other') && meta.categoryId) categoryId = meta.categoryId;
 if ((!categoryId || categoryId === 'other') && family && family !== 'general_auto') {
 categoryId = categoryIdForFamily(family) || categoryId || 'other';
 }
 if (!categoryId) categoryId = 'other';
 const resolvedId = (p.id && p.id !== 'legacy') ? (meta.id || p.id) : (meta.id || p.id || 'custom');
 const custom = !!(p.custom || meta.custom) && !byId && !byLabel;
 return {
 id: resolvedId,
 label: meta.label || p.label || p.customLabel || 'Custom product',
 categoryId,
 family: family || 'general_auto',
 custom,
 customLabel: custom ? (p.customLabel || p.label || '') : (byLabel && p.customLabel ? p.customLabel : '')
 };
 }

 function productsToDescription(products) {
 return (products || []).map(p => (p.custom && p.customLabel) ? p.customLabel : p.label).filter(Boolean).join(', ');
 }

 function detectProductFamily(text) {
 const s = String(text || '').toLowerCase();
 if (/brake|braking|pad|disc brake|caliper|friction/.test(s)) return 'braking';
 if (/filter|filtration|oil filter|air filter|fuel filter/.test(s)) return 'filtration';
 if (/shock|absorber|control arm|steering|suspension/.test(s)) return 'suspension';
 if (/piston|belt|water pump|engine/.test(s)) return 'engine';
 if (/clutch|gearbox|drive shaft|transmission|drivetrain/.test(s)) return 'transmission';
 if (/sensor|alternator|starter|electrical|mechatronic|actuator/.test(s)) return 'electrical';
 if (/radiator|cooling fan|thermostat|cooling/.test(s)) return 'cooling';
 if (/seal|nvh|gasket|damping/.test(s)) return 'sealing_nvh';
 if (/bracket|stamp|metal|mounting|pressed/.test(s)) return 'metal_stamp';
 return 'general_auto';
 }

 function partnerTypesForObjective(objective) {
 if (objective === 'find_distributor') return ['Distribution partner', 'Commercial agent', 'Service partner'];
 if (objective === 'find_manufacturer') return ['Manufacturing partner', 'Technology supplier'];
 if (objective === 'find_supplier') return ['Manufacturing partner', 'Technology supplier', 'Distribution partner'];
 if (objective === 'find_buyers') return ['Distribution partner', 'Manufacturing partner'];
 return null; // no hard filter
 }

 /** Business-type tags that satisfy an objective when company.type label differs (e.g. dual-role groups). */
 function partnerBusinessTypesForObjective(objective) {
 if (objective === 'find_distributor') return ['distributor', 'wholesaler'];
 if (objective === 'find_manufacturer') return ['manufacturer'];
 if (objective === 'find_supplier') return ['manufacturer', 'distributor', 'wholesaler'];
 if (objective === 'find_buyers') return ['distributor', 'manufacturer', 'wholesaler'];
 return [];
 }

 function companyMatchesPartnerRole(company, objective) {
 const wanted = partnerTypesForObjective(objective);
 if (!wanted || !wanted.length) return true;
 if (wanted.includes(company.type)) return true;
 const bt = companyBusinessTypes(company);
 const wantedBt = partnerBusinessTypesForObjective(objective);
 return wantedBt.some(w => bt.includes(w));
 }

 /**
 * Partner type the readiness question list is chosen from. A company listed under one
 * role but also tagged with the role the case goal asks for (e.g. a manufacturing group
 * that also distributes, in a find_distributor case) is assessed in the role the user
 * is looking for. Otherwise its listed type is kept.
 */
 const GOAL_ROLE = {
 find_distributor: { type: 'Distribution partner', bt: ['distributor', 'wholesaler'] },
 find_manufacturer: { type: 'Manufacturing partner', bt: ['manufacturer'] }
 };
 function readinessPartnerType(company, c) {
 const listed = (company && company.type) || '';
 const goal = c && GOAL_ROLE[c.objective];
 if (!company || !goal) return listed;
 const wanted = partnerTypesForObjective(c.objective) || [];
 if (wanted.includes(listed)) return listed;
 const bt = companyBusinessTypes(company);
 return goal.bt.some(b => bt.includes(b)) ? goal.type : listed;
 }
 function readinessOptsFor(company, c) {
 return { partnerType: readinessPartnerType(company, c) };
 }

 /** Default partner-type filter value for a case objective (dropdown option value). */
 function defaultPartnerTypeForObjective(objective) {
 const wanted = partnerTypesForObjective(objective) || [];
 if (objective === 'find_distributor') return 'Distribution partner';
 if (objective === 'find_manufacturer') return 'Manufacturing partner';
 if (objective === 'find_supplier') return 'Manufacturing partner';
 if (objective === 'find_buyers') return 'Distribution partner';
 return wanted[0] || 'all';
 }

 function entryStrategiesForObjective(objective, targetCountry) {
 const dest = targetCountry || 'Indonesia';
 const destAdj = dest === 'Germany' ? 'German' : 'Indonesian';
 if (objective === 'find_manufacturer' || objective === 'find_supplier' || objective === 'find_tech_partner') {
 return [
 { id: 'direct_sourcing', titleKey: 'mi_strat_direct_sourcing_title', howKey: 'mi_strat_direct_sourcing_how', title: 'Direct sourcing from manufacturer', how: `Import ${destAdj} parts directly from the manufacturer.`, pros: 'Margin control; direct technical dialogue.', risks: 'You carry importer duties and stock risk.', investigate: ['MOQ', 'Quality docs', 'Importer role'] },
 { id: 'authorised_distribution', titleKey: 'mi_strat_authorised_distribution_title', howKey: 'mi_strat_authorised_distribution_how', title: 'Authorized distribution partnership', how: 'Become an authorised distributor for a foreign principal.', pros: 'Brand support; clearer territory rules.', risks: 'Exclusivity and performance clauses.', investigate: ['Territory', 'Marketing support', 'Warranty process'] },
 { id: 'bulk_supply', titleKey: 'mi_strat_bulk_supply_title', howKey: 'mi_strat_bulk_supply_how', title: 'Bulk supply agreement', how: 'Negotiate recurring wholesale volumes without exclusive branding.', pros: 'Flexible assortment.', risks: 'Weaker brand differentiation.', investigate: ['Price breaks', 'Lead times', 'Returns'] }
 ];
 }
 if (objective === 'find_buyers') {
 return [
 { id: 'direct', titleKey: 'mi_strat_direct_buyers_title', howKey: 'mi_strat_direct_buyers_how', title: 'Direct B2B / key accounts', how: 'Sell directly to qualified buyers with contracted logistics.', pros: 'Closer customer control.', risks: 'Higher sales cost.', investigate: ['Buyer specs', 'Sample gates'] },
 { id: 'distributor', titleKey: 'mi_strat_distributor_title', howKey: 'mi_strat_distributor_buyers_how', title: 'Local distributor / importer', how: `Appoint a distributor in ${dest} to reach multiple buyers.`, pros: 'Faster coverage.', risks: 'Margin share.', investigate: ['Channel coverage', 'Importer capability'] },
 { id: 'agent', titleKey: 'mi_strat_agent_title', howKey: 'mi_strat_agent_buyers_how', title: 'Commercial agent', how: 'Commission-based introductions without stock obligation.', pros: 'Lower commitment.', risks: 'Weaker after-sales leverage.', investigate: ['Network quality'] }
 ];
 }
 // Manufacturer / default: find distributor abroad
 return [
 { id: 'distributor', titleKey: 'mi_strat_distributor_title', howKey: 'mi_strat_distributor_how', title: 'Local distributor / importer', how: `Appoint a partner in ${dest} to import, stock, sell and support your parts.`, pros: 'Faster market access; local relationships.', risks: 'Margin share; brand and service control.', investigate: ['Importer capability', 'Warehouse', 'After-sales'] },
 { id: 'agent', titleKey: 'mi_strat_agent_title', howKey: 'mi_strat_agent_how', title: 'Commercial agent', how: 'Commission-based representation without stock obligation.', pros: 'Lower commitment.', risks: 'Weaker after-sales leverage.', investigate: ['Network quality', 'Who imports'] },
 { id: 'direct', titleKey: 'mi_strat_direct_title', howKey: 'mi_strat_direct_how', title: 'Direct B2B sales', how: 'Sell to workshops, fleets or key accounts with a contracted logistics partner.', pros: 'Closer customer control.', risks: 'Higher sales cost; compliance still required.', investigate: ['Key accounts', 'Service SLA'] }
 ];
 }

 function productTradeHints(family, originCountry, targetCountry) {
 const gi = originCountry === 'Germany' && targetCountry === 'Indonesia';
 const common = {
 classification: 'Proposed HS/BTKI or CN codes stay unverified until a customs specialist confirms them.',
 cepa: 'Do not claim IEU–CEPA preferential tariffs as operational until entry into force is verified for the product.'
 };
 if (family === 'braking') {
 return {
 ...common,
 familyLabel: 'Replacement / friction braking components',
 productNotes: gi
 ? 'Investigate Indonesian import controls, possible SNI/Lartas applicability, and who acts as importer of record for brake pads. Preferential CEPA rates are not assumed.'
 : 'Investigate whether UN Regulation No. 90 (or other EU rules) applies to the exact replacement braking category. Do not auto-require CE marking without confirming applicability.',
 researchQuestions: [
 'Which exact vehicle applications and pad references are in scope?',
 gi ? 'Does this pad family need PI / LS / SNI under current Indonesian rules?' : 'Does UN R90 (or another EU rule) apply to this replacement braking component?',
 'Who will be importer of record and hold the relevant customs identifiers?'
 ],
 shipmentStage: ['Commercial invoice', 'Packing list', 'Transport document', 'Applicable import permits', 'Origin evidence if claimed']
 };
 }
 if (family === 'metal_stamp') {
 return {
 ...common,
 familyLabel: 'Stamped / metal mounting components',
 productNotes: gi
 ? 'Metal brackets usually focus on HS classification, material certificates and importer clearance — do not invent brake-specific approvals.'
 : 'Buyer qualification often needs drawings, material specs, capacity and quality evidence (ISO/IATF where the customer requires). Do not auto-demand UN R90.',
 researchQuestions: [
 'What tolerances, material grade and coating are required?',
 'Does the buyer require PPAP / sample approval before serial supply?',
 'Who is the EU importer of record and do they hold an EORI?'
 ],
 shipmentStage: ['Commercial invoice', 'Packing list', 'Transport document', 'Material / inspection docs as agreed', 'Origin evidence if claimed']
 };
 }
 if (family === 'filtration') {
 return {
 ...common,
 familyLabel: 'Filtration systems (oil / air / fuel)',
 productNotes: gi
 ? 'Confirm BTKI classification and any Indonesian import measures for the filter type. Do not assume CEPA preference.'
 : 'Confirm HS/CN classification and any buyer quality specs for filtration aftermarket parts into Germany/EU.',
 researchQuestions: [
 'Which exact filter applications (engine, cabin, fuel) are in scope?',
 'What micron rating / OEM cross-references are required?',
 'Who acts as importer of record for these filters?'
 ],
 shipmentStage: ['Commercial invoice', 'Packing list', 'Transport document', 'Product specs / cross-reference list', 'Origin evidence if claimed']
 };
 }
 if (family === 'suspension' || family === 'engine' || family === 'transmission' || family === 'electrical' || family === 'cooling') {
 const labels = {
 suspension: 'Suspension & steering parts',
 engine: 'Engine components',
 transmission: 'Transmission & drivetrain parts',
 electrical: 'Electrical / mechatronic parts',
 cooling: 'Cooling-system parts'
 };
 return {
 ...common,
 familyLabel: labels[family] || 'Replacement parts',
 productNotes: 'Confirm HS/BTKI or CN classification for this exact part family and validate licences/standards before quoting. Preferential CEPA rates are not assumed.',
 researchQuestions: [
 'What is the verified HS / BTKI or CN code for this exact product?',
 'Which buyer standards or import controls apply to this part family?',
 'Who handles customs clearance and after-sales?'
 ],
 shipmentStage: ['Commercial invoice', 'Packing list', 'Transport document', 'Applicable permits', 'Origin evidence if claimed']
 };
 }
 return {
 ...common,
 familyLabel: 'Automotive replacement parts (general)',
 productNotes: 'Confirm product-family rules before treating any licence, standard or approval as mandatory.',
 researchQuestions: [
 'What is the verified HS / BTKI or CN code for this exact product?',
 'Which NTMs or buyer standards apply to this product family?',
 'Who handles customs clearance and after-sales?'
 ],
 shipmentStage: ['Commercial invoice', 'Packing list', 'Transport document', 'Applicable permits', 'Origin evidence if claimed']
 };
 }

 function travelDocGuidance(travelerCountry, destinationCountry) {
 if (travelerCountry === 'Germany' && destinationCountry === 'Indonesia') {
 return {
 title: 'Entry guidance — German traveler → Indonesia',
 items: [
 { label: 'Passport validity', note: 'Confirm current Indonesian immigration rules for your nationality and trip purpose.' },
 { label: 'Visa / VOA eligibility', note: 'Business meetings and factory visits may require a specific permission — verify on official immigration pages before travel. PartPakt does not infer nationality from company country.' },
 { label: 'Invitation / host details', note: 'Carry partner invitation, meeting agenda and host contact for border questions.' },
 { label: 'Return / onward ticket', note: 'Airlines and immigration may ask for proof of onward travel.' }
 ],
 sources: [
 { name: 'Indonesian immigration (Kemenimipas)', url: 'https://www.imigrasi.go.id/' }
 ],
 disclaimer: 'PartPakt does not issue visas or verify eligibility. Requirements depend on nationality, residence status, destination and activity — verify official sources.'
 };
 }
 if (travelerCountry === 'Indonesia' && destinationCountry === 'Germany') {
 return {
 title: 'Entry guidance — Indonesian traveler → Germany (Schengen short stay)',
 items: [
 { label: 'VIDEX visa application', note: 'Complete and sign the current German Embassy / VFS business visa application form when required for your nationality and stay.' },
 { label: 'Passport', note: 'Must meet Schengen validity and blank-page requirements applicable to your nationality.' },
 { label: 'Biometric photo', note: 'Use the embassy photograph specification.' },
 { label: 'Company cover letter', note: 'Explain trip purpose, itinerary and cost responsibility.' },
 { label: 'German business invitation', note: 'Invitation should identify visitor, companies, purpose and cost responsibility.' },
 { label: 'Travel health insurance', note: 'Schengen-compliant coverage as required by the current embassy checklist.' },
 { label: 'Flight & hotel reservations', note: 'Provide itinerary evidence — reservations are planning notes, not completed bookings.' }
 ],
 sources: [
 { name: 'German Embassy Jakarta — business visa guidance', url: 'https://jakarta.diplo.de/' }
 ],
 disclaimer: 'PartPakt does not issue visas or infer nationality from company country. Follow the embassy checklist current on the application date.'
 };
 }
 return {
 title: 'Travel-document guidance',
 items: [{ label: 'Official sources', note: 'Confirm passport, visa and purpose-of-travel rules with the destination country’s official authorities for your nationality.' }],
 sources: [],
 disclaimer: 'Not legal or immigration advice. Do not assume visa rules from company country alone.'
 };
 }

 /** Confirmed in-person only — legacy meetings without format do not unlock trip planning. */
 function isTripEligibleMeeting(m) {
 if (!m) return false;
 return m.status === 'Confirmed' && m.format === 'in_person';
 }

 const TRIP_PREP_STATUSES = ['not_started', 'prepared', 'needs_verification', 'not_applicable'];

 const TRAVEL_PREP_ITEMS = [
 { id: 'passport', group: 'entry', label: 'Passport validity' },
 { id: 'visa', group: 'entry', label: 'Visa / business-entry requirements' },
 { id: 'insurance', group: 'entry', label: 'Travel insurance' },
 { id: 'invitation', group: 'entry', label: 'Relevant invitation letter (if available)' },
 { id: 'entry_docs', group: 'entry', label: 'Additional entry documents (if applicable)' },
 { id: 'flight', group: 'transport', label: 'Flight planning' },
 { id: 'airport_transfer', group: 'transport', label: 'Airport transfers' },
 { id: 'local_transport', group: 'transport', label: 'Local transport' },
 { id: 'between_meetings', group: 'transport', label: 'Transport between business meetings' },
 { id: 'hotel', group: 'accommodation', label: 'Hotel planning' },
 { id: 'checkin', group: 'accommodation', label: 'Check-in / check-out dates' },
 { id: 'hotel_area', group: 'accommodation', label: 'Preferred accommodation area' },
 { id: 'hotel_ref', group: 'accommodation', label: 'Booking reference or notes' },
 { id: 'meeting_pack', group: 'business', label: 'Meeting Pack' },
 { id: 'presentation', group: 'business', label: 'Company presentation' },
 { id: 'catalogue', group: 'business', label: 'Product catalogue' },
 { id: 'specs', group: 'business', label: 'Product specifications' },
 { id: 'samples', group: 'business', label: 'Relevant product samples' },
 { id: 'readiness_qs', group: 'business', label: 'Questions from Partner Readiness' },
 { id: 'commercial_points', group: 'business', label: 'Commercial discussion points' }
 ];

 function visitChecklistCatalog(partnerType) {
 const common = [
 { id: 'confirm_address', label: 'Confirm visit address and entrance' },
 { id: 'confirm_host', label: 'Confirm host / contact person' },
 { id: 'confirm_time', label: 'Confirm appointment time' },
 { id: 'ppe', label: 'Check site safety or PPE instructions' },
 { id: 'samples_demo', label: 'Prepare product samples and demonstrations' },
 { id: 'tech_questions', label: 'Review technical questions' },
 { id: 'commercial_questions', label: 'Prepare commercial questions' },
 { id: 'nda', label: 'Confirm NDA requirements if applicable' },
 { id: 'visit_notes', label: 'Record visit notes' },
 { id: 'follow_up', label: 'Record follow-up actions' }
 ];
 const type = String(partnerType || '').toLowerCase();
 if (/manufactur|supplier|technology/.test(type)) {
 return common.concat([
 { id: 'production_capacity', label: 'Discuss production capacity' },
 { id: 'quality_process', label: 'Review quality processes' },
 { id: 'lead_times', label: 'Clarify lead times' },
 { id: 'export_capability', label: 'Confirm export capabilities' }
 ]);
 }
 if (/distribut|import|buyer|wholesaler|agent/.test(type)) {
 return common.concat([
 { id: 'warehouse_tour', label: 'Review warehouse / inventory capability' },
 { id: 'distribution_network', label: 'Discuss distribution network' },
 { id: 'customer_coverage', label: 'Confirm customer / geographic coverage' },
 { id: 'aftersales_setup', label: 'Review after-sales support setup' }
 ]);
 }
 return common;
 }

 function emptyTripPlan() {
 const prep = {};
 TRAVEL_PREP_ITEMS.forEach(i => { prep[i.id] = 'not_started'; });
 return {
 generated: false,
 arrivalDate: '',
 departureDate: '',
 accommodationNotes: '',
 tripNotes: '',
 purpose: '',
 destinationCity: '',
 destinationCountry: '',
 startKey: 'hotel',
 activities: [],
 travelPrep: prep,
 travelNotes: {
 flights: '',
 transfers: '',
 local: '',
 between: '',
 hotel: '',
 hotelArea: '',
 bookingRef: '',
 checkIn: '',
 checkOut: ''
 },
 visitChecklists: {},
 meetingIds: [],
 updatedAt: null
 };
 }

 function normalizeTripPlan(plan) {
 const base = emptyTripPlan();
 if (!plan || typeof plan !== 'object') return base;
 const prep = { ...base.travelPrep, ...(plan.travelPrep || {}) };
 Object.keys(prep).forEach(k => {
 if (!TRIP_PREP_STATUSES.includes(prep[k])) prep[k] = 'not_started';
 });
 return {
 ...base,
 ...plan,
 travelPrep: prep,
 travelNotes: { ...base.travelNotes, ...(plan.travelNotes || {}) },
 activities: Array.isArray(plan.activities) ? plan.activities : [],
 visitChecklists: plan.visitChecklists && typeof plan.visitChecklists === 'object' ? plan.visitChecklists : {},
 meetingIds: Array.isArray(plan.meetingIds) ? plan.meetingIds : []
 };
 }

 /** A meeting belongs to a case unless it was left behind by a direction change. Legacy meetings without caseId stay shared. */
 function meetingBelongsToCase(m, caseId) {
 if (!m || m.supersededDirection) return false;
 return !m.caseId || !caseId || m.caseId === caseId;
 }

 function tripEligibleMeetings(meetings, caseId) {
 return (meetings || []).filter(m => meetingBelongsToCase(m, caseId) && isTripEligibleMeeting(m));
 }

 /**
 * The case's direction changed (or the case is being reused): everything tied to the old partner goes.
 * Meetings stay as history, flagged so no filter treats them as part of the active case.
 * Returns the number of meetings marked.
 */
 function detachCasePartner(c, meetings) {
 if (!c) return 0;
 c.selectedPartners = [];
 c.partnerReadiness = {};
 c.conversations = {};
 c.documentRequests = {};
 c.videoCalls = [];
 c.meetingPack = emptyMeetingPack();
 c.tripPlan = emptyTripPlan();
 c.factoryVisits = {};
 c.partnerFollowUp = {};
 let marked = 0;
 (meetings || []).forEach(m => {
 if (m && m.caseId === c.id && !m.supersededDirection) {
 m.supersededDirection = true;
 m.supersededAt = new Date().toISOString();
 marked++;
 }
 });
 return marked;
 }

 function previousDirectionMeetings(c, meetings) {
 if (!c) return [];
 return (meetings || []).filter(m => m && m.supersededDirection && m.caseId === c.id);
 }

 function createCase(seed = {}) {
 const role = seed.role || 'german';
 const isInvest = ['invest', 'joint_venture', 'attract_investment'].includes(seed.objective);
 const products = (seed.products || []).map(normalizeProductEntry).filter(Boolean);
 const caseProducts = (seed.caseProducts || products).map(normalizeProductEntry).filter(Boolean);
 const productDescription = seed.productDescription || productsToDescription(caseProducts) || productsToDescription(products) || '';
 const primaryFamily = (caseProducts[0] && caseProducts[0].family) || seed.componentType || detectProductFamily(productDescription);
 const businessTypes = Array.isArray(seed.businessTypes) && seed.businessTypes.length
 ? seed.businessTypes.slice()
 : (seed.companyRole === 'importer' || seed.objective === 'find_manufacturer' ? ['distributor']
 : seed.objective === 'find_supplier' ? ['wholesaler']
 : ['manufacturer']);
 const companyRole = seed.companyRole || (businessTypes.includes('distributor') ? 'importer'
 : businessTypes.includes('wholesaler') ? 'wholesaler' : 'exporter');
 return {
 id: seed.id || uid(),
 companyName: seed.companyName || '',
 companyRole,
 businessTypes,
 contactEmail: seed.contactEmail || '',
 contactName: seed.contactName || '',
 preferredLanguage: seed.preferredLanguage || 'en',
 objective: seed.objective || 'find_distributor',
 path: isInvest ? 'investment' : 'trade',
 sector: seed.sector || 'Automotive',
 industry: seed.industry || 'Automotive Replacement Parts',
 productCategory: seed.productCategory || (caseProducts[0] && (caseProducts[0].categoryId || '')) || '',
 componentType: primaryFamily,
 products,
 caseProducts,
 productDescription,
 marketExperience: seed.marketExperience || seed.stage || 'exploring',
 originCountry: seed.originCountry || (role === 'german' ? 'Germany' : 'Indonesia'),
 targetCountry: seed.targetCountry || (role === 'german' ? 'Indonesia' : 'Germany'),
 targetCity: seed.targetCity || 'all',
 stage: seed.stage || 'exploring',
 caseStatus: seed.caseStatus || 'market_research',
 entryStrategy: seed.entryStrategy || null,
 partnerCriteria: seed.partnerCriteria || [],
 marketResearch: {
 findings: [],
 sources: [],
 risks: [],
 opportunities: [],
 assumptions: [],
 questions: [],
 notes: '',
 productFocus: '',
 destinationCountry: '',
 reviewed: {},
 status: 'in_progress'
 },
 tradePreparation: {
 hsCode: null,
 classificationStatus: 'unverified',
 productUse: '',
 checklist: isInvest ? defaultInvestTasks() : defaultTradeTasks(),
 prepItems: {},
 unresolvedQuestions: [],
 shippingPlanned: false,
 status: 'not_started'
 },
 selectedPartners: [],
 shortlistedPartners: [],
 partnerReadiness: {},
 conversations: {},
 documentRequests: {},
 videoCalls: [],
 meetingPack: emptyMeetingPack(),
 meetings: [],
 tripPlan: emptyTripPlan(),
 factoryVisits: {},
 followUpTasks: [],
 followUpMilestone: '',
 partnerFollowUp: {},
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString()
 };
 }

 function ensureCaseShape(c) {
 if (!c) return c;
 if (!c.partnerReadiness) c.partnerReadiness = {};
 if (!c.conversations) c.conversations = {};
 if (!c.documentRequests) c.documentRequests = {};
 if (!c.videoCalls) c.videoCalls = [];
 if (!c.meetingPack) c.meetingPack = emptyMeetingPack();
 if (!c.tripPlan) c.tripPlan = emptyTripPlan();
 else c.tripPlan = normalizeTripPlan(c.tripPlan);
 if (!c.factoryVisits) c.factoryVisits = {};
 if (!c.followUpTasks) c.followUpTasks = [];
 if (!c.partnerRun || typeof c.partnerRun !== 'object') c.partnerRun = {};
 if (!c.partnerConnect || typeof c.partnerConnect !== 'object' || Array.isArray(c.partnerConnect)) c.partnerConnect = {};
 if (c.contactEmail == null) c.contactEmail = '';
 if (c.contactName == null) c.contactName = '';
 if (c.preferredLanguage == null) c.preferredLanguage = 'en';
 if (c.marketExperience == null) c.marketExperience = c.stage || 'exploring';
 if (!c.industry) c.industry = 'Automotive Replacement Parts';
 if (!Array.isArray(c.businessTypes) || !c.businessTypes.length) {
 c.businessTypes = c.companyRole === 'importer' || c.objective === 'find_manufacturer' ? ['distributor']
 : c.objective === 'find_supplier' ? ['wholesaler']
 : ['manufacturer'];
 }
 if (!Array.isArray(c.products)) c.products = [];
 if (!Array.isArray(c.caseProducts)) c.caseProducts = [];
 c.products = c.products.map(normalizeProductEntry).filter(Boolean);
 c.caseProducts = c.caseProducts.map(normalizeProductEntry).filter(Boolean);
 if (!c.products.length && c.productDescription) {
 c.products = [normalizeProductEntry(c.productDescription)];
 }
 if (!c.caseProducts.length && c.products.length) c.caseProducts = c.products.slice();
 if (!c.productDescription) c.productDescription = productsToDescription(c.caseProducts) || productsToDescription(c.products) || '';
 const primaryProd = c.caseProducts[0] || c.products[0];
 if (!c.componentType || c.componentType === 'general_auto') {
 c.componentType = (primaryProd && primaryProd.family) || detectProductFamily(c.productDescription) || c.componentType || '';
 }
 // Heal stale productCategory "other"/empty when catalog product is known
 if (primaryProd && primaryProd.categoryId && (!c.productCategory || c.productCategory === 'other')) {
 c.productCategory = primaryProd.categoryId;
 } else if (!c.productCategory && primaryProd) {
 c.productCategory = primaryProd.categoryId || '';
 }
 if (!c.targetCity) c.targetCity = 'all';
 if (!c.caseStatus) c.caseStatus = c.entryStrategy ? 'trade_prep' : 'market_research';
 if (!Array.isArray(c.selectedPartners)) c.selectedPartners = [];
 if (!Array.isArray(c.shortlistedPartners)) {
 c.shortlistedPartners = c.selectedPartners.length ? c.selectedPartners.slice() : [];
 } else {
 // Keep selected partner(s) visible in shortlist without inventing new ones
 c.selectedPartners.forEach(id => {
 if (!c.shortlistedPartners.includes(id)) c.shortlistedPartners.push(id);
 });
 }
 if (!c.marketResearch) {
 c.marketResearch = { findings: [], sources: [], risks: [], opportunities: [], assumptions: [], questions: [], notes: '', productFocus: '', destinationCountry: '', reviewed: {}, status: 'in_progress' };
 } else {
 if (!Array.isArray(c.marketResearch.findings)) c.marketResearch.findings = [];
 if (!Array.isArray(c.marketResearch.sources)) c.marketResearch.sources = [];
 if (!Array.isArray(c.marketResearch.risks)) c.marketResearch.risks = [];
 if (!Array.isArray(c.marketResearch.opportunities)) c.marketResearch.opportunities = [];
 if (!Array.isArray(c.marketResearch.questions)) c.marketResearch.questions = [];
 if (c.marketResearch.notes == null) c.marketResearch.notes = '';
 if (c.marketResearch.productFocus == null) c.marketResearch.productFocus = '';
 if (c.marketResearch.destinationCountry == null) c.marketResearch.destinationCountry = '';
 if (!c.marketResearch.reviewed) c.marketResearch.reviewed = {};
 if (!c.marketResearch.status) c.marketResearch.status = 'in_progress';
 }
 if (!c.tradePreparation) {
 c.tradePreparation = {
 hsCode: null,
 classificationStatus: 'unverified',
 productUse: '',
 checklist: isInvestmentPath(c) ? defaultInvestTasks() : defaultTradeTasks(),
 prepItems: {},
 unresolvedQuestions: [],
 shippingPlanned: false,
 status: 'not_started'
 };
 } else {
 if (c.tradePreparation.hsCode === undefined) c.tradePreparation.hsCode = null;
 if (!c.tradePreparation.classificationStatus) c.tradePreparation.classificationStatus = 'unresolved';
 else {
 const TDNorm = tradeDataApi();
 if (TDNorm && typeof TDNorm.normalizeClassificationStatus === 'function') {
 c.tradePreparation.classificationStatus = TDNorm.normalizeClassificationStatus(c.tradePreparation.classificationStatus);
 }
 }
 if (c.tradePreparation.productUse == null) c.tradePreparation.productUse = '';
 if (!Array.isArray(c.tradePreparation.checklist) || !c.tradePreparation.checklist.length) {
 c.tradePreparation.checklist = isInvestmentPath(c) ? defaultInvestTasks() : defaultTradeTasks();
 }
 if (!c.tradePreparation.prepItems || typeof c.tradePreparation.prepItems !== 'object') c.tradePreparation.prepItems = {};
 if (!Array.isArray(c.tradePreparation.unresolvedQuestions)) c.tradePreparation.unresolvedQuestions = [];
 if (c.tradePreparation.shippingPlanned == null) c.tradePreparation.shippingPlanned = false;
 if (!c.tradePreparation.status) c.tradePreparation.status = 'not_started';
 if (!c.tradePreparation.byProduct || typeof c.tradePreparation.byProduct !== 'object') {
 // ADR 0001: classification is per product. A saved case with one code keeps it on its first product.
 c.tradePreparation.byProduct = {};
 const source = (c.caseProducts && c.caseProducts.length) ? c.caseProducts : (c.products || []);
 const first = source.map(normalizeProductEntry).filter(Boolean)
 .find(p => !isGenericProductLabel(p.customLabel || p.label));
 if (first && first.id && c.tradePreparation.hsCode) {
 c.tradePreparation.byProduct[first.id] = {
 hsCode: c.tradePreparation.hsCode,
 status: c.tradePreparation.classificationStatus || 'user_proposed'
 };
 }
 }
 }
 c.followUpTasks = (c.followUpTasks || []).map(t => makeFollowUpTask(t));
 if (c.followUpMilestone == null) c.followUpMilestone = '';
 if (!c.partnerFollowUp || typeof c.partnerFollowUp !== 'object') c.partnerFollowUp = {};
 Object.keys(c.partnerFollowUp).forEach(pid => {
 const normalized = emptyPartnerFollowUp(c.partnerFollowUp[pid]);
 // Keep same object identity when possible
 const cur = c.partnerFollowUp[pid] || {};
 cur.outcomes = normalized.outcomes;
 cur.negotiation = normalized.negotiation;
 cur.partnershipStatus = normalized.partnershipStatus;
 cur.statusChangedAt = normalized.statusChangedAt;
 cur.statusNote = normalized.statusNote;
 cur.statusHistory = normalized.statusHistory;
 c.partnerFollowUp[pid] = cur;
 });
 if (!c.sector || /Packaging|Machinery|Food|Renewable/i.test(c.sector)) {
 if (!c.sector) c.sector = 'Automotive';
 }
 return c;
 }

 function L(key, fallback, vars) {
  if (typeof global.lt === 'function') return global.lt(key, fallback, vars);
  if (typeof global.t === 'function' && key) {
   const s = global.t(key, vars);
   return s === key ? (fallback || key) : s;
  }
  return fallback || key || '';
 }

 function localizePackItem(item) {
  if (!item || typeof item !== 'object') return item;
  const out = { ...item };
  if (item.textKey) out.text = L(item.textKey, item.text, item.textVars);
  if (item.titleKey) out.title = L(item.titleKey, item.title, item.titleVars);
  if (item.howKey) out.how = L(item.howKey, item.how, item.howVars);
  if (item.prosKey) out.pros = L(item.prosKey, item.pros, item.prosVars);
  if (item.risksKey) out.risks = L(item.risksKey, item.risks, item.risksVars);
  if (item.dimKey) out.dim = L(item.dimKey, item.dim, item.dimVars);
  if (item.whyKey) out.why = L(item.whyKey, item.why, item.whyVars);
  if (Array.isArray(item.investigateKeys)) {
   out.investigate = item.investigateKeys.map((k, i) => L(k, (item.investigate || [])[i] || k));
  }
  return out;
 }

 function localizeMarketPack(pack, vars) {
  if (!pack) return pack;
  return {
   ...pack,
   overview: pack.overviewKey ? L(pack.overviewKey, pack.overview, vars) : pack.overview,
   demandBullets: (pack.demandBullets || []).map(localizePackItem),
   competition: (pack.competition || []).map(localizePackItem),
   barriers: (pack.barriers || []).map(localizePackItem),
   strategies: (pack.strategies || []).map(localizePackItem),
   assessment: (pack.assessment || []).map(localizePackItem),
   questions: (pack.questions || []).map(q => {
    if (typeof q === 'string') return q;
    if (q && q.key) return L(q.key, q.text || '', Object.assign({}, vars, q.vars || {}));
    return q;
   })
  };
 }

 const marketPacks = {
 'Automotive|Germany|Indonesia': {
 overviewKey: 'mpack_de_id_overview',
 overview: 'Indonesia’s automotive industry continues to expand vehicle and component production for domestic and ASEAN markets. For a German automotive parts manufacturer seeking a qualified distributor, research should focus on OEM/Tier-1 supplier networks, aftermarket channels, importer and logistics capability, and partners who can support technical service — not only sales.',
 overviewSource: { name: 'GTAI — Indonesia automotive / industrial overview (research baseline)', url: 'https://www.gtai.de/', date: 'Sector research baseline', status: 'sourced' },
 demandBullets: [
 { textKey: 'mpack_de_id_demand_1', text: 'Sector signal: Indonesia remains a major ASEAN vehicle production and aftermarket hub — validate component demand by product family (braking, sealing, electronics, powertrain).', source: 'GTAI / industry research', status: 'sourced' },
 { textKey: 'mpack_de_id_demand_2', text: 'Buyer segments to validate: OEM Tier-1/2 plants, authorised aftermarket distributors, fleet/maintenance networks in Greater Jakarta and West Java.', source: 'Research task', status: 'hypothesis' },
 { textKey: 'mpack_de_id_demand_3', text: 'Import values by HS for specific parts: Data not available in current sources — verify via Access2Markets / ITC / BPS for the exact product HS.', source: 'Access2Markets / ITC', status: 'unavailable' }
 ],
 competition: [
 { titleKey: 'mpack_de_id_comp_1_title', textKey: 'mpack_de_id_comp_1_text', title: 'International brands already present', text: 'Expect competition from Japanese, Korean, Chinese and European suppliers. Validate installed base with distributors and trade fairs (e.g. GIIAS-related networks).', status: 'hypothesis', source: 'To validate' },
 { titleKey: 'mpack_de_id_comp_2_title', textKey: 'mpack_de_id_comp_2_text', title: 'Technical service is a buying factor', text: 'Distributors that can train workshops, stock critical spares and handle warranty claims are stronger partners than sales-only traders.', status: 'hypothesis', source: 'Common automotive channel practice — validate in meetings' },
 { titleKey: 'mpack_de_id_comp_3_title', textKey: 'mpack_de_id_comp_3_text', title: 'Distribution models', text: 'Typical paths: exclusive/non-exclusive distributor, importer + regional dealers, or direct key-account with local logistics partner.', status: 'hypothesis', source: 'AHK market-entry patterns' }
 ],
 barriers: [
 { titleKey: 'mpack_de_id_bar_1_title', textKey: 'mpack_de_id_bar_1_text', title: 'Import compliance & standards', text: 'Confirm Indonesian import procedures, possible licences and product standards via INSW/INTR before quoting. Do not assume automotive parts are licence-free.', source: 'INSW / DJBC', status: 'sourced-task' },
 { titleKey: 'mpack_de_id_bar_2_title', textKey: 'mpack_de_id_bar_2_text', title: 'Partner licensing & logistics', text: 'Evaluate NIB/KBLI activities, API-U (if importing), warehouse capacity and after-sales coverage before travel.', source: 'Diligence checklist', status: 'hypothesis' },
 { titleKey: 'mpack_de_id_bar_3_title', textKey: 'mpack_de_id_bar_3_text', title: 'CEPA preferences not yet operational', text: 'As of 2026, do not assume IEU–CEPA preferential tariffs are claimable. Track signature/ratification/EIF separately.', source: 'European Commission trade pages', status: 'sourced' }
 ],
 strategies: [
 { id: 'distributor', titleKey: 'mpack_de_id_strat_dist_title', howKey: 'mpack_de_id_strat_dist_how', prosKey: 'mpack_de_id_strat_dist_pros', risksKey: 'mpack_de_id_strat_dist_risks', title: 'Local distributor', how: 'Appoint a Jakarta/West Java partner to import, sell and support parts.', pros: 'Faster market access; local relationships.', risks: 'Margin share; brand/service control.', investigate: ['API-U / import capability', 'Warehouse & logistics', 'After-sales technicians', 'OEM/aftermarket coverage'], investigateKeys: ['mpack_de_id_inv_apiu', 'mpack_de_id_inv_wh', 'mpack_de_id_inv_as', 'mpack_de_id_inv_oem'] },
 { id: 'agent', titleKey: 'mpack_de_id_strat_agent_title', howKey: 'mpack_de_id_strat_agent_how', prosKey: 'mpack_de_id_strat_agent_pros', risksKey: 'mpack_de_id_strat_agent_risks', title: 'Commercial agent', how: 'Commission-based representation without stock/import obligation.', pros: 'Lower commitment.', risks: 'Weaker after-sales; less exclusivity leverage.', investigate: ['Agent network', 'Who acts as importer of record'], investigateKeys: ['mpack_de_id_inv_agent', 'mpack_de_id_inv_ior'] },
 { id: 'direct', titleKey: 'mpack_de_id_strat_direct_title', howKey: 'mpack_de_id_strat_direct_how', prosKey: 'mpack_de_id_strat_direct_pros', risksKey: 'mpack_de_id_strat_direct_risks', title: 'Direct B2B / key accounts', how: 'Sell to plants with a contracted local logistics/service partner.', pros: 'Closer customer control.', risks: 'Higher sales cost; compliance still needed.', investigate: ['Key OEM accounts', 'Service SLA partner'], investigateKeys: ['mpack_de_id_inv_oem_acc', 'mpack_de_id_inv_sla'] },
 { id: 'presence', titleKey: 'mpack_de_id_strat_presence_title', howKey: 'mpack_de_id_strat_presence_how', prosKey: 'mpack_de_id_strat_presence_pros', risksKey: 'mpack_de_id_strat_presence_risks', title: 'Local presence / JV', how: 'Later-stage option once volume justifies.', pros: 'Depth in market.', risks: 'Investment, licensing, governance.', investigate: ['BKPM / foreign investment rules'], investigateKeys: ['mpack_de_id_inv_bkpm'] }
 ],
 assessment: [
 { dimKey: 'mpack_assess_demand', whyKey: 'mpack_de_id_assess_demand_why', dim: 'Evidence of demand', score: 'mixed', why: 'Sector momentum is documented at industry level; product-family demand must still be validated.' },
 { dimKey: 'mpack_assess_competition', whyKey: 'mpack_de_id_assess_comp_why', dim: 'Competitive intensity', score: 'challenging', why: 'Multiple international suppliers likely present — validate before pricing and exclusivity talks.' },
 { dimKey: 'mpack_assess_regulatory', whyKey: 'mpack_de_id_assess_reg_why', dim: 'Regulatory complexity', score: 'challenging', why: 'Import licences, standards and (future) CEPA rules require expert verification.' },
 { dimKey: 'mpack_assess_partners', whyKey: 'mpack_de_id_assess_partners_why', dim: 'Partner availability', score: 'mixed', why: 'Distributor profiles exist; real capability must be diligence-checked (NIB, API-U, warehouse, after-sales).' },
 { dimKey: 'mpack_assess_entry', whyKey: 'mpack_de_id_assess_entry_why', dim: 'Market-entry feasibility', score: 'favorable', why: 'Distributor-led entry is a common first step for automotive component SMEs.' },
 { dimKey: 'mpack_assess_data', whyKey: 'mpack_de_id_assess_data_why', dim: 'Data confidence', score: 'insufficient', why: 'No live HS time-series available — treat charts as indicative unless sourced.' }
 ],
 questions: [
 { key: 'mpack_de_id_q1', text: 'Which HS / BTKI codes apply to our automotive components?' },
 { key: 'mpack_de_id_q2', text: 'Can the distributor act as importer of record (API-U) and clear our parts?' },
 { key: 'mpack_de_id_q3', text: 'What warehouse, logistics and after-sales coverage exists in Greater Jakarta / West Java?' },
 { key: 'mpack_de_id_q4', text: 'What is the current (non-preferential) duty treatment for our HS code?' },
 { key: 'mpack_de_id_q5', text: 'Which OEM or aftermarket accounts would be first targets in the first 12 months?' }
 ]
 },
 'Automotive|Indonesia|Germany': {
 overviewKey: 'mpack_id_de_overview',
 overview: 'German and wider EU aftermarket / OEM purchasing channels remain demanding on documentation quality, delivery reliability and supplier qualification. For an Indonesian replacement-parts company seeking German distributors or buyers, research should focus on buyer qualification gates, EORI/importer roles, and product-family compliance — not generic ASEAN production statistics.',
 overviewSource: { name: 'GTAI / AHK Germany–Indonesia trade context (research baseline)', url: 'https://www.gtai.de/', date: 'Sector research baseline', status: 'sourced' },
 demandBullets: [
 { textKey: 'mpack_id_de_demand_1', text: 'Sector signal: Germany remains a major EU automotive production and aftermarket hub — validate demand by product family (filters, braking, metal parts, electrics).', source: 'GTAI / industry research', status: 'sourced' },
 { textKey: 'mpack_id_de_demand_2', text: 'Buyer segments to validate: Tier-1 purchasing, authorised aftermarket distributors, and specialist importers in Baden-Württemberg / Bavaria / North Rhine-Westphalia.', source: 'Research task', status: 'hypothesis' },
 { textKey: 'mpack_id_de_demand_3', text: 'Import values by HS for specific parts: Data not available in current sources — verify via Access2Markets / Destatis for the exact product HS.', source: 'Access2Markets', status: 'unavailable' }
 ],
 competition: [
 { titleKey: 'mpack_id_de_comp_1_title', textKey: 'mpack_id_de_comp_1_text', title: 'EU and global suppliers already qualified', text: 'Expect competition from established EU, Turkish and Asian suppliers on approved-vendor lists.', status: 'hypothesis', source: 'To validate' },
 { titleKey: 'mpack_id_de_comp_2_title', textKey: 'mpack_id_de_comp_2_text', title: 'Documentation is a buying factor', text: 'Drawings, material certificates, capacity evidence and quality-system claims matter as much as unit price.', status: 'hypothesis', source: 'Common buyer practice — validate in meetings' }
 ],
 barriers: [
 { titleKey: 'mpack_id_de_bar_1_title', textKey: 'mpack_id_de_bar_1_text', title: 'Supplier qualification', text: 'German buyers often require sample / PPAP-style gates before serial orders.', source: 'Buyer diligence', status: 'sourced-task' },
 { titleKey: 'mpack_id_de_bar_2_title', textKey: 'mpack_id_de_bar_2_text', title: 'Importer of record & EORI', text: 'Clarify who clears EU customs and holds EORI before quoting landed cost.', source: 'EU customs practice', status: 'hypothesis' },
 { titleKey: 'mpack_id_de_bar_3_title', textKey: 'mpack_id_de_bar_3_text', title: 'CEPA preferences not yet operational', text: 'As of 2026, do not assume IEU–CEPA preferential tariffs are claimable.', source: 'European Commission trade pages', status: 'sourced' }
 ],
 strategies: [
 { id: 'distributor', titleKey: 'mpack_id_de_strat_dist_title', howKey: 'mpack_id_de_strat_dist_how', prosKey: 'mpack_id_de_strat_dist_pros', risksKey: 'mpack_id_de_strat_dist_risks', title: 'German / EU distributor', how: 'Appoint a distributor or importer covering aftermarket or OEM channels.', pros: 'Faster reach; local relationships.', risks: 'Margin share; brand control.', investigate: ['Warehouse', 'Channel coverage', 'Importer role'], investigateKeys: ['mpack_id_de_inv_wh', 'mpack_id_de_inv_channel', 'mpack_id_de_inv_ior'] },
 { id: 'direct', titleKey: 'mpack_id_de_strat_direct_title', howKey: 'mpack_id_de_strat_direct_how', prosKey: 'mpack_id_de_strat_direct_pros', risksKey: 'mpack_id_de_strat_direct_risks', title: 'Direct buyer / Tier-1 supply', how: 'Qualify as a supplier to a German purchasing office.', pros: 'Closer customer control.', risks: 'Long qualification; higher documentation load.', investigate: ['Sample gate', 'Quality expectations', 'EORI'], investigateKeys: ['mpack_id_de_inv_sample', 'mpack_id_de_inv_quality', 'mpack_id_de_inv_eori'] },
 { id: 'agent', titleKey: 'mpack_id_de_strat_agent_title', howKey: 'mpack_id_de_strat_agent_how', prosKey: 'mpack_id_de_strat_agent_pros', risksKey: 'mpack_id_de_strat_agent_risks', title: 'Commercial agent', how: 'Commission-based introductions without stock obligation.', pros: 'Lower commitment.', risks: 'Weaker after-sales leverage.', investigate: ['Network', 'Who imports'], investigateKeys: ['mpack_id_de_inv_network', 'mpack_id_de_inv_who_imports'] },
 { id: 'presence', titleKey: 'mpack_id_de_strat_presence_title', howKey: 'mpack_id_de_strat_presence_how', prosKey: 'mpack_id_de_strat_presence_pros', risksKey: 'mpack_id_de_strat_presence_risks', title: 'EU logistics partner', how: 'Pair export with a contracted EU logistics/service partner.', pros: 'Service coverage.', risks: 'Coordination cost.', investigate: ['SLA', 'Spare-parts stock'], investigateKeys: ['mpack_id_de_inv_sla', 'mpack_id_de_inv_spares'] }
 ],
 assessment: [
 { dimKey: 'mpack_assess_demand', whyKey: 'mpack_id_de_assess_demand_why', dim: 'Evidence of demand', score: 'mixed', why: 'EU automotive demand is well documented at industry level; product-family demand still needs validation.' },
 { dimKey: 'mpack_assess_competition', whyKey: 'mpack_id_de_assess_comp_why', dim: 'Competitive intensity', score: 'challenging', why: 'Approved-supplier lists are contested.' },
 { dimKey: 'mpack_assess_regulatory', whyKey: 'mpack_id_de_assess_reg_why', dim: 'Regulatory complexity', score: 'challenging', why: 'Product rules and importer responsibilities must be verified per HS code.' },
 { dimKey: 'mpack_assess_partners', whyKey: 'mpack_id_de_assess_partners_why', dim: 'Partner availability', score: 'mixed', why: 'Buyer/distributor profiles exist; real capability needs diligence.' },
 { dimKey: 'mpack_assess_entry', whyKey: 'mpack_id_de_assess_entry_why', dim: 'Market-entry feasibility', score: 'favorable', why: 'Distributor or direct buyer qualification are common first steps for Indonesian exporters.' },
 { dimKey: 'mpack_assess_data', whyKey: 'mpack_id_de_assess_data_why', dim: 'Data confidence', score: 'insufficient', why: 'No live HS time-series available.' }
 ],
 questions: [
 { key: 'mpack_id_de_q1', text: 'Which HS / CN codes apply to our replacement parts for EU import?' },
 { key: 'mpack_id_de_q2', text: 'Who is the EU importer of record and do they hold an EORI?' },
 { key: 'mpack_id_de_q3', text: 'What sample / quality documentation is required before a first order?' },
 { key: 'mpack_id_de_q4', text: 'What is the current (non-preferential) duty treatment for our HS code?' },
 { key: 'mpack_id_de_q5', text: 'Which German regions or channels should we prioritise in the first 12 months?' }
 ]
 }
 };

 function packKey(c) {
 const sector = (c.sector === 'Automotive' || /auto/i.test(c.sector || '')) ? 'Automotive' : (c.sector || 'Automotive');
 return [sector, c.originCountry || 'Germany', c.targetCountry || 'Indonesia'].join('|');
 }

 function unavailableMarketPack(c) {
 const product = (c.caseProducts && c.caseProducts[0]?.label) || c.productDescription || L('mpack_selected_parts', 'selected replacement parts');
 const city = c.targetCity && c.targetCity !== 'all' ? c.targetCity : c.targetCountry;
 const vars = { product, city, origin: c.originCountry || '', dest: c.targetCountry || '' };
 return localizeMarketPack({
 unavailable: true,
 overviewKey: 'mpack_unavail_overview',
 overview: `Research data unavailable for ${product} in ${c.originCountry} → ${city}. PartPakt does not invent market statistics. Use Access2Markets, GTAI and national trade portals to validate demand before travel.`,
 overviewSource: { name: 'No curated pack for this corridor/product yet', url: 'https://trade.ec.europa.eu/access-to-markets/en/home', date: 'Reviewed', status: 'unavailable' },
 demandBullets: [
 { textKey: 'mpack_unavail_demand_1', text: `Product-specific demand evidence for “${product}” is not available in this workspace.`, textVars: vars, source: 'PartPakt research library', status: 'unavailable' },
 { textKey: 'mpack_integrity_rule', text: 'Do not reuse Indonesia findings for Germany (or the reverse). Validate the destination market separately.', source: 'Research integrity rule', status: 'sourced' }
 ],
 competition: [],
 barriers: [
 { titleKey: 'mpack_unavail_bar_title', textKey: 'mpack_unavail_bar_text', title: 'Research data unavailable', text: 'Complete official source checks before quoting or travelling.', source: 'PartPakt', status: 'unavailable' }
 ],
 strategies: marketPacks['Automotive|Germany|Indonesia'].strategies,
 assessment: [
 { dimKey: 'mpack_assess_data', whyKey: 'mpack_unavail_assess_data_why', dim: 'Data confidence', score: 'insufficient', why: 'no curated product×corridor research pack is available yet.' }
 ],
 questions: [
 { key: 'mpack_unavail_q1', text: `Where can we verify aftermarket demand for ${product} in ${c.targetCountry}?`, vars },
 { key: 'mpack_unavail_q2', text: 'Which HS / BTKI or CN code applies to this exact part?' },
 { key: 'mpack_unavail_q3', text: 'Who can act as importer of record / distribution partner?' }
 ]
 }, vars);
 }

 function isGenericProductLabel(s) {
 return !s || /^(automotive(\s+replacement)?\s+parts|automotive components|selected (replacement )?parts|product tbd|—|-)$/i.test(String(s).trim());
 }

 function categoryLabelForProduct(product) {
 if (!product) return '';
 const fam = product.family || detectProductFamily(product.customLabel || product.label || '');
 // Prefer family / catalog over a stale "other" categoryId on healed legacy products
 if (product.categoryId && product.categoryId !== 'other') {
 const cat = PRODUCT_CATEGORIES.find(x => x.id === product.categoryId);
 if (cat) return cat.label;
 }
 const meta = findProductMeta(product.id) || findProductMetaByLabel(product.customLabel || product.label || '');
 if (meta && meta.categoryLabel) return meta.categoryLabel;
 if (fam && fam !== 'general_auto') {
 const byFam = PRODUCT_CATEGORIES.find(cat => cat.id === fam || cat.products.some(p => p.family === fam));
 if (byFam) return byFam.label;
 }
 if (product.categoryId === 'other') {
 const other = PRODUCT_CATEGORIES.find(x => x.id === 'other');
 return other ? other.label : '';
 }
 return '';
 }

 function primaryCaseProduct(c) {
 ensureCaseShape(c);
 const fromCase = (c.caseProducts && c.caseProducts[0]) || (c.products && c.products[0]) || null;
 if (fromCase && !isGenericProductLabel(fromCase.customLabel || fromCase.label)) {
 const normalized = normalizeProductEntry(fromCase);
 if (normalized && (!normalized.categoryId || !normalized.family)) {
 const meta = findProductMeta(normalized.id);
 if (meta) {
 normalized.categoryId = normalized.categoryId || meta.categoryId;
 normalized.family = normalized.family || meta.family;
 } else if (!normalized.family) {
 normalized.family = detectProductFamily(normalized.label || '');
 }
 }
 return normalized;
 }
 if (c.productDescription && !isGenericProductLabel(c.productDescription)) {
 const detectedFam = detectProductFamily(c.productDescription);
 const meta = PRODUCT_CATEGORIES
 .flatMap(cat => cat.products.map(p => ({ ...p, categoryId: cat.id, categoryLabel: cat.label })))
 .find(p => String(c.productDescription).toLowerCase().includes(String(p.label).toLowerCase()));
 if (meta) {
 return normalizeProductEntry({
 id: meta.id,
 label: meta.label,
 categoryId: meta.categoryId,
 family: meta.family
 });
 }
 return normalizeProductEntry({
 id: 'legacy',
 label: c.productDescription,
 custom: true,
 customLabel: c.productDescription,
 family: detectedFam
 });
 }
 return null;
 }

 function marketDataApi() {
 return (typeof global !== 'undefined' && global.TBMarketData)
 ? global.TBMarketData
 : (typeof window !== 'undefined' ? window.TBMarketData : null);
 }

 /** Every specific product of the case, normalised, primary first. Falls back to the primary product. */
 function caseProductEntries(c) {
 if (!c) return [];
 const source = (c.caseProducts && c.caseProducts.length) ? c.caseProducts : (c.products || []);
 const list = source.map(normalizeProductEntry).filter(Boolean)
 .filter(p => !isGenericProductLabel(p.customLabel || p.label))
 .map(p => {
 if (p.family && p.categoryId) return p;
 const meta = findProductMeta(p.id);
 return meta ? { ...p, family: p.family || meta.family, categoryId: p.categoryId || meta.categoryId } : p;
 });
 if (list.length) return list;
 const primary = primaryCaseProduct(c);
 return primary ? [primary] : [];
 }

 /**
 * Case products grouped by research group (ADR 0001): pads and discs share the brake-friction
 * series, so they are one group. Products without research data form a group of their own.
 */
 function caseProductGroups(c) {
 const MD = marketDataApi();
 const groups = [];
 caseProductEntries(c).forEach(p => {
 const g = MD && (MD.PRODUCT_GROUPS || []).find(x => (x.productIds || []).includes(p.id));
 const key = g ? g.productGroup : 'product:' + p.id;
 let entry = groups.find(x => x.key === key);
 if (!entry) {
 entry = { key, family: g ? g.family : (p.family || ''), researched: !!g, products: [] };
 groups.push(entry);
 }
 entry.products.push(p);
 });
 return groups;
 }

 /** How many case products have a proposed or verified HS code (first product: legacy fields). */
 function classificationProgress(c) {
 const entries = caseProductEntries(c);
 const tp = (c && c.tradePreparation) || {};
 const by = tp.byProduct || {};
 const open = ['unverified', 'unresolved', 'research_candidate'];
 const done = entries.filter((p, i) => {
 const code = i === 0 ? tp.hsCode : (by[p.id] || {}).hsCode;
 const status = i === 0 ? tp.classificationStatus : (by[p.id] || {}).status;
 return !!(code && String(code).trim()) && !open.includes(status || 'unresolved');
 }).length;
 return { done, total: entries.length };
 }

 function hasClassificationEvidence(saved) {
 if (!saved || typeof saved !== 'object') return false;
 return !!(String(saved.evidenceNote || '').trim() || String(saved.evidenceFileName || '').trim());
 }

 /** Store a proposed HS code / status for one product; the first product also keeps the legacy single fields in step. */
 function setProductClassification(c, productId, patch = {}) {
 ensureCaseShape(c);
 const tp = c.tradePreparation;
 const cur = tp.byProduct[productId] || {};
 const next = {
 hsCode: patch.hsCode !== undefined ? (patch.hsCode || null) : (cur.hsCode || null),
 status: patch.status || cur.status || 'unresolved',
 productUse: patch.productUse !== undefined ? String(patch.productUse || '').slice(0, 200) : (cur.productUse || ''),
 hsReason: patch.hsReason !== undefined ? String(patch.hsReason || '').slice(0, 500) : (cur.hsReason || ''),
 evidenceNote: patch.evidenceNote !== undefined ? String(patch.evidenceNote || '').slice(0, 400) : (cur.evidenceNote || ''),
 evidenceFileName: patch.evidenceFileName !== undefined ? String(patch.evidenceFileName || '').slice(0, 200) : (cur.evidenceFileName || '')
 };
 if (next.status === 'verified_with_evidence' && !hasClassificationEvidence(next)) {
 next.status = cur.status === 'verified_with_evidence' ? 'user_proposed' : (cur.status || 'user_proposed');
 }
 tp.byProduct[productId] = next;
 const first = caseProductEntries(c)[0];
 if (first && first.id === productId) {
 tp.hsCode = next.hsCode;
 tp.classificationStatus = next.status;
 if (next.productUse) tp.productUse = next.productUse;
 }
 return next;
 }

 function getMarketIntelligence(c, opts = {}) {
 ensureCaseShape(c);
 const ctx = resolveCaseTradeContext(c);
 const chosen = opts.productId ? caseProductEntries(c).find(p => p.id === opts.productId) : null;
 const product = chosen || ctx.product || primaryCaseProduct(c);
 const hasProduct = !!(product && !isGenericProductLabel(product.customLabel || product.label));
 const family = (product && product.family) || (!isGenericProductLabel(c.componentType) ? c.componentType : '') || '';
 const productLabel = hasProduct
 ? (product.customLabel || product.label)
 : '';
 const productCategory = hasProduct
 ? (categoryLabelForProduct(product) || c.productCategory || '')
 : '';
 if (hasProduct && !chosen) {
 c.productCategory = product.categoryId || c.productCategory || '';
 if (!c.componentType) c.componentType = family;
 if (isGenericProductLabel(c.productDescription)) {
 c.productDescription = productLabel;
 }
 }
 // Persist healed corridor onto the case without wiping unrelated fields
 if (ctx.homeCountry && !normalizeCorridorCountry(c.originCountry)) c.originCountry = ctx.homeCountry;
 if (ctx.targetPartnerCountry && !normalizeCorridorCountry(c.targetCountry)) c.targetCountry = ctx.targetPartnerCountry;

 const viewMode = ctx.viewMode
 || (typeof global !== 'undefined' && global.TBMarketData
 ? global.TBMarketData
 : (typeof window !== 'undefined' ? window.TBMarketData : null))?.viewModeForObjective?.(c.objective)
 || (isSourcingObjective(c.objective) ? 'supplier_landscape' : 'destination_market');
 const researchCountry = ctx.marketResearchCountry || null;
 const MD = typeof global !== 'undefined' && global.TBMarketData
 ? global.TBMarketData
 : (typeof window !== 'undefined' ? window.TBMarketData : null);

 if (!hasProduct || !researchCountry || !ctx.homeCountry || !ctx.objective) {
 return {
 unavailable: true,
 matched: false,
 needsProductSelection: !hasProduct,
 needsCorridor: !researchCountry || !ctx.homeCountry || !ctx.objective,
 corridorMessage: ctx.message,
 dataStatus: 'unavailable',
 overview: !hasProduct
 ? 'Select a specific product for this Partnership Case to load product-specific market research.'
 : (ctx.message || 'Complete home country, target country and objective to load market research.'),
 productFocus: productLabel,
 productCategory,
 productFamily: family,
 country: researchCountry || '',
 originCountry: ctx.homeCountry || '',
 homeMarket: ctx.homeCountry || '',
 exportOrigin: ctx.exportOrigin,
 importDestination: ctx.importDestination,
 tradeContext: ctx,
 viewMode,
 caseObjective: c.objective,
 companyName: c.companyName || '',
 targetCity: c.targetCity || 'all',
 sources: [],
 competitors: [],
 distributionChannels: [],
 opportunities: [],
 risks: [],
 marketSize: { value: null, status: 'unavailable' },
 growthRate: { value: null, status: 'unavailable' },
 marketDemand: { text: '', status: 'unavailable' }
 };
 }

 if (!MD || typeof MD.resolve !== 'function') {
 return {
 unavailable: true,
 needsProductSelection: false,
 needsCorridor: false,
 dataStatus: 'unavailable',
 overview: 'Market data library not loaded.',
 productFocus: productLabel,
 productCategory,
 productFamily: family,
 country: researchCountry,
 tradeContext: ctx,
 viewMode
 };
 }

 const research = MD.resolve({
 destinationCountry: researchCountry,
 originCountry: ctx.homeCountry,
 productId: product.id,
 family,
 productLabel,
 product: productLabel,
 objective: c.objective
 });
 // Keep the case's specific product label (e.g. Brake pads), not only the group primary label
 research.productFocus = productLabel;
 research.productCategory = productCategory || research.productCategory || '';
 research.productFamily = family;
 research.productId = product.id;
 research.needsProductSelection = false;
 research.needsCorridor = false;
 research.caseObjective = c.objective;
 research.companyName = c.companyName || '';
 research.targetCity = c.targetCity || 'all';
 research.homeMarket = ctx.homeCountry;
 research.viewMode = viewMode;
 research.originCountry = ctx.homeCountry;
 research.exportOrigin = ctx.exportOrigin;
 research.importDestination = ctx.importDestination;
 research.tradeContext = ctx;
 return research;
 }

 function tradeDataApi() {
 return (typeof global !== 'undefined' && global.TBTradeData)
 ? global.TBTradeData
 : (typeof window !== 'undefined' ? window.TBTradeData : null);
 }

 function roleContextForCase(c) {
 const roles = [];
 if ((c.businessTypes || []).includes('manufacturer') || c.companyRole === 'exporter') roles.push('exporter', 'manufacturer');
 if ((c.businessTypes || []).includes('distributor') || c.companyRole === 'importer') roles.push('importer', 'distributor');
 if ((c.businessTypes || []).includes('wholesaler') || c.companyRole === 'wholesaler') roles.push('wholesaler', 'importer');
 if (!roles.length) roles.push('exporter');
 return roles;
 }

 /**
 * Import destination for goods movement (delegates to resolveCaseTradeContext).
 * Returns null when the case cannot determine direction — callers must not invent Indonesia/Germany.
 */
 function importDestinationForCase(c) {
 return resolveCaseTradeContext(c).importDestination;
 }

 function exportOriginForCase(c) {
 return resolveCaseTradeContext(c).exportOrigin;
 }

 function getTradePreparation(c) {
 ensureCaseShape(c);
 const ctx = resolveCaseTradeContext(c);
 const product = ctx.product || primaryCaseProduct(c);
 const hasProduct = !!product && !isGenericProductLabel(product.customLabel || product.label);
 const productLabel = hasProduct ? (product.customLabel || product.label) : (c.productDescription || '');
 const productCategory = hasProduct
 ? (categoryLabelForProduct(product) || '')
 : (isGenericProductLabel(c.productDescription) ? '' : '');
 const family = (product && product.family) || (!isGenericProductLabel(c.componentType) ? c.componentType : '') || detectProductFamily(productLabel);
 const productId = (product && product.id) || '';
 const importDestination = ctx.importDestination;
 const exportOrigin = ctx.exportOrigin;
 const sourcing = !!ctx.sourcing;
 const corridorReady = !!(exportOrigin && importDestination);
 const hasPartner = Array.isArray(c.selectedPartners) && c.selectedPartners.length > 0;
 const shippingPlanned = !!c.tradePreparation.shippingPlanned;
 const TD = tradeDataApi();
 const prepItems = c.tradePreparation.prepItems || {};
 const hints = corridorReady
 ? productTradeHints(family || 'general_auto', exportOrigin, importDestination)
 : [];

 const mergeStatus = (item) => {
 const saved = prepItems[item.id] || {};
 return {
 ...item,
 prepStatus: saved.status || (item.applicability === 'not_applicable' ? 'not_applicable' : 'not_started'),
 notes: saved.notes || '',
 savedAt: saved.savedAt || null
 };
 };

 const caseProds = hasProduct ? caseProductEntries(c) : [];
 const prodsForRules = caseProds.length ? caseProds : [{ id: productId, family }];
 // One row per requirement, tagged with every case product it applies to (never duplicated per product).
 const unionAcross = (resolveFor) => {
 const byId = new Map();
 prodsForRules.forEach(p => {
 resolveFor(p).forEach(item => {
 const existing = byId.get(item.id);
 if (existing) {
 if (p.id && !existing.appliesTo.includes(p.id)) existing.appliesTo.push(p.id);
 } else {
 byId.set(item.id, { ...item, appliesTo: p.id ? [p.id] : [] });
 }
 });
 });
 return [...byId.values()];
 };

 const requirements = (corridorReady && TD && typeof TD.resolveRequirements === 'function')
 ? unionAcross(p => TD.resolveRequirements({
 importDestination,
 productId: p.id,
 family: p.family || family,
 roleContext: roleContextForCase(c),
 objective: c.objective
 })).map(mergeStatus)
 : [];

 const documents = (corridorReady && TD && typeof TD.resolveDocuments === 'function')
 ? unionAcross(p => TD.resolveDocuments({
 importDestination,
 originCountry: exportOrigin,
 productId: p.id,
 family: p.family || family,
 roleContext: roleContextForCase(c),
 hasPartner,
 shippingPlanned
 })).map(mergeStatus)
 : [];

 const documentsByStage = {
 A: documents.filter(d => d.stage === 'A'),
 B: documents.filter(d => d.stage === 'B'),
 C: documents.filter(d => d.stage === 'C')
 };

 const cepa = TD && typeof TD.resolveCepa === 'function'
 ? TD.resolveCepa()
 : {
 status: 'pending_entry_into_force',
 statusLabel: 'Entry into force not assumed',
 lastVerified: null,
 currentImportTariff: { value: null, status: 'pending_research' },
 potentialCepaTariff: { value: null, status: 'unavailable' },
 rulesOfOrigin: { status: 'needs_verification', text: '' },
 businessBenefit: { status: 'research_reported', text: '' },
 sources: []
 };

 const clsLinks = (corridorReady && TD && typeof TD.classificationLinks === 'function')
 ? TD.classificationLinks(importDestination)
 : [];

 const hsCode = c.tradePreparation.hsCode || null;
 const rawClsStatus = c.tradePreparation.classificationStatus || 'unresolved';
 const classificationStatus = TD && typeof TD.normalizeClassificationStatus === 'function'
 ? TD.normalizeClassificationStatus(rawClsStatus)
 : rawClsStatus;
 const hsCandidates = TD && typeof TD.resolveHsCandidates === 'function' && productId
 ? TD.resolveHsCandidates(productId)
 : [];
 const normalizeCls = s => (TD && typeof TD.normalizeClassificationStatus === 'function' ? TD.normalizeClassificationStatus(s) : s);
 const byProduct = c.tradePreparation.byProduct || {};
 // Migrate legacy global productUse onto the first product once.
 if (caseProds[0] && caseProds[0].id && c.tradePreparation.productUse && !(byProduct[caseProds[0].id] || {}).productUse) {
 if (!c.tradePreparation.byProduct[caseProds[0].id]) c.tradePreparation.byProduct[caseProds[0].id] = {};
 c.tradePreparation.byProduct[caseProds[0].id].productUse = c.tradePreparation.productUse;
 }
 const products = caseProds.map((p, i) => {
 const saved = byProduct[p.id] || (c.tradePreparation.byProduct || {})[p.id] || {};
 let status = normalizeCls(i === 0 ? rawClsStatus : (saved.status || 'unresolved'));
 if (status === 'verified_with_evidence' && !hasClassificationEvidence(saved)) status = 'user_proposed';
 return {
 id: p.id,
 label: p.customLabel || p.label,
 custom: !!p.custom,
 categoryId: p.categoryId || '',
 family: p.family || '',
 categoryLabel: categoryLabelForProduct(p) || '',
 hsCandidates: TD && typeof TD.resolveHsCandidates === 'function' && p.id ? TD.resolveHsCandidates(p.id) : [],
 hsCode: (i === 0 ? hsCode : saved.hsCode) || null,
 status,
 productUse: saved.productUse || '',
 hsReason: saved.hsReason || '',
 evidenceNote: saved.evidenceNote || '',
 evidenceFileName: saved.evidenceFileName || '',
 hasEvidence: hasClassificationEvidence(saved)
 };
 });
 let classificationMessage = 'Select a specific product to load research HS candidates.';
 if (!corridorReady) {
 classificationMessage = ctx.message || 'Complete home country, target country and objective before loading import requirements.';
 } else if (hasProduct && !hsCode) {
 classificationMessage = hsCandidates.length
 ? 'Research HS candidates are shown below — choose/propose a full BTKI or CN/TARIC code. Candidates are not verified classifications.'
 : 'HS classification requires verification — no curated research candidates for this product.';
 } else if (hasProduct && hsCode) {
 classificationMessage = classificationStatus === 'verified_with_evidence'
 ? 'Marked verified with evidence — keep supporting specialist confirmation on file.'
 : 'Proposed code recorded — still needs specialist verification with evidence before treating as final.';
 }

 return {
 companyName: c.companyName || '',
 objective: c.objective,
 businessTypes: (c.businessTypes || []).slice(),
 productId,
 productLabel: hasProduct ? productLabel : '',
 productCategory,
 productFamily: family || '',
 needsProductSelection: !hasProduct,
 needsCorridor: !corridorReady,
 corridorMessage: ctx.message || null,
 tradeContext: ctx,
 originCountry: ctx.homeCountry || c.originCountry,
 targetCountry: ctx.targetPartnerCountry || c.targetCountry,
 targetCity: c.targetCity || 'all',
 exportOrigin,
 importDestination,
 viewMode: sourcing ? 'sourcing_import_home' : 'export_to_target',
 sourcing,
 hasPartner,
 shippingPlanned,
 classification: {
 productName: hasProduct ? productLabel : (productLabel || ''),
 productCategory,
 originCountry: exportOrigin || '—',
 importDestination: importDestination || '—',
 hsCode,
 status: classificationStatus,
 message: classificationMessage,
 links: clsLinks,
 productUse: c.tradePreparation.productUse || '',
 familyHints: hints,
 hsCandidates,
 sixDigitNote: 'Six-digit research HS groups are corridor indicators. Destination clearance uses a full BTKI (Indonesia) or CN/TARIC (EU) code confirmed by a specialist.'
 },
 products,
 requirements,
 documents,
 documentsByStage,
 cepa,
 openQuestions: (c.tradePreparation.unresolvedQuestions || []).slice(),
 legacyChecklist: c.tradePreparation.checklist || []
 };
 }

 function setPrepItemStatus(c, itemId, status, notes) {
 ensureCaseShape(c);
 if (!c.tradePreparation.prepItems) c.tradePreparation.prepItems = {};
 const prev = c.tradePreparation.prepItems[itemId] || {};
 const nextStatus = status == null ? (prev.status || 'not_started') : status;
 c.tradePreparation.prepItems[itemId] = {
 status: nextStatus,
 notes: notes != null ? notes : (prev.notes || ''),
 savedAt: new Date().toISOString()
 };
 c.tradePreparation.status = 'in_progress';
 // Keep legacy checklist in sync for nextAction gating
 const map = {
 a_hs_research: 'cls',
 a_reg_screen: 'ntm',
 c_origin: 'origin'
 };
 const legacyId = map[itemId];
 if (legacyId && status != null) {
 const row = (c.tradePreparation.checklist || []).find(x => x.id === legacyId);
 if (row) {
 if (nextStatus === 'ready' || nextStatus === 'completed') row.status = 'completed';
 else if (nextStatus === 'needs_expert') row.status = 'needs_expert';
 else if (nextStatus === 'not_applicable') row.status = 'not_applicable';
 else if (nextStatus === 'in_progress') row.status = 'in_progress';
 }
 }
 if (itemId === 'a_hs_research' && (nextStatus === 'ready' || nextStatus === 'completed')) {
 if (['unverified', 'unresolved', 'research_candidate'].includes(c.tradePreparation.classificationStatus)) {
 c.tradePreparation.classificationStatus = 'user_proposed';
 }
 }
 return c.tradePreparation.prepItems[itemId];
 }

 function getMarketPack(c) {
 ensureCaseShape(c);
 const intel = getMarketIntelligence(c);
 const family = intel.productFamily || c.componentType || detectProductFamily(c.productDescription);
 const productLabel = intel.productFocus || (intel.needsProductSelection ? '' : c.productDescription) || '';
 if (intel.needsProductSelection || !productLabel || isGenericProductLabel(productLabel)) {
 const fallback = unavailableMarketPack(c);
 return {
 ...fallback,
 productFocus: '',
 productFamily: family || '',
 needsProductSelection: true,
 intelligence: intel
 };
 }
 if (intel.unavailable || intel.dataStatus === 'unavailable') {
 const fallback = unavailableMarketPack(c);
 return {
 ...fallback,
 productFocus: productLabel,
 productFamily: family,
 intelligence: intel
 };
 }
 const key = packKey(c);
 const rawBase = marketPacks[key] || null;
 const base = rawBase ? localizeMarketPack(rawBase) : unavailableMarketPack(c);
 const demandVars = { product: productLabel, country: intel.country || '' };
 const demandBullets = [
 { text: intel.marketDemand?.text || L('mpack_demand_pending', `Demand evidence for ${productLabel} in ${intel.country} is pending research.`, demandVars), source: 'PartPakt market-data', status: intel.marketDemand?.status === 'pending_research' ? 'unavailable' : (intel.marketDemand?.status || 'hypothesis') },
 { text: L('mpack_market_size_line', `Market size: ${intel.marketSize?.value == null ? L('mpack_data_pending', 'Data pending research') : intel.marketSize.value}`, { value: intel.marketSize?.value == null ? L('mpack_data_pending', 'Data pending research') : String(intel.marketSize.value) }), source: 'PartPakt market-data', status: intel.marketSize?.status === 'pending_research' ? 'unavailable' : (intel.marketSize?.status || 'unavailable') },
 { text: L('mpack_integrity_rule', 'Do not reuse Indonesia findings for Germany (or the reverse). Validate the destination market separately.'), source: 'Research integrity rule', status: 'sourced' }
 ];
 const competition = (intel.competitors || []).map(comp => ({
 title: comp.name || L('mpack_comp_pending', 'Competitor research pending'),
 text: comp.note || [comp.products, comp.positioning].filter(Boolean).join(' · ') || L('mpack_comp_validate', 'Validate competing brands before exclusivity talks.'),
 status: comp.status === 'illustrative' ? 'hypothesis' : (comp.status === 'verified' ? 'sourced' : 'hypothesis'),
 source: comp.source?.name || 'To validate'
 }));
 const barriers = (intel.risks || []).map(r => ({
 title: r.status === 'pending_research' ? L('mpack_missing_info', 'Missing market information') : L('mpack_market_risk', 'Market risk'),
 text: r.textKey ? L(r.textKey, r.text, r.textVars) : r.text,
 source: r.source?.name || 'PartPakt market-data',
 status: r.status === 'verified' ? 'sourced' : (r.status === 'pending_research' ? 'unavailable' : 'hypothesis')
 }));
 const strategies = intel.viewMode === 'supplier_landscape'
 ? (intel.supplierStrategies || base.strategies)
 : (intel.strategies || base.strategies);
 const focusSuffix = L('mpack_product_focus', ` Active case product focus: ${productLabel} (${family}).`, { product: productLabel, family: family || '' });
 return {
 ...base,
 overview: intel.overview || `${base.overview}${focusSuffix}`,
 overviewSource: (intel.sources && intel.sources[0]) || base.overviewSource,
 demandBullets,
 competition: competition.length ? competition : base.competition,
 barriers: barriers.length ? barriers : base.barriers,
 strategies,
 questions: intel.questions || base.questions,
 productFocus: productLabel,
 productFamily: family,
 intelligence: intel,
 unavailable: false
 };
 }

 function isInvestmentPath(c) {
 return c && c.path === 'investment';
 }

 function tradeTaskMeta(id) {
 const map = {
 cls: { title: 'Product classification (HS / BTKI)', sev: 'mandatory', clause: 'National tariff schedules · Access2Markets / INSW', why: 'Separate EU CN (export reporting) from Indonesian BTKI (import). Classification remains unverified until a specialist confirms it.', ask: 'Which BTKI code will you use to clear these automotive parts?' },
 eif: { title: 'IEU–CEPA legal status (not EIF assumed)', sev: 'critical', clause: 'EC Indonesia agreements · Ch. 25 Final Provisions', why: 'Negotiations concluded ≠ signature ≠ ratification ≠ entry into force ≠ product staging. Do not claim preferential rates as available today.', ask: 'Are you planning quotes on MFN duties until CEPA is operational?' },
 tariff: { title: 'Current tariff treatment (MFN / applied)', sev: 'mandatory', clause: 'Access2Markets · INSW INTR', why: 'Look up applied duties for the verified HS/BTKI code. CEPA staging only matters after EIF and product eligibility.', ask: 'What duty and taxes do you currently budget for similar automotive imports?' },
 origin: { title: 'Rules of origin & evidence (when CEPA applies)', sev: 'critical', clause: 'Draft Ch. 3 · Statement on Origin / importer’s knowledge', why: 'Only relevant for preferential claims after EIF. Check PSR, statement on origin, and non-alteration.', ask: 'If preferences become available, who issues origin evidence?' },
 ntm: { title: 'Import licences, standards & NTMs', sev: 'blocking', clause: 'INSW Lartas · Ch. 2 Art. 2.12 · Ch. 7 TBT', why: 'Preference never waives licences/standards. Confirm whether PI/LS/SNI (or other) apply to these parts.', ask: 'Can you act as importer of record and handle required approvals?' },
 taxes: { title: 'Domestic import taxes (not CEPA duties)', sev: 'mandatory', clause: 'National tax rules · Art. 2.4', why: 'CEPA may affect customs duty later; PPN / PPh 22 (ID) or import VAT (DE) still apply.', ask: 'How do you usually structure landed-cost quotes?' },
 transit: { title: 'Transit / non-alteration on sea hubs', sev: 'critical', clause: 'Draft Ch. 3 non-alteration · Art. 2.10', why: 'DE–ID shipments often transship. Keep evidence if preferential claims are ever made.', ask: 'Which routing and B/L practices do you use from EU ports?' },
 docs: { title: 'Commercial & customs documentation set', sev: 'mandatory', clause: 'Ch. 4 Customs facilitation', why: 'Invoice, packing list, transport docs, technical specs — prepare before first shipment quotes.', ask: 'What document pack do you need from the manufacturer?' },
 remedies: { title: 'Trade remedies screen', sev: 'recommended', clause: 'Ch. 5 Trade Remedies', why: 'Check anti-dumping/safeguards for the HS code so CEPA/MFN duty is not the only cost.', ask: 'Have you seen remedy duties on similar components?' },
 contract: { title: 'Contract: import liability & origin clawback', sev: 'recommended', clause: 'Commercial practice · draft Art. 2.15', why: 'Allocate who pays if origin claims fail post-clearance or licences delay clearance.', ask: 'Who bears customs delay and duty risk in the distribution agreement?' },
 retention: { title: 'Record retention (verify exact periods)', sev: 'recommended', clause: 'Draft Ch. 3 record-keeping · national law', why: 'Confirm importer vs exporter minima under final text and national customs law.', ask: 'How long do you retain import files for audits?' }
 };
 return map[id] || { title: id, sev: 'recommended', clause: '', why: '', ask: '' };
 }

 function investTaskMeta(id) {
 const map = {
 inv_obj: { title: 'Clarify investment objective', sev: 'mandatory', clause: 'Internal', why: 'Minority stake, JV, acquisition or greenfield imply different diligence.', ask: 'What ownership and control outcomes are acceptable?' },
 inv_kbli: { title: 'Identify KBLI / business line', sev: 'mandatory', clause: 'BKPM / OSS', why: 'Indonesian business classification drives licensing paths.', ask: 'Which KBLI codes cover the target activities?' },
 inv_fdi: { title: 'Foreign investment conditions', sev: 'critical', clause: 'BKPM / InvestIndonesia', why: 'Check sectoral foreign ownership limits and licences.', ask: 'Are there foreign ownership caps in this sector?' },
 inv_struct: { title: 'Corporate structure options', sev: 'mandatory', clause: 'AHK / local counsel', why: 'PT PMA vs contractual JV vs acquisition — map pros/cons.', ask: 'What entity form do similar foreign investors use?' },
 inv_dd: { title: 'Company due diligence plan', sev: 'critical', clause: 'Internal', why: 'Legal, financial, operational, ESG checks before term sheet.', ask: 'Which documents can you share under NDA?' },
 inv_docs: { title: 'Document request list', sev: 'mandatory', clause: 'Internal', why: 'Financials, licences, cap table, material contracts.', ask: 'What is the data-room timeline?' },
 inv_risk: { title: 'Investment risk register', sev: 'recommended', clause: 'Internal', why: 'Regulatory, FX, partner, market risks with mitigations.', ask: 'What risks worry your board most?' },
 inv_meet: { title: 'Investor meeting agenda', sev: 'mandatory', clause: 'Internal', why: 'Prepare questions and required attendees.', ask: 'Who are the decision-makers in the first meeting?' }
 };
 return map[id] || { title: id, sev: 'recommended', clause: '', why: '', ask: '' };
 }

 function nextAction(c) {
 if (!c) return { page: 'dashboard', label: 'Open workspace' };
 ensureCaseShape(c);
 if (isInvestmentPath(c)) {
 if (!c.entryStrategy) return { page: 'market', label: 'Choose investment approach' };
 const open = (c.tradePreparation.checklist || []).filter(x => x.applicable && !['completed', 'not_applicable'].includes(x.status));
 if (open.length) return { page: 'readiness', label: 'Continue investment preparation' };
 if (!c.selectedPartners.length) return { page: 'partners', label: 'Find investment targets' };
 return { page: 'meetings', label: 'Prepare investor meeting' };
 }
 if (!c.entryStrategy) return { page: 'market', label: 'Select market-entry strategy' };
 if (!c.tradePreparation.classificationStatus
 || ['unverified', 'unresolved', 'research_candidate'].includes(c.tradePreparation.classificationStatus)
 || classificationProgress(c).done < classificationProgress(c).total) {
 return { page: 'trade', label: 'Start product classification' };
 }
 if (!c.selectedPartners.length) {
 const openTrade = (c.tradePreparation.checklist || []).filter(x => x.applicable && !['completed', 'not_applicable'].includes(x.status) && ['mandatory', 'critical', 'blocking'].includes((tradeTaskMeta(x.id).sev)));
 if (openTrade.length > 4) return { page: 'trade', label: 'Continue trade preparation' };
 return { page: 'partners', label: 'Find distributors' };
 }
 const partnerId = c.selectedPartners[0];
 const pr = c.partnerReadiness[partnerId];
 const unknownMandatory = !pr || (pr.items || []).some(i => i.category === 'mandatory' && normalizeReadyStatus(i.status) === 'unknown');
 if (unknownMandatory) return { page: 'readiness', label: 'Evaluate partner readiness' };
 const meetings = c.meetings || [];
 if (!meetings.length && !(c.videoCalls || []).length) return { page: 'meetings', label: 'Start communication' };
 if (!(c.tripPlan && c.tripPlan.generated)) return { page: 'meetings', label: 'Prepare meeting & confirm visit' };
 if (!(c.followUpTasks || []).length) return { page: 'followup', label: 'Record follow-up' };
 return { page: 'itinerary', label: 'Review trip agenda' };
 }

 /** Ordered Partnership Journey steps (navigation + progress). */
 const JOURNEY_STEPS = [
 { id: 'setup', page: 'setup', index: 1 },
 { id: 'market', page: 'market', index: 2 },
 { id: 'trade', page: 'trade', index: 3 },
 { id: 'partners', page: 'partners', index: 4 },
 { id: 'readiness', page: 'readiness', index: 5 },
 { id: 'partnership', page: 'partnership', index: 6 }
 ];

 /**
 * Where the work with the current partner stands, and what to do next in the Partner Workspace.
 * stage: contact (get to know each other) | agree | run (agreement signed). tab/sub name the place in the workspace.
 */
 function workspaceNext(c, meetings = []) {
 if (!c || !isPartnersComplete(c)) return null;
 const id = c.selectedPartners[0] != null ? Number(c.selectedPartners[0]) : null;
 if (id == null) return { stage: 'contact', partnerId: null, needHintKey: 'jg_need_ws_choose', nextKey: 'jg_next_ws_choose', tab: 'overview', sub: '' };
 if (isRunUnlocked(c, id)) return { stage: 'run', partnerId: id, needHintKey: 'jg_need_partnership', nextKey: 'jg_next_partnership', tab: 'orders', sub: 'orders' };
 const own = caseMeetingsList(c, meetings).filter(m => Number(m.companyId) === id);
 const conv = (c.conversations || {})[id];
 const contacted = own.length > 0
 || documentRequestsForPartner(c, id).length > 0
 || (c.videoCalls || []).some(v => Number(v.partnerId) === id)
 || !!(conv && Array.isArray(conv.messages) && conv.messages.some(m => m.from === 'me'));
 if (!contacted) return { stage: 'contact', partnerId: id, needHintKey: 'jg_need_meetings', nextKey: 'jg_next_comms', tab: 'chat', sub: '' };
 const pf = (c.partnerFollowUp || {})[id];
 if (!pf || !(pf.outcomes || []).length) return { stage: 'contact', partnerId: id, needHintKey: 'jg_need_followup', nextKey: 'jg_next_followup', tab: 'meetings', sub: 'results' };
 return { stage: 'agree', partnerId: id, needHintKey: 'jg_need_agreement', nextKey: 'jg_next_agreement', tab: 'agreement', sub: '' };
 }

 function caseMeetingsList(c, meetings) {
 const all = Array.isArray(meetings) ? meetings : [];
 if (!c || !c.id) return all.slice();
 return all.filter(m => meetingBelongsToCase(m, c.id));
 }

 function hasCaseProduct(c) {
 if (!c) return false;
 const primary = primaryCaseProduct(c);
 return !!(primary && !isGenericProductLabel(primary.customLabel || primary.label || ''));
 }

 function isSetupComplete(c, opts = {}) {
 if (opts.onboardingComplete === false && !c) return false;
 if (!c) return false;
 ensureCaseShape(c);
 const hasCompany = !!(c.companyName && String(c.companyName).trim());
 const hasObjective = !!(c.objective && String(c.objective).trim());
 const hasCorridor = !!(c.originCountry && c.targetCountry);
 return hasCompany && hasObjective && hasCorridor && hasCaseProduct(c);
 }

 /**
 * Default case identity: Berlin BrakeTech GmbH on the DE→ID distributor corridor.
 * Does not match Directory profiles or unrelated user cases.
 */
 function isBerlinBrakeTechDemoCase(c) {
 if (!c) return false;
 const name = String(c.companyName || '').trim().replace(/\s*\(\)\s*$/i, '');
 if (!/^Berlin BrakeTech GmbH$/i.test(name)) return false;
 const origin = String(c.originCountry || 'Germany').trim();
 const target = String(c.targetCountry || 'Indonesia').trim();
 const objective = String(c.objective || 'find_distributor').trim();
 if (!/^Germany$/i.test(origin)) return false;
 if (!/^Indonesia$/i.test(target)) return false;
 if (objective && objective !== 'find_distributor') return false;
 return true;
 }

 /**
 * Company Setup answers for the local-only demo button. Fictional companies only
 * (both appear as FICTIONAL in companies-data.js), no contact person. Market figures
 * still come from the research data, nothing here invents one.
 * direction: 'de_id' | 'id_de'. Returns a fresh object, or null for anything else.
 */
 function demoSetupDraft(direction) {
 const DEMO = {
 de_id: { role: 'german', companyName: 'Berlin BrakeTech GmbH', homeCity: 'Berlin' },
 id_de: { role: 'indonesian', companyName: 'PT Bandung Precision Components', homeCity: 'Bandung' }
 };
 const base = DEMO[direction];
 if (!base) return null;
 const products = ['brake_pads', 'oil_filters', 'shock_absorbers']
 .map(id => normalizeProductEntry({ id }))
 .filter(Boolean);
 return {
 ...base,
 businessTypes: ['manufacturer'],
 products,
 caseProductIds: products.map(p => p.id),
 goal: 'find_distributor',
 stage: 'first_time',
 marketExperience: 'first_time',
 contactName: '',
 contactEmail: ''
 };
 }

 /**
 * One-time product heal for the persisted Berlin BrakeTech case when products
 * were never saved. Does not invent products for arbitrary incomplete cases —
 * callers must invoke this explicitly (e.g. localStorage migrate), never from
 * createCase / ensureCaseShape / journey scoring.
 */
 function healBerlinBrakeTechDemoProducts(c) {
 if (!isBerlinBrakeTechDemoCase(c)) return { healed: false, reason: 'not_demo', case: c };
 ensureCaseShape(c);
 if (hasCaseProduct(c)) return { healed: false, reason: 'already_has_product', case: c };

 const pad = normalizeProductEntry({ id: 'brake_pads' });
 if (!pad) return { healed: false, reason: 'catalog_missing', case: c };

 const priorId = c.id;
 c.products = [pad];
 c.caseProducts = [pad];
 c.productDescription = productsToDescription([pad]) || pad.label;
 c.productCategory = pad.categoryId || 'braking';
 c.componentType = pad.family || 'braking';
 if (!c.originCountry) c.originCountry = 'Germany';
 if (!c.targetCountry) c.targetCountry = 'Indonesia';
 // Keep targetCity 'all' — consumers (trip UI, preferred-city sort) handle it.
 if (!c.targetCity) c.targetCity = 'all';
 if (!c.objective) c.objective = 'find_distributor';
 if (!Array.isArray(c.businessTypes) || !c.businessTypes.length) {
 c.businessTypes = ['manufacturer'];
 }
 if (!c.companyRole) c.companyRole = 'exporter';
 c.id = priorId;
 c.updatedAt = new Date().toISOString();
 return { healed: true, reason: 'applied_brake_pads', case: c };
 }

 function isMarketComplete(c) {
 if (!c) return false;
 ensureCaseShape(c);
 return !!(c.entryStrategy);
 }

 /** Gaps that keep Trade Preparation incomplete (classification + required import items). */
 function tradeCompletionGaps(c) {
 if (!c) return { complete: false, gaps: ['case'] };
 ensureCaseShape(c);
 if (isInvestmentPath(c)) {
 const checklist = (c.tradePreparation || {}).checklist || [];
 const open = checklist.filter(x => !['completed', 'not_applicable', 'needs_expert'].includes(x.status));
 return { complete: !open.length && checklist.length > 0, gaps: open.map(x => x.id) };
 }
 const prep = getTradePreparation(c);
 if (prep.needsProductSelection || prep.needsCorridor) {
 return { complete: false, gaps: ['setup'] };
 }
 const gaps = [];
 const proposedOk = ['user_proposed', 'verified_with_evidence'];
 (prep.products || []).forEach(p => {
 if (!(p.hsCode && String(p.hsCode).trim()) || !proposedOk.includes(p.status)) {
 gaps.push('cls:' + (p.id || p.label || 'product'));
 }
 });
 (prep.requirements || []).filter(r => r.applicability === 'required').forEach(r => {
 if (!['ready', 'needs_expert'].includes(r.prepStatus)) gaps.push('req:' + r.id);
 });
 (prep.documents || []).filter(d => d.applicability === 'required').forEach(d => {
 if (!['ready', 'needs_expert'].includes(d.prepStatus)) gaps.push('doc:' + d.id);
 });
 return { complete: gaps.length === 0, gaps };
 }

 function isTradeComplete(c) {
 if (!c) return false;
 return tradeCompletionGaps(c).complete;
 }

 function isPartnersComplete(c) {
 if (!c) return false;
 ensureCaseShape(c);
 return (c.shortlistedPartners || []).length > 0 || (c.selectedPartners || []).length > 0;
 }

 function isReadinessComplete(c) {
 if (!c || !isPartnersComplete(c)) return false;
 ensureCaseShape(c);
 const partnerId = c.selectedPartners[0] || c.shortlistedPartners[0];
 if (partnerId == null) return false;
 const pr = c.partnerReadiness[partnerId] || c.partnerReadiness[String(partnerId)];
 if (!pr || !Array.isArray(pr.items)) return false;
 // Assessment progress ≠ legal verification — any answered applicable item counts
 // Answers the document list filled in do not count: the user has not worked on Readiness yet.
 const store = docStore(c).partners[partnerId] || {};
 const copied = new Set(documentDefs(c).filter(d => d.ready && store[d.id] && store[d.id].copied).map(d => d.ready));
 return pr.items.some(i => itemAssessed(i) && !copied.has(i.id));
 }

 /**
 * Data-driven journey progress for the active Partnership Case.
 * status: completed | current | pending | locked
 * Visiting a page alone never marks a step completed.
 */
 function journeyProgressForCase(c, meetings = [], opts = {}) {
 const onboardingComplete = opts.onboardingComplete !== false;
 const currentPage = opts.currentPage || '';
 const setupDone = isSetupComplete(c, { onboardingComplete: opts.onboardingComplete });
 // Completion is data-driven and independent — visiting later modules does not force earlier ones complete
 const marketDone = setupDone && isMarketComplete(c);
 const tradeDone = setupDone && isTradeComplete(c);
 const partnersDone = setupDone && isPartnersComplete(c);
 const readinessDone = partnersDone && isReadinessComplete(c);
 const runIds = c ? runPartnerIds(c) : [];

 const doneMap = {
 setup: setupDone,
 market: marketDone,
 trade: tradeDone,
 partners: partnersDone,
 readiness: readinessDone,
 // The Partner Workspace step is done with the first shipment; the workspace itself stays open.
 partnership: runIds.some(id => {
 const run = c.partnerRun && c.partnerRun[id];
 return !!(run && run.milestones && run.milestones.first_shipment && run.milestones.first_shipment.status === 'done');
 })
 };

 // First incomplete step is the progress "current"; when all are done the last one stays current.
 const progressCurrentId = (JOURNEY_STEPS.find(step => !doneMap[step.id]) || JOURNEY_STEPS[JOURNEY_STEPS.length - 1]).id;
 const workspace = partnersDone ? workspaceNext(c, meetings) : null;

 const pageToStep = {
 company: 'partners',
 setup: 'setup',
 market: 'market',
 trade: 'trade',
 partners: 'partners',
 readiness: 'readiness',
 meetings: 'partnership',
 itinerary: 'partnership',
 followup: 'partnership',
 partnership: 'partnership'
 };
 const viewingId = pageToStep[currentPage] || null;

 const steps = JOURNEY_STEPS.map(meta => {
 let status = 'pending';
 // The workspace opens as soon as a partner is on the shortlist.
 if (meta.id === 'partnership' && !partnersDone) status = 'locked';
 else if (doneMap[meta.id]) status = 'completed';
 else if (meta.id === progressCurrentId) status = 'current';
 else status = 'pending';

 return {
 id: meta.id,
 page: meta.page,
 index: meta.index,
 status,
 isProgressCurrent: meta.id === progressCurrentId,
 isViewing: viewingId === meta.id,
 done: !!doneMap[meta.id]
 };
 });

 const current = steps.find(s => s.isProgressCurrent) || steps[0];
 const nextPending = steps.find(s => s.status === 'pending' || s.status === 'current');
 const completedCount = steps.filter(s => s.status === 'completed').length;

 // Hint for missing required action on the progress-current step
 const needHints = {
 setup: 'jg_need_setup',
 market: 'jg_need_market',
 trade: 'jg_need_trade',
 partners: 'jg_need_partners',
 readiness: 'jg_need_readiness',
 partnership: workspace ? workspace.needHintKey : 'jg_need_partners'
 };

 return {
 steps,
 currentStepId: current.id,
 currentIndex: current.index,
 viewingStepId: viewingId,
 nextStepId: nextPending && nextPending.status !== 'completed' ? nextPending.id : null,
 completedCount,
 totalCount: JOURNEY_STEPS.length,
 workspace,
 hasCase: !!c,
 setupComplete: setupDone,
 needHintKey: current.status === 'completed' ? null : needHints[current.id],
 nextPage: current.page === 'setup' ? 'dashboard' : current.page
 };
 }

 function companyBusinessTypes(company) {
 if (Array.isArray(company.businessTypes) && company.businessTypes.length) return company.businessTypes.slice();
 const map = {
 'Distribution partner': ['distributor'],
 'Manufacturing partner': ['manufacturer'],
 'Technology supplier': ['manufacturer'],
 'Buyer': ['distributor'],
 'Commercial agent': ['distributor'],
 'Service partner': ['distributor']
 };
 return map[company.type] || [];
 }

 function companyProductCategories(company) {
 if (Array.isArray(company.productCategories) && company.productCategories.length) return company.productCategories.slice();
 const caps = company.capabilities || [];
 const cats = [];
 if (caps.includes('braking') || /brake|friction/i.test((company.desc || '') + (company.valueProp || ''))) cats.push('braking');
 if (caps.includes('filtration') || /filter/i.test((company.desc || '') + (company.valueProp || ''))) cats.push('filtration');
 if (caps.includes('suspension') || /shock|suspension|steering/i.test((company.desc || '') + (company.valueProp || ''))) cats.push('suspension');
 if (caps.includes('metal_stamp') || /stamp|bracket|metal mount/i.test((company.desc || '') + (company.valueProp || ''))) cats.push('metal_stamp');
 if (caps.includes('engine') || /piston|belt|pump/i.test(company.desc || '')) cats.push('engine');
 if (caps.includes('cooling') || /radiator|cooling/i.test(company.desc || '')) cats.push('cooling');
 if (caps.includes('electrical') || /sensor|alternator|starter/i.test(company.desc || '')) cats.push('electrical');
 if (caps.includes('transmission') || /clutch|gearbox/i.test(company.desc || '')) cats.push('transmission');
 return cats;
 }

 function companyProducts(company) {
 // Explicit products[] (including empty) wins — empty means "no confirmed exact products"
 // so research profiles like Dharma Polimetal are not inferred into shock_absorbers from prose.
 if (Array.isArray(company.products)) return company.products.slice();
 const text = ((company.desc || '') + ' ' + (company.valueProp || '')).toLowerCase();
 const ids = [];
 if (/brake pad/.test(text)) ids.push('brake_pads');
 if (/brake disc/.test(text)) ids.push('brake_discs');
 if (/caliper/.test(text)) ids.push('calipers');
 if (/oil filter/.test(text)) ids.push('oil_filters');
 if (/air filter/.test(text)) ids.push('air_filters');
 if (/fuel filter/.test(text)) ids.push('fuel_filters');
 if (/shock/.test(text)) ids.push('shock_absorbers');
 if (/filter/.test(text) && !ids.some(x => /filter/.test(x))) ids.push('oil_filters');
 if (/brake|friction/.test(text) && !ids.some(x => /brake|caliper/.test(x))) ids.push('brake_pads');
 return ids;
 }

 function companyCapabilityStatus(company) {
 if (company.capabilityStatus && typeof company.capabilityStatus === 'object') return { ...company.capabilityStatus };
 const caps = company.capabilities || [];
 const status = {};
 ['import', 'importing', 'warehouse', 'warehousing', 'manufacturing', 'distribution', 'logistics', 'after-sales', 'export'].forEach(key => {
 const normalized = key === 'importing' ? 'import' : key === 'warehousing' ? 'warehouse' : key;
 if (caps.includes(key) || caps.includes(normalized)) status[normalized] = 'unverified';
 });
 return status;
 }

 /** Best product match across all case products; ties keep the earlier (primary) product.
 * When focusProduct is set (entry or id), evaluate that product only — used by Partner Discovery Specific product.
 * Without focus, also returns matchedProducts: every case product at the best level. */
 function bestProductMatch(company, c, focusProduct) {
 const rank = { exact: 2, category: 1, none: 0 };
 let focused = focusProduct || null;
 if (focused && typeof focused === 'string') {
 focused = caseProductEntries(c).find(p => p.id === focused) || normalizeProductEntry({ id: focused }) || { id: focused };
 }
 if (focused) {
 return { level: productMatchLevel(company, c, focused), product: focused, matchedProducts: [focused] };
 }
 let best = { level: 'none', product: null };
 const entries = caseProductEntries(c).filter(p => p && p.id && !p.custom);
 const scored = (entries.length ? entries : [null]).map(p => ({
 product: p,
 level: productMatchLevel(company, c, p)
 }));
 scored.forEach(row => {
 if (best.product === null && best.level === 'none' || rank[row.level] > rank[best.level]) {
 best = { level: row.level, product: row.product };
 }
 });
 const matchedProducts = best.level === 'none'
 ? []
 : scored.filter(row => row.level === best.level && row.product).map(row => row.product);
 return { ...best, matchedProducts };
 }

 /**
 * Partner Discovery product dropdown rule.
 * - case_all / all: exact product OR category tag may keep a company
 * - a specific product id: exact products[] match only (category tags are not enough)
 */
 function partnerMatchesProductFilter(company, c, productFilter) {
 if (!company) return false;
 const filter = productFilter == null || productFilter === '' ? 'all' : productFilter;
 if (filter === 'all') return true;
 const prods = companyProducts(company);
 const cats = companyProductCategories(company);
 const categoryOrExact = (id) => {
 if (!id) return false;
 if (prods.includes(id)) return true;
 const meta = findProductMeta(id);
 const family = meta && meta.family;
 const catId = meta && meta.categoryId;
 return !!(family && cats.includes(family)) || !!(catId && cats.includes(catId));
 };
 if (filter === 'case_all') {
 const entries = caseProductEntries(c).filter(p => p && p.id && !p.custom);
 if (!entries.length) return true;
 return entries.some(p => categoryOrExact(p.id));
 }
 return prods.includes(filter);
 }

 function productMatchLevel(company, c, product) {
 const primary = product === undefined ? primaryCaseProduct(c) : product;
 const productId = primary && primary.id ? primary.id : '';
 const family = (primary && primary.family) || c.componentType || detectProductFamily(c.productDescription || '');
 const coProducts = companyProducts(company);
 const coCats = companyProductCategories(company);
 if (productId && coProducts.includes(productId)) return 'exact';
 if (family && family !== 'general_auto' && coCats.includes(family)) return 'category';
 // Fallback text overlap for legacy profiles
 const caseLabel = ((primary && (primary.customLabel || primary.label)) || c.productDescription || '').toLowerCase();
 const coText = ((company.desc || '') + ' ' + (company.valueProp || '') + ' ' + (company.cepaFocus || '')).toLowerCase();
 if (caseLabel && caseLabel.length > 3 && coText.includes(caseLabel.split(' ')[0]) && /brake|filter|shock|sensor|radiator|clutch|piston/.test(caseLabel)) {
 return coProducts.length ? 'exact' : 'category';
 }
 if (family && family !== 'general_auto' && coText.includes(family.replace('_', ' '))) return 'category';
 return 'none';
 }

 function partnerFit(company, c, opts) {
 if (!c || !company) {
 return {
 label: 'More information required',
 rank: 0,
 eligible: false,
 productMatch: 'none',
 reasons: [],
 summary: 'Insufficient case or company data.'
 };
 }
 ensureCaseShape(c);
 const focusProductId = opts && opts.focusProductId ? opts.focusProductId : null;
 const ctx = resolveCaseTradeContext(c);
 const targetCountry = ctx.targetPartnerCountry;
 if (!targetCountry) {
 return {
 label: 'More information required',
 rank: 0,
 eligible: false,
 productMatch: 'none',
 reasons: [{ id: 'corridor', ok: false, text: ctx.message || 'Target partner country is not set.' }],
 summary: ctx.message || 'Target partner country is not set.',
 countryOk: false,
 roleOk: false
 };
 }
 const preferredCity = c.targetCity && c.targetCity !== 'all' ? c.targetCity : null;
 const wanted = ctx.partnerTypes || partnerTypesForObjective(c.objective) || [];
 const countryOk = company.country === targetCountry;
 const roleOk = companyMatchesPartnerRole(company, c.objective);
 const best = bestProductMatch(company, c, focusProductId);
 const prodLevel = best.level;
 const cityOk = preferredCity ? company.city === preferredCity : null;
 const caps = companyCapabilityStatus(company);
 const primary = best.product || primaryCaseProduct(c);
 const productLabel = primary ? (primary.customLabel || primary.label) : (c.productDescription || 'selected product');
 const categoryLabel = primary ? (categoryLabelForProduct(primary) || primary.family || '') : '';

 const reasons = [];
 reasons.push({
 id: 'country',
 ok: countryOk,
 text: countryOk
 ? `Country: ${company.country} — matches`
 : `Country: ${company.country} — does not match target (${targetCountry})`
 });
 reasons.push({
 id: 'role',
 ok: roleOk,
 text: roleOk
 ? `Business type: ${company.type} — matches`
 : `Business type: ${company.type} — differs from objective`
 });
 const isDemoProfile = !!(company.fictional || company.directory === 'demo');
 const caseCatalogue = caseProductEntries(c).filter(p => p && p.id && !p.custom);
 const matchedProducts = !focusProductId && Array.isArray(best.matchedProducts)
 ? best.matchedProducts.filter(p => p && p.id)
 : [];
 const multiMatch = !focusProductId && caseCatalogue.length > 1 && matchedProducts.length > 0;
 const matchedLabels = (multiMatch ? matchedProducts : (best.product ? [best.product] : []))
 .map(p => p.customLabel || p.label || p.id)
 .filter(Boolean);
 const productReasonLabels = matchedLabels.length ? matchedLabels.join(', ') : productLabel;
 if (prodLevel === 'exact') {
 reasons.push({
 id: 'product',
 ok: true,
 level: 'exact',
 matchedProductIds: matchedProducts.map(p => p.id),
 caseProductTotal: caseCatalogue.length,
 multi: multiMatch,
 text: isDemoProfile
 ? (multiMatch
 ? `Product: ${matchedProducts.length} of ${caseCatalogue.length} case products (${productReasonLabels}) — exact match in profile`
 : `Product: ${productLabel} — exact match in profile`)
 : (multiMatch
 ? `Product: ${matchedProducts.length} of ${caseCatalogue.length} case products (${productReasonLabels}) — exact product match (public sources)`
 : `Product: ${productLabel} — exact product match (public sources)`)
 });
 } else if (prodLevel === 'category') {
 reasons.push({
 id: 'product',
 ok: true,
 level: 'category',
 matchedProductIds: matchedProducts.map(p => p.id),
 caseProductTotal: caseCatalogue.length,
 multi: multiMatch,
 text: multiMatch
 ? `Product: ${matchedProducts.length} of ${caseCatalogue.length} case products (${productReasonLabels}) — category match (exact product not listed)`
 : `Product category: ${categoryLabel || 'related family'} — category match (exact product not listed)`
 });
 } else {
 reasons.push({
 id: 'product',
 ok: false,
 level: 'none',
 matchedProductIds: [],
 caseProductTotal: caseCatalogue.length,
 multi: false,
 text: isDemoProfile
 ? `Product: ${productLabel} — not confirmed in profile`
 : `Product: ${productLabel} — product coverage not confirmed in research profile`
 });
 }
 if (preferredCity) {
 reasons.push({
 id: 'city',
 ok: !!cityOk,
 text: cityOk
 ? `Preferred city: ${preferredCity} — matches`
 : `Preferred city: ${preferredCity} — other city in target country`
 });
 } else {
 reasons.push({ id: 'city', ok: true, text: `City: ${company.city}, ${company.country}` });
 }

 const importStatus = caps.import || caps.importing || null;
 const warehouseStatus = caps.warehouse || caps.warehousing || null;
 const mfrStatus = caps.manufacturing || null;
 if (importStatus || /distributor|import/i.test(company.type + (c.objective || ''))) {
 reasons.push({
 id: 'import',
 ok: false,
 text: `Import authorization: ${importStatus === 'verified' ? 'Verified' : 'Not verified'}`
 });
 }
 if (warehouseStatus) {
 reasons.push({
 id: 'warehouse',
 ok: false,
 text: `Warehousing: ${warehouseStatus === 'verified' ? 'Verified' : 'Not verified'}`
 });
 }
 if (mfrStatus) {
 reasons.push({
 id: 'manufacturing',
 ok: false,
 text: `Manufacturing: ${mfrStatus === 'verified' ? 'Verified' : 'Not verified'}`
 });
 }

 // Eligibility: country + role required; product preferred but category can still qualify
 const eligible = countryOk && roleOk && prodLevel !== 'none';
 let rank = 0;
 if (countryOk) rank += 20;
 if (roleOk) rank += 20;
 if (prodLevel === 'exact') rank += 30;
 else if (prodLevel === 'category') rank += 18;
 if (cityOk) rank += 10;
 if (importStatus === 'unverified' || warehouseStatus === 'unverified' || mfrStatus === 'unverified') rank += 2;
 if ((company.sector === 'Automotive' || company.sector === c.sector)) rank += 2;

 let label = isDemoProfile ? 'Product not confirmed' : 'Product coverage not confirmed';
 if (prodLevel === 'exact') label = 'Exact product match';
 else if (prodLevel === 'category') label = 'Category match';

 const profileKind = isDemoProfile ? 'listed profile' : 'public-source profile';
 const summaryParts = [];
 if (prodLevel === 'exact' && roleOk) {
 summaryParts.push(`Product and business-role match based on ${profileKind} data.`);
 } else if (prodLevel === 'category' && roleOk) {
 summaryParts.push(`Category and business-role match based on ${profileKind} data — confirm exact product coverage.`);
 } else if (countryOk && roleOk) {
 summaryParts.push(`Business-role match based on ${profileKind} data; product coverage is not confirmed.`);
 } else {
 summaryParts.push(`Limited match to the active Partnership Case based on ${profileKind} data.`);
 }
 if (importStatus || /find_distributor|distributor/i.test((c.objective || '') + company.type)) {
 summaryParts.push('Import authorization requires verification.');
 } else if (isDemoProfile) {
 summaryParts.push('claims are not independently verified.');
 } else {
 summaryParts.push('Research-listed activity is not independently verified.');
 }

 return {
 label,
 rank,
 eligible,
 productMatch: prodLevel,
 matchedProductId: (best.product && best.product.id) || null,
 matchedProductIds: matchedProducts.map(p => p.id),
 caseProductTotal: caseCatalogue.length,
 countryOk,
 roleOk,
 cityOk,
 reasons,
 summary: summaryParts.join(' '),
 products: companyProducts(company),
 productCategories: companyProductCategories(company),
 businessTypes: companyBusinessTypes(company),
 capabilityStatus: caps
 };
 }

 function shortlistPartner(c, companyId) {
 ensureCaseShape(c);
 const id = partnerIdForShortlist(companyId);
 if (!(c.shortlistedPartners || []).some(x => shortlistIdMatches(x, companyId))) {
 c.shortlistedPartners.push(id);
 }
 return c.shortlistedPartners;
 }

 function removeShortlistedPartner(c, companyId) {
 ensureCaseShape(c);
 c.shortlistedPartners = (c.shortlistedPartners || []).filter(x => !shortlistIdMatches(x, companyId));
 return c.shortlistedPartners;
 }

 function isShortlisted(c, companyId) {
 ensureCaseShape(c);
 return (c.shortlistedPartners || []).some(x => shortlistIdMatches(x, companyId));
 }

 /**
 * Confirmed gaps + verification needs only (not unanswered).
 * Partner Discovery counts should match Assessment Findings semantics.
 */
 function readinessGaps(c, companyId, partnerCountry, opts = {}) {
 ensureCaseShape(c);
 const country = partnerCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 if (c.partnerReadiness[companyId]) {
 c.partnerReadiness[companyId] = migratePartnerReadiness(c.partnerReadiness[companyId], country, opts);
 }
 const pr = c.partnerReadiness[companyId] || defaultPartnerReadiness(country, opts);
 return (pr.items || []).filter(i => {
 if (i.category === 'post_appointment') return false;
 if (!itemApplicable(i)) return false;
 const resp = assessmentResponseFromItem(i);
 return resp === 'missing' || resp === 'needs_verification';
 });
 }

 function openDiligenceQuestions(c, companyId, partnerCountry, opts = {}) {
 const country = partnerCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 const catalog = partnerReadinessCatalog(country, opts);
 const gaps = readinessGaps(c, companyId, country, opts);
 const qs = [];
 gaps.forEach(g => {
 const meta = catalog.find(x => x.id === g.id);
 const resp = assessmentResponseFromItem(g);
 if (resp === 'missing') {
 qs.push(meta?.evidenceAsk || meta?.question || `Request evidence for: ${meta?.title || g.id}`);
 } else if (resp === 'needs_verification') {
 qs.push(`Needs verification (not legally certified): ${meta?.title || g.id}${meta?.question ? ' — ' + meta.question : ''}`);
 }
 });
 (c.tradePreparation?.unresolvedQuestions || []).forEach(q => {
 if (q && !qs.includes(q)) qs.push(q);
 });
 (c.meetingPack?.openTradeQuestions || []).forEach(q => {
 if (q && !qs.includes(q)) qs.push(q);
 });
 return qs;
 }

 const FOLLOWUP_ACTION_STATUSES = ['open', 'in_progress', 'completed', 'cancelled'];
 const PARTNER_INTEREST = ['interested', 'needs_info', 'not_interested', 'unknown'];
 const PARTNERSHIP_PIPELINE = [
 'initial_discussion',
 'partner_interested',
 'negotiation',
 'agreement_prep',
 'agreement_signed',
 'partnership_active',
 'on_hold',
 'rejected'
 ];
 const NEGOTIATION_TERM_STATUSES = ['not_discussed', 'proposed', 'under_negotiation', 'agreed', 'rejected'];
 const NEGOTIATION_FIELDS = [
 'products', 'quantities', 'moq', 'quotationRef', 'price', 'currency',
 'paymentTerms', 'deliveryTerms', 'leadTime', 'warranty', 'exclusivity', 'notes'
 ];

 function normalizeFollowActionStatus(st) {
 if (st === 'done' || st === 'completed') return 'completed';
 if (st === 'in_progress' || st === 'progress') return 'in_progress';
 if (st === 'cancelled' || st === 'canceled') return 'cancelled';
 return 'open';
 }

 function makeFollowUpTask(seed = {}) {
 return {
 id: seed.id || ('fu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 text: String(seed.text || seed.title || '').slice(0, 400),
 title: String(seed.title || seed.text || '').slice(0, 400),
 description: String(seed.description || '').slice(0, 1000),
 status: normalizeFollowActionStatus(seed.status),
 owner: String(seed.owner || '').slice(0, 120),
 deadline: seed.deadline || '',
 priority: ['high', 'medium', 'low'].includes(seed.priority) ? seed.priority : 'medium',
 meetingId: seed.meetingId == null ? null : seed.meetingId,
 partnerId: seed.partnerId == null ? null : Number(seed.partnerId),
 actionPlanId: seed.actionPlanId || null,
 itemId: seed.itemId || null,
 docRequestId: seed.docRequestId || null,
 outcomeId: seed.outcomeId || null,
 movedTo: typeof seed.movedTo === 'string' ? seed.movedTo : '', // the Task Board task it became
 notes: String(seed.notes || '').slice(0, 1000),
 source: seed.source || 'manual',
 createdAt: seed.createdAt || new Date().toISOString(),
 updatedAt: seed.updatedAt || null
 };
 }

 function emptyNegotiationTerm(value = '', status = 'not_discussed') {
 return {
 value: value == null ? '' : String(value),
 status: NEGOTIATION_TERM_STATUSES.includes(status) ? status : 'not_discussed',
 history: []
 };
 }

 function emptyNegotiation(seed = {}) {
 const fields = {};
 NEGOTIATION_FIELDS.forEach(k => {
 fields[k] = emptyNegotiationTerm(seed[k]?.value ?? seed[k] ?? '', seed[k]?.status);
 });
 if (seed.fields && typeof seed.fields === 'object') {
 Object.keys(seed.fields).forEach(k => {
 if (!NEGOTIATION_FIELDS.includes(k)) return;
 const f = seed.fields[k] || {};
 fields[k] = {
 value: f.value == null ? '' : String(f.value),
 status: NEGOTIATION_TERM_STATUSES.includes(f.status) ? f.status : 'not_discussed',
 history: Array.isArray(f.history) ? f.history.slice(-20) : []
 };
 });
 }
 return { fields, updatedAt: seed.updatedAt || null };
 }

 function emptyMeetingOutcome(seed = {}) {
 return {
 id: seed.id || ('mo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 meetingId: seed.meetingId == null ? null : seed.meetingId,
 partnerId: seed.partnerId == null ? null : Number(seed.partnerId),
 date: seed.date || '',
 format: seed.format === 'online' || seed.format === 'in_person' ? seed.format : (seed.format || ''),
 summary: String(seed.summary || '').slice(0, 2000),
 topics: String(seed.topics || '').slice(0, 2000),
 decisions: String(seed.decisions || '').slice(0, 2000),
 interest: PARTNER_INTEREST.includes(seed.interest) ? seed.interest : 'unknown',
 nextSteps: String(seed.nextSteps || '').slice(0, 1000),
 movedTo: typeof seed.movedTo === 'string' ? seed.movedTo : '', // the meeting note it became
 createdAt: seed.createdAt || new Date().toISOString(),
 updatedAt: seed.updatedAt || null
 };
 }

 function emptyPartnerFollowUp(seed = {}) {
 return {
 outcomes: Array.isArray(seed.outcomes) ? seed.outcomes.map(emptyMeetingOutcome) : [],
 negotiation: emptyNegotiation(seed.negotiation || {}),
 partnershipStatus: PARTNERSHIP_PIPELINE.includes(seed.partnershipStatus) ? seed.partnershipStatus : 'initial_discussion',
 statusChangedAt: seed.statusChangedAt || null,
 statusNote: String(seed.statusNote || '').slice(0, 500),
 statusHistory: Array.isArray(seed.statusHistory) ? seed.statusHistory.slice(-30) : []
 };
 }

 function partnerFollowUpFor(c, partnerId) {
 ensureCaseShape(c);
 const id = Number(partnerId);
 if (!c.partnerFollowUp[id]) {
 c.partnerFollowUp[id] = emptyPartnerFollowUp();
 return c.partnerFollowUp[id];
 }
 // Normalize in place so callers keep a stable object reference
 const cur = c.partnerFollowUp[id];
 if (!Array.isArray(cur.outcomes)) cur.outcomes = [];
 else cur.outcomes = cur.outcomes.map(emptyMeetingOutcome);
 cur.negotiation = emptyNegotiation(cur.negotiation || {});
 if (!PARTNERSHIP_PIPELINE.includes(cur.partnershipStatus)) cur.partnershipStatus = 'initial_discussion';
 if (cur.statusNote == null) cur.statusNote = '';
 if (!Array.isArray(cur.statusHistory)) cur.statusHistory = [];
 return cur;
 }

 function setNegotiationField(c, partnerId, field, value, status) {
 if (!NEGOTIATION_FIELDS.includes(field)) return null;
 const pf = partnerFollowUpFor(c, partnerId);
 const term = pf.negotiation.fields[field] || emptyNegotiationTerm();
 const nextVal = value == null ? term.value : String(value).slice(0, 500);
 const nextStatus = NEGOTIATION_TERM_STATUSES.includes(status) ? status : term.status;
 if (term.value !== nextVal || term.status !== nextStatus) {
 term.history = term.history || [];
 term.history.push({
 value: term.value,
 status: term.status,
 at: new Date().toISOString()
 });
 if (term.history.length > 20) term.history = term.history.slice(-20);
 }
 term.value = nextVal;
 term.status = nextStatus;
 pf.negotiation.fields[field] = term;
 pf.negotiation.updatedAt = new Date().toISOString();
 // Never auto-promote partnership to signed from agreed terms
 return term;
 }

 function setPartnershipStatus(c, partnerId, status, note) {
 if (!PARTNERSHIP_PIPELINE.includes(status)) return null;
 const pf = partnerFollowUpFor(c, partnerId);
 if (pf.partnershipStatus !== status) {
 pf.statusHistory = pf.statusHistory || [];
 pf.statusHistory.push({
 status: pf.partnershipStatus,
 at: pf.statusChangedAt || new Date().toISOString(),
 note: pf.statusNote || ''
 });
 if (pf.statusHistory.length > 30) pf.statusHistory = pf.statusHistory.slice(-30);
 pf.partnershipStatus = status;
 pf.statusChangedAt = new Date().toISOString();
 }
 if (note != null) pf.statusNote = String(note).slice(0, 500);
 return pf;
 }

 /* ——— Run the partnership (journey step 9): after an agreement is signed ——— */

 /** Demo plans. Nothing is charged: the plan only decides which banner a page shows. */
 const DEMO_PLANS = ['free', 'pass', 'annual', 'pro', 'intel'];
 function normalizeDemoPlan(v) {
 return DEMO_PLANS.includes(v) ? v : 'free';
 }
 /** Shared Workspace full run belongs to Partnership Annual and Pro (soft paywall, demo only). */
 function planIncludesRun(plan) {
 const p = normalizeDemoPlan(plan);
 return p === 'annual' || p === 'pro';
 }

 const RUN_ACTIVE_STATUSES = ['agreement_signed', 'partnership_active'];
 const RUN_MILESTONES = ['samples', 'trial_order', 'first_shipment', 'quality_review', 'reorder', 'yearly_review'];
 const RUN_MILESTONE_STATUSES = ['not_started', 'in_progress', 'done'];
 const SHIPMENT_ITEM_STATUSES = ['open', 'done', 'na'];
 const SHIPMENT_QUESTION_ANSWERS = ['unsure', 'yes', 'no'];
 /** Days without a recorded contact before the partnership needs attention. */
 const RUN_CONTACT_GAP_DAYS = 45;
 /** Last day on which Indonesian goods can clear EU customs under GSP: the day before
 * trade-data.js CEPA.gspTransition.indonesiaLeavesGsp (Reg. (EU) 2025/1951). */
 function gspLastClearanceDay() {
 const td = tradeDataApi();
 const leaves = td && td.CEPA && td.CEPA.gspTransition && isoDay(td.CEPA.gspTransition.indonesiaLeavesGsp);
 if (!leaves) return '';
 const d = new Date(Date.parse(leaves + 'T00:00:00Z') - 86400000);
 return d.toISOString().slice(0, 10);
 }

 function cepaInForce() {
 const td = tradeDataApi();
 return !!(td && td.CEPA && td.CEPA.entryIntoForce && td.CEPA.entryIntoForce.status === 'in_force');
 }

 function localDay(d = new Date()) {
 return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
 }

 /** Source link for a checklist item: an OFFICIAL portal, or the source of a trade-data.js requirement. */
 function runSource(officialKey, requirementId) {
 const td = tradeDataApi();
 if (requirementId && td && Array.isArray(td.REQUIREMENTS)) {
 const r = td.REQUIREMENTS.find(x => x.id === requirementId);
 if (r && r.sourceUrl) return { name: r.verificationSource || r.name, url: r.sourceUrl };
 }
 const o = td && td.OFFICIAL && td.OFFICIAL[officialKey];
 return o ? { name: o.name, url: o.url } : null;
 }

 function isoDay(v) {
 const s = String(v || '').slice(0, 10);
 return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
 }

 function daysBetweenIsoDays(fromIso, toIso) {
 const a = Date.parse(fromIso + 'T00:00:00Z');
 const b = Date.parse(toIso + 'T00:00:00Z');
 if (Number.isNaN(a) || Number.isNaN(b)) return null;
 return Math.round((b - a) / 86400000);
 }

 function normalizeShipment(seed = {}) {
 const items = {};
 const src = seed.items && typeof seed.items === 'object' ? seed.items : {};
 Object.keys(src).forEach(k => {
 const v = src[k];
 if (SHIPMENT_ITEM_STATUSES.includes(v) || SHIPMENT_QUESTION_ANSWERS.includes(v)) items[k] = v;
 });
 // Ids are written into onclick attributes: accept only the generated format.
 const validId = typeof seed.id === 'string' && /^sh-[a-z0-9]{3,20}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('sh-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 ref: String(seed.ref || '').slice(0, 60),
 orderId: typeof seed.orderId === 'string' && PO_ID.test(seed.orderId) ? seed.orderId : '',
 shipDate: isoDay(seed.shipDate),
 clearanceDate: isoDay(seed.clearanceDate),
 items,
 createdAt: seed.createdAt || new Date().toISOString()
 };
 }

 const RUN_MEMBER_ROLES = ['manager', 'member'];
 const RUN_MEMBER_SIDES = ['us', 'partner'];
 const RUN_MEMBER_LANGS = ['en', 'de', 'id'];
 const RUN_MEMBER_PRES = ['de_compact', 'id_guided'];
 const CULTURE_DIMS = ['communication', 'decision', 'negotiation', 'meeting', 'formality', 'planning'];
 const CULTURE_OPTIONS = {
 communication: ['direct', 'diplomatic'],
 decision: ['individual', 'collective'],
 negotiation: ['task_first', 'relationship_first'],
 meeting: ['structured', 'flexible'],
 formality: ['low', 'moderate', 'high'],
 planning: ['deadline', 'context']
 };
 const CULTURE_CONFLICT_TEMPLATES = ['communication', 'decision', 'deadline', 'formality'];
 const CULTURE_CONFLICT_STATUSES = ['open', 'guided', 'mediated', 'closed'];
 const CULTURE_CONFLICTS_MAX = 20;
 const RUN_ACTIVITY_ACTIONS = ['invited', 'joined', 'role_changed', 'note_private', 'milestone_confirmed', 'task_created', 'task_assigned', 'task_moved', 'task_approved', 'subtask_done', 'profile_updated', 'conflict_logged', 'channel_message', 'message_task', 'library_uploaded', 'library_reviewed', 'order_created', 'order_advanced', 'order_anyway', 'order_issue', 'agreement_approved', 'agreement_signed'];
 const LIBRARY_FOLDERS = ['technical', 'certificates', 'commercial', 'contracts', 'orders', 'meetings'];
 const LIBRARY_STATUSES = ['draft', 'available', 'under_review', 'approved', 'awaiting_expert'];
 const LIBRARY_VIS = ['shared', 'private'];
 const LIBRARY_DOCS_MAX = 80;
 const LIBRARY_QUOTA_BYTES = 5 * 1024 * 1024 * 1024;
 const PO_STATUSES = ['awaiting_confirmation', 'in_preparation', 'in_transit', 'delivered', 'cancelled'];
 const PO_STAGES = ['confirmed', 'preparation', 'quality', 'documentation', 'ready', 'transit', 'customs', 'delivered'];
 const PO_PRODUCTS = ['brake_pads', 'oil_filters', 'air_filters', 'shock_absorbers'];
 const PO_PRODUCT_FAMILY = { brake_pads: 'braking', oil_filters: 'filtration', air_filters: 'filtration', shock_absorbers: 'suspension' };
 const PO_ID = /^po-[a-z0-9-]{2,28}$/;
 const PO_MAX = 40;
 const PO_GOODS_CHECK = ['', 'ok', 'problem'];
 const PO_PAPER_KEY = /^((doc|ship):[a-z0-9_]{2,30}|goods)$/;
 const ORDER_ISSUE_TYPES = ['product_damage', 'missing_docs', 'delay', 'quantity', 'other'];
 const ORDER_ISSUE_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
 const OPS_AGREEMENT_STATUSES = ['draft', 'partner_review', 'negotiation', 'expert_consultation', 'management_approval', 'signed', 'active'];
 const OPS_AGREEMENTS_MAX = 20;
 const RUN_ACTIVITY_MAX = 80;
 const RUN_MEMBERS_MAX = 24;
 const BOARD_STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done'];
 const BOARD_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
 const BOARD_CATEGORIES = ['technical', 'commercial', 'logistics', 'compliance', 'cultural', 'general'];
 const BOARD_TASKS_MAX = 200;
 const CHANNEL_IDS = ['general', 'technical', 'commercial', 'logistics', 'compliance'];
 const CHANNEL_MSG_MAX = 400;
 const CHANNEL_LANGS = ['en', 'de', 'id'];

 function emptyCulturalProfile() {
 const profile = {};
 CULTURE_DIMS.forEach(dim => { profile[dim] = ''; });
 return profile;
 }

 function normalizeCulturalProfile(seed = {}) {
 const src = seed && typeof seed === 'object' ? seed : {};
 const profile = emptyCulturalProfile();
 CULTURE_DIMS.forEach(dim => {
 const opts = CULTURE_OPTIONS[dim] || [];
 if (opts.includes(src[dim])) profile[dim] = src[dim];
 });
 return profile;
 }

 function culturalProfileComplete(profile) {
 const p = normalizeCulturalProfile(profile);
 return CULTURE_DIMS.every(dim => !!p[dim]);
 }

 /** Recommendation key when two profiles differ on a dimension (i18n: ci_rec_<dim>). */
 function cultureRecKey(dim) {
 return CULTURE_DIMS.includes(dim) ? ('ci_rec_' + dim) : '';
 }

 function compareCulturalProfiles(a, b) {
 const left = normalizeCulturalProfile(a);
 const right = normalizeCulturalProfile(b);
 return CULTURE_DIMS.map(dim => {
 const same = !!(left[dim] && right[dim] && left[dim] === right[dim]);
 const bothSet = !!(left[dim] && right[dim]);
 return {
 dim,
 left: left[dim],
 right: right[dim],
 same: bothSet ? same : null,
 recKey: bothSet && !same ? cultureRecKey(dim) : ''
 };
 });
 }

 function normalizeCultureConflict(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 const validId = typeof seed.id === 'string' && /^cc-[a-z0-9-]{2,24}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('cc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 template: CULTURE_CONFLICT_TEMPLATES.includes(seed.template) ? seed.template : 'communication',
 note: String(seed.note || '').slice(0, 800),
 status: CULTURE_CONFLICT_STATUSES.includes(seed.status) ? seed.status : 'open',
 createdBy: typeof seed.createdBy === 'string' ? seed.createdBy.slice(0, 40) : '',
 createdAt: seed.createdAt || new Date().toISOString()
 };
 }

 function normalizeRunMember(seed = {}) {
 const validId = typeof seed.id === 'string' && /^tm-[a-z0-9]{3,20}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('tm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 name: String(seed.name || '').slice(0, 80),
 companySide: RUN_MEMBER_SIDES.includes(seed.companySide) ? seed.companySide : 'us',
 department: String(seed.department || '').slice(0, 60),
 role: RUN_MEMBER_ROLES.includes(seed.role) ? seed.role : 'member',
 lang: RUN_MEMBER_LANGS.includes(seed.lang) ? seed.lang : 'en',
 presentation: RUN_MEMBER_PRES.includes(seed.presentation) ? seed.presentation : 'de_compact',
 culturalProfile: normalizeCulturalProfile(seed.culturalProfile)
 };
 }

 function normalizeRunActivity(seed = {}) {
 const validId = typeof seed.id === 'string' && /^ac-[a-z0-9]{3,20}$/.test(seed.id);
 const at = String(seed.at || '');
 return {
 id: validId ? seed.id : ('ac-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 at: /^\d{4}-\d{2}-\d{2}T/.test(at) ? at : (isoDay(seed.at) ? isoDay(seed.at) + 'T09:00:00.000Z' : new Date().toISOString()),
 memberId: typeof seed.memberId === 'string' ? seed.memberId.slice(0, 40) : '',
 action: RUN_ACTIVITY_ACTIONS.includes(seed.action) ? seed.action : 'joined',
 targetName: String(seed.targetName || '').slice(0, 80),
 visibility: seed.visibility === 'us' || seed.visibility === 'partner' ? seed.visibility : 'shared'
 };
 }

 function emptyPartnerRun(seed = {}) {
 const milestones = {};
 const src = seed.milestones && typeof seed.milestones === 'object' ? seed.milestones : {};
 RUN_MILESTONES.forEach(id => {
 const m = src[id] || {};
 milestones[id] = {
 status: RUN_MILESTONE_STATUSES.includes(m.status) ? m.status : 'not_started',
 date: isoDay(m.date),
 note: String(m.note || '').slice(0, 500)
 };
 });
 const documents = {};
 const srcDocs = seed.documents && typeof seed.documents === 'object' ? seed.documents : {};
 Object.keys(srcDocs).forEach(k => {
 if (/^[a-z_]{2,20}$/.test(k)) documents[k] = normalizeRunDocument(srcDocs[k]);
 });
 const members = Array.isArray(seed.members)
 ? seed.members.slice(0, RUN_MEMBERS_MAX).map(normalizeRunMember).filter(m => m.name)
 : [];
 const activityLog = Array.isArray(seed.activityLog)
 ? seed.activityLog.slice(-RUN_ACTIVITY_MAX).map(normalizeRunActivity)
 : [];
 const actingRaw = seed.actingMemberId;
 const actingMemberId = typeof actingRaw === 'string' && members.some(m => m.id === actingRaw) ? actingRaw : (members[0] ? members[0].id : '');
 const run = {
 milestones,
 shipments: Array.isArray(seed.shipments) ? seed.shipments.slice(0, 50).map(normalizeShipment) : [],
 lastContactAt: isoDay(seed.lastContactAt),
 documents,
 quality: [...(Array.isArray(seed.orderIssues) ? seed.orderIssues.filter(Boolean).map(qualityFromOrderIssue) : []),
 ...(Array.isArray(seed.quality) ? seed.quality.map(normalizeQualityEntry) : [])].slice(0, 140),
 notes: Array.isArray(seed.notes) ? seed.notes.slice(0, 200).map(normalizeMeetingNote) : [],
 reminderChannel: REMINDER_CHANNELS.includes(seed.reminderChannel) ? seed.reminderChannel : '',
 files: Array.isArray(seed.files) ? seed.files.map(normalizeRunFile).filter(Boolean).slice(0, RUN_FILES_MAX) : [],
 fileLog: Array.isArray(seed.fileLog) ? seed.fileLog.map(normalizeFileLogEntry).filter(Boolean).slice(-RUN_FILE_LOG_MAX) : [],
 members,
 activityLog,
 actingMemberId,
 boardTasks: Array.isArray(seed.boardTasks)
 ? seed.boardTasks.slice(0, BOARD_TASKS_MAX).map(normalizeBoardTask).filter(Boolean)
 : [],
 cultureConflicts: Array.isArray(seed.cultureConflicts)
 ? seed.cultureConflicts.slice(-CULTURE_CONFLICTS_MAX).map(normalizeCultureConflict).filter(Boolean)
 : [],
 channelMessages: Array.isArray(seed.channelMessages)
 ? seed.channelMessages.slice(-CHANNEL_MSG_MAX).map(normalizeChannelMessage).filter(Boolean)
 : [],
 channelReadAt: seed.channelReadAt && typeof seed.channelReadAt === 'object' ? { ...seed.channelReadAt } : {},
 libraryDocs: Array.isArray(seed.libraryDocs)
 ? seed.libraryDocs.slice(0, LIBRARY_DOCS_MAX).map(normalizeLibraryDoc).filter(Boolean)
 : [],
 purchaseOrders: Array.isArray(seed.purchaseOrders)
 ? seed.purchaseOrders.slice(0, PO_MAX).map(normalizePurchaseOrder).filter(Boolean)
 : [],
 opsAgreements: Array.isArray(seed.opsAgreements)
 ? seed.opsAgreements.slice(0, OPS_AGREEMENTS_MAX).map(normalizeOpsAgreement).filter(Boolean)
 : []
 };
 return linkOrderShipments(run);
 }

 function isChannelId(id) {
 const s = String(id || '');
 return CHANNEL_IDS.includes(s) || /^dm-tm-[a-z0-9-]{2,24}$/.test(s);
 }

 function normalizeChannelTranslation(seed) {
 if (!seed || typeof seed !== 'object') return {};
 const out = {};
 CHANNEL_LANGS.forEach(lang => {
 if (typeof seed[lang] === 'string' && seed[lang]) out[lang] = String(seed[lang]).slice(0, 1000);
 });
 return out;
 }

 function normalizeChannelMessage(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 if (!isChannelId(seed.channelId)) return null;
 const validId = typeof seed.id === 'string' && /^cm-[a-z0-9-]{2,28}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('cm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 channelId: String(seed.channelId),
 memberId: typeof seed.memberId === 'string' ? seed.memberId.slice(0, 40) : '',
 side: seed.side === 'us' || seed.side === 'partner' ? seed.side : '', // first-contact messages name a company, not a person
 text: String(seed.text || '').slice(0, 4000),
 lang: CHANNEL_LANGS.includes(seed.lang) ? seed.lang : (seed.side ? '' : 'en'),
 at: /^\d{4}-\d{2}-\d{2}T/.test(String(seed.at || '')) ? seed.at : (isoDay(seed.at) ? isoDay(seed.at) + 'T09:00:00.000Z' : new Date().toISOString()),
 translation: normalizeChannelTranslation(seed.translation),
 docRef: seed.docRef ? String(seed.docRef).slice(0, 120) : '',
 taskId: typeof seed.taskId === 'string' ? seed.taskId.slice(0, 40) : '',
 replyTo: typeof seed.replyTo === 'string' ? seed.replyTo.slice(0, 40) : ''
 };
 }

 function normalizeBoardSubtask(seed = {}) {
 const validId = typeof seed.id === 'string' && /^bs-[a-z0-9-]{2,24}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('bs-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 text: String(seed.text || '').slice(0, 200),
 done: !!seed.done
 };
 }

 function normalizeBoardComment(seed = {}) {
 const validId = typeof seed.id === 'string' && /^bc-[a-z0-9-]{2,24}$/.test(seed.id);
 const at = String(seed.at || '');
 return {
 id: validId ? seed.id : ('bc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 memberId: typeof seed.memberId === 'string' ? seed.memberId.slice(0, 40) : '',
 text: String(seed.text || '').slice(0, 500),
 at: /^\d{4}-\d{2}-\d{2}T/.test(at) ? at : (isoDay(seed.at) ? isoDay(seed.at) + 'T09:00:00.000Z' : new Date().toISOString())
 };
 }

 function normalizeBoardTask(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 const validId = typeof seed.id === 'string' && /^bt-[a-z0-9-]{3,28}$/.test(seed.id);
 const assignees = Array.isArray(seed.assigneeIds)
 ? seed.assigneeIds.filter(id => typeof id === 'string').map(id => id.slice(0, 40)).slice(0, 8)
 : (seed.assigneeId ? [String(seed.assigneeId).slice(0, 40)] : []);
 return {
 id: validId ? seed.id : ('bt-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 title: String(seed.title || '').slice(0, 160),
 description: String(seed.description || '').slice(0, 2000),
 category: BOARD_CATEGORIES.includes(seed.category) ? seed.category : 'general',
 status: BOARD_STATUSES.includes(seed.status) ? seed.status : 'todo',
 priority: BOARD_PRIORITIES.includes(seed.priority) ? seed.priority : 'medium',
 assigneeIds: assignees,
 companySide: RUN_MEMBER_SIDES.includes(seed.companySide) || seed.companySide === 'both' ? seed.companySide : 'us',
 deadline: isoDay(seed.deadline),
 visibility: seed.visibility === 'private' ? 'private' : 'shared',
 approvalRequired: !!seed.approvalRequired,
 approverId: typeof seed.approverId === 'string' ? seed.approverId.slice(0, 40) : '',
 approved: !!seed.approved,
 subtasks: Array.isArray(seed.subtasks) ? seed.subtasks.slice(0, 20).map(normalizeBoardSubtask).filter(s => s.text) : [],
 comments: Array.isArray(seed.comments) ? seed.comments.slice(0, 40).map(normalizeBoardComment).filter(c => c.text) : [],
 attachmentRefs: Array.isArray(seed.attachmentRefs)
 ? seed.attachmentRefs.slice(0, 10).map(a => ({
 label: String(a.label || a.name || '').slice(0, 120),
 status: ['available', 'review', 'missing'].includes(a.status) ? a.status : 'available'
 })).filter(a => a.label)
 : [],
 followUpTaskId: typeof seed.followUpTaskId === 'string' ? seed.followUpTaskId.slice(0, 40) : '',
 itemId: typeof seed.itemId === 'string' ? seed.itemId.slice(0, 80) : '', // Readiness question this task is about
 createdBy: typeof seed.createdBy === 'string' ? seed.createdBy.slice(0, 40) : '',
 createdAt: seed.createdAt || new Date().toISOString(),
 updatedAt: seed.updatedAt || null
 };
 }

 function boardTasksFor(c, partnerId) {
 return partnerRunFor(c, partnerId).boardTasks;
 }

 function findBoardTask(c, partnerId, taskId) {
 return boardTasksFor(c, partnerId).find(t => t.id === taskId) || null;
 }

 function addBoardTask(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.boardTasks.length >= BOARD_TASKS_MAX) return null;
 const task = normalizeBoardTask(seed);
 if (!task || !task.title) return null;
 run.boardTasks.unshift(task);
 return task;
 }

 function updateBoardTask(c, partnerId, taskId, patch = {}) {
 const task = findBoardTask(c, partnerId, taskId);
 if (!task || !patch || typeof patch !== 'object') return null;
 Object.keys(patch).forEach(key => {
 if (key === 'id' || key === 'createdAt' || key === 'createdBy') return;
 if (key === 'title') task.title = String(patch.title || '').slice(0, 160);
 else if (key === 'description') task.description = String(patch.description || '').slice(0, 2000);
 else if (key === 'category' && BOARD_CATEGORIES.includes(patch.category)) task.category = patch.category;
 else if (key === 'status' && BOARD_STATUSES.includes(patch.status)) task.status = patch.status;
 else if (key === 'priority' && BOARD_PRIORITIES.includes(patch.priority)) task.priority = patch.priority;
 else if (key === 'assigneeIds' && Array.isArray(patch.assigneeIds)) {
 task.assigneeIds = patch.assigneeIds.filter(id => typeof id === 'string').map(id => id.slice(0, 40)).slice(0, 8);
 } else if (key === 'companySide' && (RUN_MEMBER_SIDES.includes(patch.companySide) || patch.companySide === 'both')) {
 task.companySide = patch.companySide;
 } else if (key === 'deadline') task.deadline = isoDay(patch.deadline);
 else if (key === 'visibility') task.visibility = patch.visibility === 'private' ? 'private' : 'shared';
 else if (key === 'approvalRequired') task.approvalRequired = !!patch.approvalRequired;
 else if (key === 'approverId') task.approverId = typeof patch.approverId === 'string' ? patch.approverId.slice(0, 40) : '';
 else if (key === 'approved') task.approved = !!patch.approved;
 else if (key === 'subtasks' && Array.isArray(patch.subtasks)) {
 task.subtasks = patch.subtasks.slice(0, 20).map(normalizeBoardSubtask).filter(s => s.text);
 } else if (key === 'comments' && Array.isArray(patch.comments)) {
 task.comments = patch.comments.slice(0, 40).map(normalizeBoardComment).filter(x => x.text);
 } else if (key === 'attachmentRefs' && Array.isArray(patch.attachmentRefs)) {
 task.attachmentRefs = patch.attachmentRefs.slice(0, 10).map(a => ({
 label: String(a.label || a.name || '').slice(0, 120),
 status: ['available', 'review', 'missing'].includes(a.status) ? a.status : 'available'
 })).filter(a => a.label);
 }
 });
 task.updatedAt = new Date().toISOString();
 return task;
 }

 function setBoardTaskStatus(c, partnerId, taskId, status) {
 if (!BOARD_STATUSES.includes(status)) return null;
 const patch = { status };
 if (status === 'done') patch.approved = true;
 else if (status !== 'review') patch.approved = false;
 return updateBoardTask(c, partnerId, taskId, patch);
 }

 function toggleBoardSubtask(c, partnerId, taskId, subtaskId) {
 const task = findBoardTask(c, partnerId, taskId);
 if (!task) return null;
 const sub = task.subtasks.find(s => s.id === subtaskId);
 if (!sub) return null;
 sub.done = !sub.done;
 task.updatedAt = new Date().toISOString();
 return task;
 }

 function addBoardComment(c, partnerId, taskId, memberId, text) {
 const task = findBoardTask(c, partnerId, taskId);
 if (!task) return null;
 const comment = normalizeBoardComment({ memberId, text, at: new Date().toISOString() });
 if (!comment.text) return null;
 task.comments.push(comment);
 task.updatedAt = new Date().toISOString();
 return comment;
 }

 function approveBoardTask(c, partnerId, taskId, actorId) {
 const task = findBoardTask(c, partnerId, taskId);
 if (!task || !task.approvalRequired) return null;
 if (task.approverId && actorId && task.approverId !== actorId) return null;
 task.approved = true;
 task.status = 'done';
 task.updatedAt = new Date().toISOString();
 return task;
 }

 function boardTaskStats(c, partnerId, today) {
 const day = isoDay(today) || localDay();
 const tasks = boardTasksVisible(c, partnerId, actingMember(c, partnerId));
 const count = status => tasks.filter(t => t.status === status).length;
 const overdue = tasks.filter(t => t.deadline && t.deadline < day && t.status !== 'done').length;
 return {
 total: tasks.length,
 completed: count('done'),
 inProgress: count('in_progress'),
 review: count('review'),
 overdue,
 backlog: count('backlog'),
 todo: count('todo')
 };
 }

 /** Tasks visible to the acting member (shared + own company's private). */
 function boardTasksVisible(c, partnerId, member) {
 const side = member && member.companySide === 'partner' ? 'partner' : 'us';
 return boardTasksFor(c, partnerId).filter(t => {
 if (t.visibility !== 'private') return true;
 return t.companySide === side || t.companySide === 'both';
 });
 }

 function boardDeadlines(c, partnerId, member, today) {
 const day = isoDay(today) || localDay();
 return boardTasksVisible(c, partnerId, member)
 .filter(t => t.deadline && t.status !== 'done')
 .slice()
 .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))
 .map(t => ({
 id: t.id,
 title: t.title,
 deadline: t.deadline,
 status: t.status,
 priority: t.priority,
 overdue: t.deadline < day,
 assigneeIds: t.assigneeIds.slice()
 }));
 }

 /** Seed a Trello-style board for the demo partnership (brake pads, filters, suspension). */
 function seedDemoBoardTasks(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.boardTasks.some(t => /^bt-demo/.test(t.id))) return run.boardTasks;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const mk = (id, title, status, extra = {}) => normalizeBoardTask({
 id: 'bt-demo-' + id,
 title,
 status,
 createdBy: 'tm-markus',
 createdAt: at(-5) + 'T09:00:00.000Z',
 ...extra
 });
 const tasks = [
 mk('1', 'Prepare second order', 'backlog', { category: 'commercial', priority: 'medium', companySide: 'us', assigneeIds: ['tm-markus'], deadline: at(21) }),
 mk('2', 'Review packaging alternatives', 'backlog', { category: 'logistics', priority: 'low', companySide: 'us', assigneeIds: ['tm-thomas'], deadline: at(18) }),
 mk('3', 'Investigate suspension products', 'backlog', { category: 'technical', priority: 'medium', companySide: 'both', assigneeIds: ['tm-anna', 'tm-siti'], deadline: at(28) }),
 mk('4', 'Prepare 500 brake-pad samples', 'todo', {
 category: 'technical', priority: 'high', companySide: 'us', assigneeIds: ['tm-anna', 'tm-thomas'], deadline: at(6),
 approvalRequired: true, approverId: 'tm-markus',
 description: 'Prepare samples for the Indonesian distributor\'s initial product evaluation.',
 subtasks: [
 { id: 'bs-d1', text: 'Confirm product specifications', done: true },
 { id: 'bs-d2', text: 'Prepare 500 samples', done: false },
 { id: 'bs-d3', text: 'Perform quality inspection', done: false },
 { id: 'bs-d4', text: 'Prepare packaging', done: false },
 { id: 'bs-d5', text: 'Upload product documentation', done: false }
 ],
 comments: [
 { id: 'bc-d1', memberId: 'tm-anna', text: 'Product specifications have been confirmed.', at: at(-2) + 'T10:00:00.000Z' },
 { id: 'bc-d2', memberId: 'tm-siti', text: 'Please include the technical documentation with the samples.', at: at(-1) + 'T04:30:00.000Z' },
 { id: 'bc-d3', memberId: 'tm-thomas', text: 'Packaging should be ready by Thursday.', at: at(-1) + 'T14:00:00.000Z' }
 ],
 attachmentRefs: [
 { label: 'Brake-pad specifications.pdf', status: 'available' },
 { label: 'Product certificate.pdf', status: 'review' },
 { label: 'Packaging requirements.pdf', status: 'available' }
 ]
 }),
 mk('5', 'Confirm delivery date', 'todo', { category: 'logistics', priority: 'medium', companySide: 'us', assigneeIds: ['tm-thomas'], deadline: at(9) }),
 mk('6', 'Schedule follow-up meeting', 'todo', { category: 'general', priority: 'medium', companySide: 'both', assigneeIds: ['tm-markus', 'tm-budi'], deadline: at(12) }),
 mk('7', 'Verify import requirements', 'in_progress', { category: 'compliance', priority: 'high', companySide: 'partner', assigneeIds: ['tm-siti'], deadline: at(7), approvalRequired: true, approverId: 'tm-budi', description: 'Verify brake-pad import documentation for Indonesia.' }),
 mk('8', 'Prepare packaging', 'in_progress', { category: 'logistics', priority: 'high', companySide: 'us', assigneeIds: ['tm-thomas'], deadline: at(5) }),
 mk('9', 'Review shipment documents', 'in_progress', { category: 'compliance', priority: 'medium', companySide: 'both', assigneeIds: ['tm-anna', 'tm-andi'], deadline: at(8) }),
 mk('10', 'Verify brake-pad import documentation', 'in_progress', {
 category: 'compliance', priority: 'high', companySide: 'partner', assigneeIds: ['tm-siti'], deadline: at(7),
 approvalRequired: true, approverId: 'tm-budi',
 subtasks: [
 { id: 'bs-d6', text: 'Check HS classification', done: true },
 { id: 'bs-d7', text: 'Confirm SNI applicability', done: true },
 { id: 'bs-d8', text: 'Collect importer registration', done: false },
 { id: 'bs-d9', text: 'File checklist for customs', done: false }
 ],
 attachmentRefs: [{ label: 'Import checklist.pdf', status: 'available' }, { label: 'NIB excerpt.pdf', status: 'review' }],
 comments: [{ id: 'bc-d4', memberId: 'tm-siti', text: 'HS group confirmed for brake pads.', at: at(-1) + 'T03:00:00.000Z' }]
 }),
 mk('11', 'Approve product certificates', 'review', { category: 'compliance', priority: 'high', companySide: 'us', assigneeIds: ['tm-anna'], approvalRequired: true, approverId: 'tm-markus', deadline: at(4) }),
 mk('12', 'Review commercial offer', 'review', { category: 'commercial', priority: 'medium', companySide: 'partner', assigneeIds: ['tm-budi'], approvalRequired: true, approverId: 'tm-markus', deadline: at(10) }),
 mk('13', 'Validate product specifications', 'review', { category: 'technical', priority: 'high', companySide: 'both', assigneeIds: ['tm-siti', 'tm-anna'], approvalRequired: true, approverId: 'tm-budi', deadline: at(3) }),
 mk('14', 'Confirm partnership', 'done', { category: 'general', priority: 'high', companySide: 'both', assigneeIds: ['tm-markus', 'tm-budi'], deadline: at(-12), approved: true }),
 mk('15', 'Complete business visit', 'done', { category: 'cultural', priority: 'medium', companySide: 'us', assigneeIds: ['tm-markus'], deadline: at(-20), approved: true }),
 mk('16', 'Exchange company profiles', 'done', { category: 'general', priority: 'low', companySide: 'both', assigneeIds: ['tm-anna', 'tm-siti'], deadline: at(-25), approved: true }),
 mk('17', 'Oil-filter packaging artwork', 'done', { category: 'technical', priority: 'medium', companySide: 'us', assigneeIds: ['tm-anna'], deadline: at(-8), approved: true }),
 mk('18', 'Shock-absorber freight quote', 'todo', { category: 'logistics', priority: 'urgent', companySide: 'us', assigneeIds: ['tm-thomas'], deadline: at(-1) })
 ].filter(Boolean);
 run.boardTasks = [...tasks, ...run.boardTasks];
 return run.boardTasks;
 }

 function partnerRunFor(c, partnerId) {
 ensureCaseShape(c);
 if (!c.partnerRun || typeof c.partnerRun !== 'object') c.partnerRun = {};
 const id = Number(partnerId);
 c.partnerRun[id] = emptyPartnerRun(c.partnerRun[id] || {});
 return c.partnerRun[id];
 }

 /* ——— Protected documents (step 9): status, sharing and activity log ———
 * Only facts about a file are kept here: type, format, size, sharing. The file itself, its name and its
 * key never reach the case (documents.js keeps them in memory). Identity, travel and bank documents have
 * no type on purpose, so they cannot be added.
 */
 const RUN_FILE_GROUPS = [
 { id: 'company', types: ['nib', 'pi', 'eori', 'rex'] },
 { id: 'quality', types: ['iatf', 'sni_cert', 'test_report', 'supplier_decl'] },
 { id: 'shipment', types: ['invoice', 'packing_list', 'transport_doc', 'customs_decl', 'origin_proof'] },
 { id: 'confidential', types: ['price_list', 'nda', 'contract_draft'] }
 ];
 const RUN_FILE_TYPES = RUN_FILE_GROUPS.flatMap(g => g.types);
 const RUN_FILE_FORMATS = ['pdf', 'jpg', 'png'];
 const RUN_FILE_PURPOSES = ['supplier_check', 'quality', 'shipment', 'contract'];
 const RUN_FILE_ACTORS = ['us', 'partner', 'system'];
 const RUN_FILE_ACTIONS = ['added', 'requested', 'opened', 'shared', 'withdrawn', 'expired', 'deleted', 'session_ended'];
 const RUN_FILE_MAX_BYTES = 5 * 1024 * 1024;
 const RUN_FILE_SHARE_MAX_DAYS = 365;
 const RUN_FILES_MAX = 50;
 const RUN_FILE_LOG_MAX = 300;

 function isoMoment(v) {
 const d = new Date(v || '');
 return Number.isNaN(d.getTime()) ? '' : d.toISOString();
 }

 function normalizeRunFile(seed) {
 if (!seed || typeof seed !== 'object' || !RUN_FILE_TYPES.includes(seed.type)) return null;
 // Ids are written into onclick attributes: accept only the generated format.
 const validId = typeof seed.id === 'string' && /^df-[a-z0-9]{3,20}$/.test(seed.id);
 const sh = seed.share && typeof seed.share === 'object' ? seed.share : null;
 const share = sh && RUN_FILE_PURPOSES.includes(sh.purpose) && isoDay(sh.until) && isoMoment(sh.consentAt)
 ? { purpose: sh.purpose, until: isoDay(sh.until), consentAt: isoMoment(sh.consentAt), withdrawnAt: isoMoment(sh.withdrawnAt), expiryLogged: !!sh.expiryLogged }
 : null;
 return {
 id: validId ? seed.id : ('df-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
 type: seed.type,
 sample: seed.sample === true,
 format: RUN_FILE_FORMATS.includes(seed.format) ? seed.format : 'png',
 size: Math.max(0, Math.min(RUN_FILE_MAX_BYTES, Math.round(Number(seed.size) || 0))),
 addedAt: isoMoment(seed.addedAt) || new Date().toISOString(),
 requested: seed.requested === true,
 share
 };
 }

 function normalizeFileLogEntry(seed) {
 if (!seed || !RUN_FILE_ACTIONS.includes(seed.action) || !RUN_FILE_TYPES.includes(seed.type) || !isoMoment(seed.at)) return null;
 return {
 at: isoMoment(seed.at),
 actor: RUN_FILE_ACTORS.includes(seed.actor) ? seed.actor : 'system',
 action: seed.action,
 type: seed.type,
 purpose: RUN_FILE_PURPOSES.includes(seed.purpose) ? seed.purpose : '',
 until: isoDay(seed.until)
 };
 }

 /** Groups with the types that fit the trade direction (no EORI for imports into Indonesia, no NIB for imports into Germany). */
 function runFileGroups(c, today) {
 const catalog = runDocumentCatalog(c, today).map(d => d.id);
 const directional = ['nib', 'pi', 'eori', 'rex', 'sni_cert'];
 return RUN_FILE_GROUPS.map(g => ({ id: g.id, types: g.types.filter(ty => !directional.includes(ty) || catalog.includes(ty)) }))
 .filter(g => g.types.length);
 }

 /** private | shared | withdrawn | expired. The end date itself is still included. */
 function runFileStatus(file, today) {
 const sh = file && file.share;
 if (!sh) return 'private';
 if (sh.withdrawnAt) return 'withdrawn';
 return sh.until < (isoDay(today) || localDay()) ? 'expired' : 'shared';
 }

 function findRunFile(c, partnerId, fileId) {
 return partnerRunFor(c, partnerId).files.find(f => f.id === fileId) || null;
 }

 function logRunFile(c, partnerId, file, action, extra = {}) {
 const entry = normalizeFileLogEntry({ at: new Date().toISOString(), actor: 'us', ...extra, action, type: file.type });
 const run = partnerRunFor(c, partnerId);
 if (entry) run.fileLog = [...run.fileLog, entry].slice(-RUN_FILE_LOG_MAX);
 return entry;
 }

 /** Every new file starts private, whatever the seed says. */
 function addRunFile(c, partnerId, seed, at) {
 const run = partnerRunFor(c, partnerId);
 const file = normalizeRunFile({ ...seed, addedAt: at || seed.addedAt, share: null });
 if (!file || run.files.length >= RUN_FILES_MAX) return null;
 run.files.unshift(file);
 logRunFile(c, partnerId, file, 'added', at ? { at } : {});
 return file;
 }

 /** Sharing needs a purpose, an end date of today or later (at most one year) and explicit consent. Returns an error code or ''. */
 function shareRunFile(c, partnerId, fileId, input = {}, today, at) {
 const file = findRunFile(c, partnerId, fileId);
 if (!file) return 'missing';
 const day = isoDay(today) || localDay();
 const until = isoDay(input.until);
 if (!RUN_FILE_PURPOSES.includes(input.purpose)) return 'purpose';
 if (!until || until < day || daysBetweenIsoDays(day, until) > RUN_FILE_SHARE_MAX_DAYS) return 'until';
 if (input.consent !== true) return 'consent';
 file.share = { purpose: input.purpose, until, consentAt: at || new Date().toISOString(), withdrawnAt: '', expiryLogged: false };
 logRunFile(c, partnerId, file, 'shared', { purpose: input.purpose, until, ...(at ? { at } : {}) });
 return '';
 }

 function withdrawRunFile(c, partnerId, fileId, today) {
 const file = findRunFile(c, partnerId, fileId);
 if (!file || runFileStatus(file, today) !== 'shared') return false;
 file.share.withdrawnAt = new Date().toISOString();
 logRunFile(c, partnerId, file, 'withdrawn');
 return true;
 }

 function removeRunFile(c, partnerId, fileId) {
 const file = findRunFile(c, partnerId, fileId);
 if (!file) return false;
 logRunFile(c, partnerId, file, 'deleted');
 const run = partnerRunFor(c, partnerId);
 run.files = run.files.filter(f => f.id !== fileId);
 return true;
 }

 /**
 * Brings the list in line with time and memory: logs access that ended, and drops the user's own files whose
 * content is gone after a reload (hasContent answers per id). Returns true when something changed.
 */
 function syncRunFiles(c, partnerId, hasContent, today) {
 const run = partnerRunFor(c, partnerId);
 let changed = false;
 run.files.forEach(f => {
 if (runFileStatus(f, today) !== 'expired' || f.share.expiryLogged) return;
 f.share.expiryLogged = true;
 const next = new Date(Date.parse(f.share.until + 'T00:00:00Z') + 86400000).toISOString();
 logRunFile(c, partnerId, f, 'expired', { actor: 'system', at: next });
 changed = true;
 });
 const gone = partnerRunFor(c, partnerId).files.filter(f => !f.sample && !hasContent(f.id));
 gone.forEach(f => logRunFile(c, partnerId, f, 'session_ended', { actor: 'system' }));
 if (gone.length) {
 const cur = partnerRunFor(c, partnerId);
 cur.files = cur.files.filter(f => !gone.some(g => g.id === f.id));
 changed = true;
 }
 return changed;
 }

 /** Newest first. */
 function runFileLog(c, partnerId) {
 return partnerRunFor(c, partnerId).fileLog.map((e, i) => ({ e, i }))
 .sort((a, b) => (a.e.at < b.e.at ? 1 : a.e.at > b.e.at ? -1 : b.i - a.i)).map(x => x.e);
 }

 /** Example company: three sample files, so the whole path (shared, requested, private) is visible. */
 function seedDemoFiles(c, partnerId, today) {
 const day = isoDay(today) || localDay();
 const at = (n, time) => new Date(Date.parse(day + 'T' + time + ':00Z') + n * 86400000).toISOString();
 const until = new Date(Date.parse(day + 'T00:00:00Z') + 78 * 86400000).toISOString().slice(0, 10);
 const cert = addRunFile(c, partnerId, { type: 'iatf', sample: true, format: 'png' }, at(-12, '08:40'));
 shareRunFile(c, partnerId, cert.id, { purpose: 'supplier_check', until, consent: true }, day, at(-12, '08:45'));
 logRunFile(c, partnerId, cert, 'opened', { actor: 'partner', at: at(-9, '03:20') });
 addRunFile(c, partnerId, { type: 'price_list', sample: true, format: 'png' }, at(-5, '09:15'));
 const report = addRunFile(c, partnerId, { type: 'test_report', sample: true, format: 'png', requested: true }, at(-2, '10:05'));
 logRunFile(c, partnerId, report, 'requested', { actor: 'partner', at: at(-3, '04:30') });
 }

 /** True once Follow-up records a signed agreement or an active partnership with this partner. */
 function isRunUnlocked(c, partnerId) {
 if (!c || partnerId == null) return false;
 const pf = c.partnerFollowUp && (c.partnerFollowUp[partnerId] || c.partnerFollowUp[Number(partnerId)]);
 return !!(pf && RUN_ACTIVE_STATUSES.includes(pf.partnershipStatus));
 }

 /** Partner ids whose partnership can be run (agreement signed or active). */
 function runPartnerIds(c) {
 if (!c || !c.partnerFollowUp) return [];
 return Object.keys(c.partnerFollowUp)
 .filter(id => isRunUnlocked(c, id))
 .map(Number)
 .filter(id => !Number.isNaN(id));
 }

 function setRunMilestone(c, partnerId, milestoneId, field, value) {
 if (!RUN_MILESTONES.includes(milestoneId)) return null;
 const run = partnerRunFor(c, partnerId);
 const m = run.milestones[milestoneId];
 if (field === 'status' && RUN_MILESTONE_STATUSES.includes(value)) m.status = value;
 else if (field === 'date') m.date = isoDay(value);
 else if (field === 'note') m.note = String(value || '').slice(0, 500);
 else return null;
 return m;
 }

 function addRunShipment(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 const n = run.shipments.length + 1;
 const sh = normalizeShipment({ ...seed, ref: seed.ref || ('SH-' + String(n).padStart(3, '0')) });
 run.shipments.push(sh);
 return sh;
 }

 function updateRunShipment(c, partnerId, shipmentId, field, value) {
 const run = partnerRunFor(c, partnerId);
 const sh = run.shipments.find(s => s.id === shipmentId);
 if (!sh) return null;
 if (field === 'ref') sh.ref = String(value || '').slice(0, 60);
 else if (field === 'shipDate' || field === 'clearanceDate') sh[field] = isoDay(value);
 else return null;
 return sh;
 }

 function setShipmentItem(c, partnerId, shipmentId, itemKey, value) {
 const run = partnerRunFor(c, partnerId);
 const sh = run.shipments.find(s => s.id === shipmentId);
 if (!sh) return null;
 const def = shipmentChecklist(c, sh).find(i => i.key === itemKey);
 if (!def || def.kind === 'info') return null;
 const allowed = def.kind === 'question' ? SHIPMENT_QUESTION_ANSWERS : SHIPMENT_ITEM_STATUSES;
 if (!allowed.includes(value)) return null;
 sh.items[itemKey] = value;
 return sh;
 }

 function removeRunShipment(c, partnerId, shipmentId) {
 const run = partnerRunFor(c, partnerId);
 const before = run.shipments.length;
 run.shipments = run.shipments.filter(s => s.id !== shipmentId);
 return run.shipments.length !== before;
 }

 /**
 * Origin rule for goods entering the EU from Indonesia, by expected clearance date.
 * Wording follows trade-data.js (CEPA.gspTransition, CEPA.entryIntoForce) — no duty rates.
 */
 function euOriginRuleFor(clearanceDate) {
 const day = isoDay(clearanceDate);
 const lastGsp = gspLastClearanceDay();
 if (!day || !lastGsp) return 'no_date';
 if (day <= lastGsp) return 'gsp_rex';
 return cepaInForce() ? 'cepa' : 'mfn_until_cepa';
 }

 /**
 * Checklist for one shipment. Depends on where the goods are imported (the case's
 * trade direction) and, for imports into the EU, on the expected clearance date.
 * Each item: { key, kind: 'status' | 'question' | 'info', labelKey, noteKey?, source: { name, url } }.
 * 'info' items explain a rule and need no answer. Returns [] when the direction is unknown.
 */
 function shipmentChecklist(c, shipment) {
 const dest = c ? importDestinationForCase(c) : null;
 if (dest !== 'Indonesia' && dest !== 'Germany') return [];
 const customs = runSource(dest === 'Indonesia' ? 'beacukai' : 'zoll');
 const items = [
 { key: 'invoice', kind: 'status', labelKey: 'prun_item_invoice', source: customs },
 { key: 'packing', kind: 'status', labelKey: 'prun_item_packing', source: customs },
 { key: 'transport', kind: 'status', labelKey: 'prun_item_transport', source: customs }
 ];
 if (dest === 'Indonesia') {
 const inForce = cepaInForce();
 items.push(
 { key: 'btki', kind: 'status', labelKey: 'prun_item_btki', noteKey: 'prun_note_btki', source: runSource('insw') },
 { key: 'importer_licence', kind: 'status', labelKey: 'prun_item_importer_licence', noteKey: 'prun_note_importer_licence', source: runSource('oss') },
 { key: 'lartas', kind: 'status', labelKey: 'prun_item_lartas', noteKey: 'prun_note_lartas', source: runSource('insw') },
 { key: 'sni', kind: 'question', labelKey: 'prun_item_sni', noteKey: 'prun_note_sni', source: runSource('insw') },
 inForce
 ? { key: 'origin_id', kind: 'status', labelKey: 'prun_item_origin_id_cepa', noteKey: 'prun_note_origin_id_cepa', source: runSource('ecCepa') }
 : { key: 'origin_id', kind: 'info', labelKey: 'prun_item_origin_id', noteKey: 'prun_note_origin_id', source: runSource('ecCepa') }
 );
 } else {
 const rule = euOriginRuleFor(shipment && shipment.clearanceDate);
 items.push(
 { key: 'cn', kind: 'status', labelKey: 'prun_item_cn', noteKey: 'prun_note_cn', source: runSource('a2m') },
 { key: 'eori', kind: 'status', labelKey: 'prun_item_eori', noteKey: 'prun_note_eori', source: runSource('zoll', 'de_eori') },
 { key: 'origin_eu', kind: 'status', labelKey: 'prun_item_origin_eu_' + rule, noteKey: 'prun_note_origin_eu_' + rule, source: runSource(rule === 'gsp_rex' ? 'gsp' : 'ecCepa'), rule }
 );
 }
 if (!shipment || !shipment.orderId) return items;
 // Part of an order: the company registrations are checked once, in the document list (first order step).
 return [
 ...items.filter(i => !['importer_licence', 'eori'].includes(i.key)),
 { key: 'export_decl', kind: 'status', labelKey: 'prun_item_export_decl', noteKey: dest === 'Indonesia' ? 'prun_note_export_decl_de' : 'prun_note_export_decl_id', source: runSource(dest === 'Indonesia' ? 'zoll' : 'beacukai') },
 { key: 'import_decl', kind: 'status', labelKey: 'prun_item_import_decl', noteKey: dest === 'Indonesia' ? 'prun_note_import_decl_id' : 'prun_note_import_decl_de', source: customs }
 ];
 }

 /** Open items of a shipment: status items still 'open', questions still 'unsure'. */
 function shipmentOpenItems(c, shipment) {
 return shipmentChecklist(c, shipment).filter(def => {
 if (def.kind === 'info') return false;
 const v = shipment.items[def.key];
 return def.kind === 'question' ? (!v || v === 'unsure') : (!v || v === 'open');
 });
 }

 /** Most recent contact day with a partner: meetings, meeting outcomes, status changes, manual log. */
 function lastRunContact(c, partnerId, meetings = []) {
 const id = Number(partnerId);
 const days = [];
 caseMeetingsList(c, meetings)
 .filter(m => Number(m.companyId) === id && m.status === 'Completed')
 .forEach(m => days.push(isoDay(m.date)));
 const pf = c.partnerFollowUp && c.partnerFollowUp[id];
 if (pf) {
 (pf.outcomes || []).forEach(o => days.push(isoDay(o.date)));
 days.push(isoDay(pf.statusChangedAt));
 }
 const run = c.partnerRun && c.partnerRun[id];
 if (run) days.push(isoDay(run.lastContactAt));
 if (run && Array.isArray(run.notes)) {
 const now = localDay();
 // Only a note with content counts: an empty "Add note" click is not a contact.
 run.notes.forEach(n => { const d = isoDay(n && n.date); if (d && d <= now && (n.agreed || n.next)) days.push(d); });
 }
 return days.filter(Boolean).sort().pop() || '';
 }

 /**
 * Health of a running partnership. status: 'on_track' | 'attention'.
 * reasons: [{ key, vars }] — i18n keys explaining every "attention" in words.
 */
 function partnershipHealth(c, partnerId, meetings = [], today) {
 const day = isoDay(today) || localDay();
 const run = partnerRunFor(c, partnerId);
 const reasons = [];
 const last = lastRunContact(c, partnerId, meetings);
 if (!last) reasons.push({ key: 'prun_reason_no_contact', vars: {} });
 else {
 const gap = daysBetweenIsoDays(last, day);
 if (gap != null && gap > RUN_CONTACT_GAP_DAYS) reasons.push({ key: 'prun_reason_contact_gap', vars: { days: gap } });
 }
 RUN_MILESTONES.forEach(id => {
 const m = run.milestones[id];
 if (m.status !== 'done' && m.date && m.date < day) {
 reasons.push({ key: 'prun_reason_milestone_late', vars: { milestone: id, date: m.date } });
 }
 });
 run.shipments.forEach(sh => {
 const open = shipmentOpenNow(c, partnerId, sh);
 if (open) reasons.push({ key: 'prun_reason_shipment_open', vars: { ref: sh.ref, count: open } });
 });
 runDocumentCatalog(c, day).forEach(d => {
 const doc = normalizeRunDocument(run.documents[d.id] || {});
 if (!runDocumentNeedsAttention(doc, day)) return;
 const pre = d.registration ? 'prun_reason_reg_' : 'prun_reason_doc_';
 if (runDocumentStatus(doc, day) === 'expired') reasons.push({ key: pre + 'expired', vars: { doc: d.id } });
 else reasons.push({ key: pre + 'soon', vars: { doc: d.id, date: doc.expiry } });
 });
 const openQ = run.quality.filter(q => q.status === 'open').length;
 if (openQ) reasons.push({ key: 'prun_reason_quality_open', vars: { count: openQ } });
 const lateSteps = meetingNotesOverdue(run, day).length;
 if (lateSteps) reasons.push({ key: 'prun_reason_note_due', vars: { count: lateSteps } });
 return { status: reasons.length ? 'attention' : 'on_track', reasons, lastContact: last };
 }

 function logRunContact(c, partnerId, day) {
 const run = partnerRunFor(c, partnerId);
 run.lastContactAt = isoDay(day) || localDay();
 return run;
 }

 /* ——— Group A: documents, quality log, calendar alerts, reminders ——— */

 const RUN_DOC_STATUSES = ['missing', 'valid', 'soon', 'expired', 'na'];
 const RUN_DOC_SOON_DAYS = 90;
 const QUALITY_STATUSES = ['open', 'closed'];
 const REMINDER_CHANNELS = ['email', 'whatsapp'];

 function calendarDataApi() {
 return (typeof global !== 'undefined' && global.TBCalendarData)
 ? global.TBCalendarData
 : (typeof window !== 'undefined' ? window.TBCalendarData : null);
 }

 /** True when the case company ships the goods (the goods leave its own country). */
 function caseShipsGoods(c) {
 const dest = importDestinationForCase(c);
 const home = normalizeCorridorCountry(c.originCountry) || (c.role === 'indonesian' ? 'Indonesia' : c.role === 'german' ? 'Germany' : null);
 return !!(dest && home && dest !== home);
 }

 /**
 * Documents worth tracking for this partnership, by import destination.
 * holder: 'importer' or 'supplier'; mapped to 'us' / 'partner' by who ships the goods.
 * requirement: trade-data.js requirement id for the source link, when one exists.
 */
 function runDocumentCatalog(c, today) {
 const dest = c ? importDestinationForCase(c) : null;
 if (dest !== 'Indonesia' && dest !== 'Germany') return [];
 // registration: true — no expiry date in trade-data.js; tracked as a re-check date.
 const docs = dest === 'Indonesia'
 ? [
 { id: 'nib', holder: 'importer', official: 'oss', registration: true },
 { id: 'pi', holder: 'importer', official: 'insw', conditional: true },
 { id: 'sni_cert', holder: 'supplier', official: 'insw', conditional: true }
 ]
 : [
 { id: 'eori', holder: 'importer', official: 'zoll', requirement: 'de_eori', registration: true }
 ];
 // REX only matters while GSP applies to Indonesia (until the day before it leaves the GSP).
 const lastGsp = gspLastClearanceDay();
 if (dest === 'Germany' && lastGsp && (isoDay(today) || localDay()) <= lastGsp) {
 docs.push({ id: 'rex', holder: 'supplier', official: 'gsp', conditional: true, registration: true });
 }
 docs.push({ id: 'iatf', holder: 'supplier', official: null, conditional: true });
 docs.push({ id: 'supplier_decl', holder: 'supplier', official: 'a2m', conditional: true });
 // Travel documents of the own team for visits to the partner. personal: only the earliest end date is stored
 // (no names, no passport numbers), and they are never shared with the partner seat.
 const travelSource = runTravelSource(c);
 docs.push({ id: 'passport', holder: 'traveller', conditional: true, personal: true, travelSource });
 docs.push({ id: 'visa', holder: 'traveller', conditional: true, personal: true, travelSource });
 const weShip = caseShipsGoods(c);
 return docs.map(d => ({
 id: d.id, holder: d.holder, official: d.official || null, requirement: d.requirement, conditional: !!d.conditional,
 registration: !!d.registration,
 personal: !!d.personal,
 owner: d.holder === 'traveller' ? 'us' : (d.holder === 'supplier') === weShip ? 'us' : 'partner',
 labelKey: 'prun_doc_' + d.id,
 noteKey: 'prun_doc_note_' + d.id,
 source: d.travelSource || (d.official || d.requirement ? runSource(d.official, d.requirement) : null)
 }));
 }

 /** Official entry rules for the country the own team travels to (the partner's country). */
 function runTravelSource(c) {
 const home = normalizeCorridorCountry(c && c.originCountry) || (c && c.role === 'indonesian' ? 'Indonesia' : 'Germany');
 return home === 'Indonesia'
 ? { name: 'German Embassy Jakarta — visa guidance', url: 'https://jakarta.diplo.de/' }
 : { name: 'Indonesian immigration (Kemenimipas)', url: 'https://www.imigrasi.go.id/' };
 }

 function normalizeRunDocument(seed = {}) {
 return {
 expiry: isoDay(seed.expiry),
 notNeeded: !!seed.notNeeded
 };
 }

 /** missing | valid | soon | expired | na */
 function runDocumentStatus(doc, today) {
 if (!doc) return 'missing';
 if (doc.notNeeded) return 'na';
 if (!doc.expiry) return 'missing';
 const days = daysBetweenIsoDays(today, doc.expiry);
 if (days == null) return 'missing';
 if (days < 0) return 'expired';
 if (days <= RUN_DOC_SOON_DAYS) return 'soon';
 return 'valid';
 }

 /** Expired, or due within 30 days: the threshold the health check and the tab badge share. */
 function runDocumentNeedsAttention(doc, today) {
 const status = runDocumentStatus(doc, today);
 if (status === 'expired') return true;
 return status === 'soon' && daysBetweenIsoDays(today, doc.expiry) <= 30;
 }

 function setRunDocument(c, partnerId, docId, field, value) {
 if (!runDocumentCatalog(c).some(d => d.id === docId)) return null;
 const run = partnerRunFor(c, partnerId);
 const doc = normalizeRunDocument(run.documents[docId] || {});
 if (field === 'expiry') doc.expiry = isoDay(value);
 else if (field === 'notNeeded') doc.notNeeded = !!value;
 else return null;
 run.documents[docId] = doc;
 return doc;
 }

  /* ——— One document list: every paper has one status ———
   * The same paper is also a Readiness question, a Trade Preparation item, a request, a file and a dated record.
   * Each place keeps its own field; c.docList holds the one status, and syncDocuments copies a change made in
   * any place to all others. Papers of the own company are kept once per case, all others per partner.
   * missing | asked | stated (partner says yes, paper not received) | received | not_needed.
   * "received" is the user's own mark: the app never checks a document.
   */
  const DOC_STATUSES = ['missing', 'asked', 'stated', 'received', 'not_needed'];
  /** Which status wins when places disagree the first time they are read. */
  const DOC_STATUS_RANK = { missing: 0, not_needed: 1, stated: 2, asked: 3, received: 4 };
  const DOC_LIST_GROUPS = ['company', 'product', 'agreement'];
  const DOC_TEST_PREP = { braking: 'a_brake_tests', filtration: 'a_filter_docs', suspension: 'a_suspension_docs' };

  /** The papers that fit the trade direction. owner: us | partner | both. ready / prep / file / dated name the linked places. */
  function documentDefs(c, today) {
    const dest = c ? importDestinationForCase(c) : null;
    if (dest !== 'Indonesia' && dest !== 'Germany') return [];
    const dated = new Map(runDocumentCatalog(c, today).map(d => [d.id, d]));
    const weShip = caseShipsGoods(c);
    const supplier = weShip ? 'us' : 'partner';
    const importer = weShip ? 'partner' : 'us';
    const partnerGerman = (dest === 'Germany') === weShip;
    const toIndonesia = dest === 'Indonesia';
    const families = [...new Set(caseProductEntries(c).map(p => p.family).filter(f => DOC_TEST_PREP[f]))];
    const defs = [];
    const add = (group, id, owner, extra = {}) => defs.push({ id, group, owner, conditional: false, ready: '', prep: [], file: '', ...extra });

    if (toIndonesia || !partnerGerman) add('company', 'nib', toIndonesia ? importer : 'partner', { ready: 'nib_kbli', prep: toIndonesia ? ['id_nib_api'] : [], file: 'nib' });
    if (toIndonesia) {
      add('company', 'api_u', importer, { ready: 'api_u', prep: ['id_api'], requirement: 'id_api' });
      add('company', 'pi', importer, { conditional: true, file: 'pi' });
    }
    if (partnerGerman) {
      add('company', 'handelsregister', 'partner', { ready: 'handelsregister' });
      add('company', 'vat_id', 'partner', { ready: 'vat_id' });
    }
    if (!toIndonesia || partnerGerman) add('company', 'eori', toIndonesia ? 'partner' : importer, { conditional: toIndonesia, ready: 'eori', prep: toIndonesia ? [] : ['de_eori'], file: 'eori', requirement: 'de_eori' });
    if (!partnerGerman && !weShip) add('company', 'export_licence', 'partner', { conditional: true, ready: 'export_licence' });
    if (dated.has('rex')) add('company', 'rex', supplier, { conditional: true, file: 'rex' });

    add('product', 'specs', supplier, { ready: 'product_specs', prep: [...(weShip ? ['a_product_id'] : []), ...(toIndonesia ? ['id_product_specs'] : [])] });
    (families.length ? families : ['other']).forEach(f => add('product', 'test_' + f, supplier, {
      conditional: true, ready: 'inspection_reports', prep: DOC_TEST_PREP[f] ? [DOC_TEST_PREP[f]] : [], file: f === 'braking' ? 'test_report' : ''
    }));
    add('product', 'iatf', supplier, { conditional: true, ready: 'iso_iatf', prep: ['a_conformity_pack', 'de_iatf_iso'], file: 'iatf' });
    if (toIndonesia) add('product', 'sni_cert', supplier, { conditional: true, file: 'sni_cert' });
    add('product', 'supplier_decl', supplier, { conditional: true, file: 'supplier_decl' });

    add('agreement', 'responsibilities', 'both', { prep: ['b_responsibilities'] });
    add('agreement', 'certs_list', 'both', { prep: ['b_certs_discuss'] });
    add('agreement', 'terms', 'both', { conditional: true, prep: ['b_commercial_terms'] });
    add('agreement', 'nda', 'both', { conditional: true, file: 'nda' });
    add('agreement', 'contract', 'both', { fixed: true });

    return defs.map(d => {
      const run = dated.get(d.id);
      return {
        ...d,
        ready: d.owner === 'partner' ? d.ready : '', // Readiness asks about the partner only
        dated: !!run,
        registration: !!(run && run.registration),
        labelKey: run ? run.labelKey : 'dl_doc_' + d.id,
        noteKey: run ? run.noteKey : d.id.startsWith('test_') ? 'dl_note_tests' : 'dl_note_' + d.id,
        source: run ? run.source : d.requirement ? runSource('', d.requirement) : null
      };
    });
  }

  /** Statuses the user can choose for a paper; none for the contract, which follows the Agreement tab. */
  function documentStatusOptions(def) {
    if (def.fixed) return [];
    const list = def.owner === 'partner' ? ['missing', 'asked', 'stated', 'received'] : ['missing', 'received'];
    return def.conditional ? [...list, 'not_needed'] : list;
  }

  function docStore(c) {
    if (!c.docList || typeof c.docList !== 'object') c.docList = {};
    const s = c.docList;
    if (!s.own || typeof s.own !== 'object') s.own = {};
    if (!s.partners || typeof s.partners !== 'object') s.partners = {};
    if (s.prepPartner === undefined) s.prepPartner = null;
    return s;
  }

  function docRecord(c, partnerId, def) {
    const s = docStore(c);
    const box = def.owner === 'us' ? s.own : (s.partners[partnerId] = s.partners[partnerId] || {});
    const r = box[def.id] && typeof box[def.id] === 'object' ? box[def.id] : {};
    box[def.id] = { status: DOC_STATUSES.includes(r.status) ? r.status : 'missing', seen: r.seen && typeof r.seen === 'object' ? r.seen : {}, copied: r.copied === true };
    return box[def.id];
  }

  /**
   * The linked places of one paper. Each: get() its value now; to(value, first, status) the status a new value means
   * ('' = says nothing); ok(status, value) whether value fits the status; put(status) writes the status there.
   */
  function docPlaces(c, partnerId, def, runIds) {
    const places = [];
    const done = ['received', 'stated'];
    const partner = partnerId == null ? null : Number(partnerId);

    const pr = def.ready && partner != null ? c.partnerReadiness[partner] : null;
    const item = pr && (pr.items || []).find(i => i.id === def.ready);
    if (item) {
      places.push({
        key: 'ready',
        get: () => assessmentResponseFromItem(item),
        to: (v, first, status) => ({ confirmed: 'stated', missing: 'missing', needs_verification: 'missing', not_applicable: 'not_needed' })[v] || (!first && status !== 'asked' ? 'missing' : ''),
        ok: (s, v) => (s === 'not_needed' ? v === 'not_applicable' : done.includes(s) ? v === 'confirmed' : s === 'asked' ? v !== 'not_applicable' : ['', 'missing', 'needs_verification'].includes(v)),
        put: s => applyAssessmentResponse(item, s === 'not_needed' ? 'not_applicable' : done.includes(s) ? 'confirmed' : 'needs_verification')
      });
    }

    if (def.owner === 'partner' && partner != null) {
      const request = () => (c.documentRequests[partner] || []).find(r => r.status !== 'closed' && (r.itemId === 'doc:' + def.id || (def.ready && r.itemId === def.ready)));
      places.push({
        key: 'request',
        get: () => (request() || {}).status || '',
        to: (v, first, status) => ({ requested: 'asked', received: 'received' })[v] || (!first && status === 'asked' ? 'missing' : ''),
        ok: (s, v) => (s === 'received' ? v === '' || v === 'received' : s === 'asked' ? v !== 'received' : s === 'not_needed' ? v === '' : v === '' || v === 'draft'),
        put: s => { request().status = s === 'received' ? 'received' : s === 'not_needed' ? 'closed' : s === 'asked' ? 'requested' : 'draft'; }
      });
    }

    // Trade Preparation is one list per case. For the partner's papers it belongs to the current partner.
    const current = c.selectedPartners[0] != null ? Number(c.selectedPartners[0]) : null;
    const prepPartner = docStore(c).prepPartner;
    if (def.owner === 'us' || (partner != null && partner === current)) {
      def.prep.forEach(id => places.push({
        key: 'prep:' + id,
        writeOnly: def.owner !== 'us' && prepPartner != null && prepPartner !== partner,
        get: () => ((c.tradePreparation.prepItems || {})[id] || {}).status || '',
        to: (v, first) => (['ready', 'completed'].includes(v) ? (def.owner === 'partner' ? 'stated' : 'received') : v === 'not_applicable' ? 'not_needed' : first ? '' : 'missing'),
        ok: (s, v) => (s === 'not_needed' ? v === 'not_applicable' : done.includes(s) ? ['ready', 'completed'].includes(v) : !['ready', 'completed', 'not_applicable'].includes(v)),
        put: s => {
          const prev = c.tradePreparation.prepItems[id] || {};
          c.tradePreparation.prepItems[id] = { status: s === 'not_needed' ? 'not_applicable' : done.includes(s) ? 'ready' : 'not_started', notes: prev.notes || '', savedAt: new Date().toISOString() };
        }
      }));
    }

    (def.owner === 'us' ? runIds : partner != null && runIds.includes(partner) ? [partner] : []).forEach(id => {
      const run = c.partnerRun[id];
      if (def.dated) {
        const doc = () => normalizeRunDocument((run.documents || {})[def.id] || {});
        places.push({
          key: 'dated:' + id,
          get: () => (doc().notNeeded ? 'na' : doc().expiry ? 'date' : ''),
          to: (v, first, status) => ({ na: 'not_needed', date: 'received' })[v] || (status === 'not_needed' && !first ? 'missing' : ''),
          ok: (s, v) => (s === 'not_needed' ? v === 'na' : s === 'missing' ? v === '' : s === 'received' ? v !== 'na' : v === ''),
          put: s => {
            run.documents = run.documents || {};
            run.documents[def.id] = { expiry: s === 'received' ? doc().expiry : '', notNeeded: s === 'not_needed' };
          }
        });
      }
      if (def.file) {
        // A file that arrives means the paper is there. One that goes away says nothing: own files end with the session.
        places.push({
          key: 'file:' + id,
          get: () => ((run.files || []).some(f => f.type === def.file) ? 'file' : ''),
          to: v => (v ? 'received' : ''),
          ok: (s, v) => !v || s === 'received',
          put: () => {}
        });
      }
    });
    return places;
  }

  /** "Check importer's registrations" in Trade Preparation is done when each of these papers is. */
  function docImporterRegs(defs) {
    return defs.filter(d => d.prep.some(id => ['id_nib_api', 'id_api', 'de_eori'].includes(id)));
  }

  /** Brings all places in line. change = { partnerId, id, status } sets one status first. Call it after every change of the case. */
  function syncDocuments(c, change) {
    if (!c) return;
    ensureCaseShape(c);
    const defs = documentDefs(c).filter(d => !d.fixed);
    if (!defs.length) return;
    const store = docStore(c);
    const num = keys => keys.map(Number).filter(Number.isFinite);
    const current = c.selectedPartners[0] != null ? Number(c.selectedPartners[0]) : null;
    const runIds = num(Object.keys(c.partnerRun));
    const ids = [...new Set([...(current != null ? [current] : []), ...num(Object.keys(c.partnerReadiness)), ...num(Object.keys(c.documentRequests)), ...runIds, ...(change ? [Number(change.partnerId)] : [])])];
    const rows = defs.flatMap(def => (def.owner === 'us' ? [null] : ids).map(pid => ({ def, pid, rec: docRecord(c, pid, def), places: docPlaces(c, pid, def, runIds) })));

    rows.forEach(({ rec, places }) => {
      // A Readiness answer the user gives is theirs again, even if the list had filled it in before.
     const answered = places.find(p => p.key === 'ready');
     if (answered && rec.seen.ready !== undefined && rec.seen.ready !== answered.get()) rec.copied = false;
     const wanted = places.map(p => {
        const v = p.get();
        const first = !(p.key in rec.seen);
        if (p.writeOnly || rec.seen[p.key] === v || p.ok(rec.status, v)) return '';
        return p.to(v, first, rec.status);
      }).filter(Boolean);
      if (wanted.length) rec.status = wanted.sort((a, b) => DOC_STATUS_RANK[b] - DOC_STATUS_RANK[a])[0];
    });

    const regs = docImporterRegs(defs);
    const regRows = rows.filter(r => regs.includes(r.def) && (r.def.owner === 'us' || r.pid === current));
    const regDone = r => ['received', 'stated', 'not_needed'].includes(r.rec.status);
    const regPrep = () => (c.tradePreparation.prepItems.b_importer_regs || {}).status || '';
    if (regRows.length && regPrep() === 'ready' && store.regsSeen !== 'ready' && (store.prepPartner == null || store.prepPartner === current)) {
      regRows.filter(r => !regDone(r)).forEach(r => { r.rec.status = r.def.owner === 'us' ? 'received' : 'stated'; });
    }

    if (change) {
      const row = rows.find(r => r.def.id === change.id && (r.def.owner === 'us' || r.pid === Number(change.partnerId)));
      if (row && documentStatusOptions(row.def).includes(change.status)) row.rec.status = change.status;
    }

    rows.forEach(({ rec, places }) => {
      const seen = {};
      places.forEach(p => {
        const before = p.get();
       if (!p.ok(rec.status, before)) {
         p.put(rec.status);
         if (p.key === 'ready' && !before) rec.copied = true;
       }
        seen[p.key] = p.get();
      });
      rec.seen = seen;
    });
    if (regRows.length) {
      const all = regRows.every(regDone);
      if (all !== (regPrep() === 'ready')) {
        const prev = c.tradePreparation.prepItems.b_importer_regs || {};
        if (all || regPrep() === 'ready') c.tradePreparation.prepItems.b_importer_regs = { status: all ? 'ready' : 'not_started', notes: prev.notes || '', savedAt: new Date().toISOString() };
      }
      store.regsSeen = regPrep();
    }
    if (current != null) store.prepPartner = current;
  }

  function setDocumentStatus(c, partnerId, id, status) {
    const def = documentDefs(c).find(d => d.id === id);
    if (!def || partnerId == null || !documentStatusOptions(def).includes(status)) return false;
    syncDocuments(c, { partnerId, id, status });
    return true;
  }

  /** The list for one partner: papers with their status; expiry is '' | valid | soon | expired for papers with a date. */
  function documentList(c, partnerId, today) {
    if (!c || partnerId == null) return [];
    syncDocuments(c);
    const day = isoDay(today) || localDay();
    const run = c.partnerRun[Number(partnerId)];
    return documentDefs(c, day).map(def => {
      const status = def.fixed ? (isRunUnlocked(c, partnerId) ? 'received' : 'missing') : docRecord(c, Number(partnerId), def).status;
      const date = def.dated && status === 'received' && run ? normalizeRunDocument((run.documents || {})[def.id] || {}).expiry : '';
      return { ...def, status, date, expiry: date ? runDocumentStatus({ expiry: date }, day) : '' };
    });
  }

  /** Papers that count: needed ones, and "only if needed" ones somebody already works on. */
  function documentCounts(list) {
    const rel = list.filter(d => d.status !== 'not_needed' && (!d.conditional || d.status !== 'missing'));
    return {
      total: rel.length,
      done: rel.filter(d => d.status === 'received' && d.expiry !== 'expired').length,
      asked: rel.filter(d => d.status === 'asked').length
    };
  }


 function normalizeQualityEntry(seed = {}) {
 const validId = typeof seed.id === 'string' && /^qe-[a-z0-9]{3,20}$/.test(seed.id);
 const text = v => String(v || '').slice(0, 1000);
 return {
 id: validId ? seed.id : ('qe-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 date: isoDay(seed.date),
 shipmentRef: String(seed.shipmentRef || '').slice(0, 60),
 type: ORDER_ISSUE_TYPES.includes(seed.type) ? seed.type : '', // set when it was reported on an order
 orderId: typeof seed.orderId === 'string' ? seed.orderId.slice(0, 40) : '',
 quantity: Math.max(0, Math.min(100000, Math.round(Number(seed.quantity) || 0))),
 taskId: typeof seed.taskId === 'string' ? seed.taskId.slice(0, 40) : '',
 problem: text(seed.problem),
 cause: text(seed.cause),
 fix: text(seed.fix),
 prevent: text(seed.prevent),
 status: QUALITY_STATUSES.includes(seed.status) ? seed.status : 'open'
 };
 }

 function addQualityEntry(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 const entry = normalizeQualityEntry({ date: localDay(), ...seed });
 run.quality.unshift(entry);
 return entry;
 }

 function updateQualityEntry(c, partnerId, entryId, field, value) {
 const run = partnerRunFor(c, partnerId);
 const e = run.quality.find(q => q.id === entryId);
 if (!e) return null;
 if (field === 'status') {
 if (!QUALITY_STATUSES.includes(value)) return null;
 e.status = value;
 if (value === 'closed' && e.taskId) {
 setBoardTaskStatus(c, partnerId, e.taskId, 'done'); // solved: its task is done too
 return partnerRunFor(c, partnerId).quality.find(q => q.id === entryId);
 }
 } else if (field === 'taskId') e.taskId = String(value || '').slice(0, 40);
 else if (field === 'date') e.date = isoDay(value);
 else if (field === 'shipmentRef') e.shipmentRef = String(value || '').slice(0, 60);
 else if (['problem', 'cause', 'fix', 'prevent'].includes(field)) e[field] = String(value || '').slice(0, 1000);
 else return null;
 return e;
 }

 function removeQualityEntry(c, partnerId, entryId) {
 const run = partnerRunFor(c, partnerId);
 const before = run.quality.length;
 run.quality = run.quality.filter(q => q.id !== entryId);
 return run.quality.length !== before;
 }

 /* ——— Shared meeting notes: what was agreed, the next step, who, by when ——— */

 const MEETING_NOTE_OWNERS = ['us', 'partner', 'both'];

 const RUN_NOTE_VISIBILITY = ['shared', 'private'];

 function normalizeMeetingNote(seed = {}) {
 const validId = typeof seed.id === 'string' && /^mn-[a-z0-9]{3,20}$/.test(seed.id);
 return {
 id: validId ? seed.id : ('mn-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 date: isoDay(seed.date),
 meetingId: seed.meetingId == null ? null : seed.meetingId,
 agreed: String(seed.agreed || '').slice(0, 6000),
 next: String(seed.next || '').slice(0, 1000),
 owner: MEETING_NOTE_OWNERS.includes(seed.owner) ? seed.owner : 'us',
 due: isoDay(seed.due),
 done: !!seed.done,
 visibility: RUN_NOTE_VISIBILITY.includes(seed.visibility) ? seed.visibility : 'shared'
 };
 }

 function addMeetingNote(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 const note = normalizeMeetingNote({ date: localDay(), ...seed });
 run.notes.unshift(note);
 return note;
 }

 function updateMeetingNote(c, partnerId, noteId, field, value) {
 const run = partnerRunFor(c, partnerId);
 const n = run.notes.find(x => x.id === noteId);
 if (!n) return null;
 if (field === 'date' || field === 'due') n[field] = isoDay(value);
 else if (field === 'agreed') n.agreed = String(value || '').slice(0, 6000);
 else if (field === 'next') n.next = String(value || '').slice(0, 1000);
 else if (field === 'owner') { if (!MEETING_NOTE_OWNERS.includes(value)) return null; n.owner = value; }
 else if (field === 'done') n.done = !!value;
 else if (field === 'visibility') { if (!RUN_NOTE_VISIBILITY.includes(value)) return null; n.visibility = value; }
 else return null;
 return n;
 }

 function removeMeetingNote(c, partnerId, noteId) {
 const run = partnerRunFor(c, partnerId);
 const before = run.notes.length;
 run.notes = run.notes.filter(n => n.id !== noteId);
 return run.notes.length !== before;
 }

 /** Next steps with a due date before today that are not marked done. */
 function meetingNotesOverdue(run, today) {
 const day = isoDay(today) || localDay();
 return (run && Array.isArray(run.notes) ? run.notes : []).filter(n => n.next && !n.done && n.due && n.due < day);
 }

 /** Default reminder channel: WhatsApp for an Indonesian company, email for a German one. */
 function defaultReminderChannel(c) {
 const home = c && (normalizeCorridorCountry(c.originCountry) || (c.role === 'indonesian' ? 'Indonesia' : 'Germany'));
 return home === 'Indonesia' ? 'whatsapp' : 'email';
 }

 function reminderChannelFor(c, partnerId) {
 const run = partnerRunFor(c, partnerId);
 return REMINDER_CHANNELS.includes(run.reminderChannel) ? run.reminderChannel : defaultReminderChannel(c);
 }

 function setReminderChannel(c, partnerId, channel) {
 if (!REMINDER_CHANNELS.includes(channel)) return null;
 const run = partnerRunFor(c, partnerId);
 run.reminderChannel = channel;
 return channel;
 }

 /** Calendar events still to come (or running) on `today`, earliest first. */
 function upcomingCalendar(today) {
 const cal = calendarDataApi();
 const day = isoDay(today) || localDay();
 return ((cal && cal.EVENTS) || []).filter(e => e.end >= day).slice().sort((a, b) => a.start.localeCompare(b.start));
 }

 /**
 * "What needs you soon" for one partnership, earliest first.
 * Each alert: { key, vars, date, kind: 'document' | 'milestone' | 'calendar' | 'rule' | 'quality', intel? }.
 */
 function runAlerts(c, partnerId, meetings = [], today) {
 const day = isoDay(today) || localDay();
 const run = partnerRunFor(c, partnerId);
 const alerts = [];
 runDocumentCatalog(c, day).forEach(d => {
 const doc = normalizeRunDocument(run.documents[d.id] || {});
 const status = runDocumentStatus(doc, day);
 const pre = d.registration ? 'prun_alert_reg_' : 'prun_alert_doc_';
 if (status === 'expired') alerts.push({ key: pre + 'expired', vars: { doc: d.id, date: doc.expiry }, date: doc.expiry, kind: 'document' });
 else if (status === 'soon') alerts.push({ key: pre + 'soon', vars: { doc: d.id, date: doc.expiry, days: daysBetweenIsoDays(day, doc.expiry) }, date: doc.expiry, kind: 'document' });
 });
 RUN_MILESTONES.forEach(id => {
 const m = run.milestones[id];
 if (m.status === 'done' || !m.date) return;
 const days = daysBetweenIsoDays(day, m.date);
 if (days == null) return;
 if (days < 0) alerts.push({ key: 'prun_alert_ms_late', vars: { milestone: id, date: m.date }, date: m.date, kind: 'milestone' });
 else if (days <= 14) alerts.push({ key: 'prun_alert_ms_soon', vars: { milestone: id, date: m.date, days }, date: m.date, kind: 'milestone' });
 });
 upcomingCalendar(day).forEach(e => {
 const days = daysBetweenIsoDays(day, e.start);
 if (days == null || days > e.warnDays) return;
 alerts.push({
 key: days <= 0 ? 'prun_alert_cal_now' : 'prun_alert_cal_soon',
 vars: { event: e.id, date: e.start, days: Math.max(days, 0) },
 date: e.start,
 kind: e.kind === 'trade_rule' ? 'rule' : 'calendar',
 intel: e.kind === 'trade_rule',
 eventId: e.id
 });
 });
 const openQ = run.quality.filter(q => q.status === 'open');
 if (openQ.length) alerts.push({ key: 'prun_alert_quality_open', vars: { count: openQ.length }, date: day, kind: 'quality' });
 return alerts.sort((a, b) => String(a.date).localeCompare(String(b.date)));
 }

 /* ——— Partner seat (demo): an invite code and the part of the run both sides see ——— */

 /** No I, L, O, 0 or 1: easy to read aloud and to type. */
 const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
 const INVITE_RE = /^TB-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{2}$/;

 function isInviteCode(code) {
 return INVITE_RE.test(String(code || ''));
 }

 function makeInviteCode(rand) {
 const r = typeof rand === 'function' ? rand : Math.random;
 const pick = n => Array.from({ length: n }, () => INVITE_ALPHABET[Math.floor(r() * INVITE_ALPHABET.length) % INVITE_ALPHABET.length]).join('');
 return `TB-${pick(4)}-${pick(2)}`;
 }

 /** The invite for a partner's free seat: created once, then reused. Stores only the code and a date — no e-mail, no name. */
 function partnerInvite(c, partnerId, today, rand) {
 ensureCaseShape(c);
 if (!c.partnerSeat || typeof c.partnerSeat !== 'object') c.partnerSeat = {};
 const key = String(Number(partnerId));
 const cur = c.partnerSeat[key];
 if (cur && isInviteCode(cur.code)) return { code: cur.code, createdAt: isoDay(cur.createdAt) || '' };
 const seat = { code: makeInviteCode(rand), createdAt: isoDay(today) || localDay() };
 c.partnerSeat[key] = seat;
 return { ...seat };
 }

 function partnerInviteFor(c, partnerId) {
 const cur = c && c.partnerSeat && c.partnerSeat[String(Number(partnerId))];
 return cur && isInviteCode(cur.code) ? { code: cur.code, createdAt: isoDay(cur.createdAt) || '' } : null;
 }

 /**
 * What the partner sees with their seat: milestone status and date, shipment checklists, document dates,
 * open quality items (problem only), the calendar and the files shared with them (until the end date, unless
 * withdrawn). Never private files, milestone notes, the contact log, the reminder
 * channel, quality causes and fixes, readiness answers or prices. Built from a whitelist, not by deleting fields.
 */
 function sharedRunView(c, partnerId, today) {
 const run = partnerRunFor(c, partnerId);
 const day = isoDay(today) || localDay();
 const milestones = {};
 RUN_MILESTONES.forEach(id => {
 const m = run.milestones[id] || {};
 milestones[id] = { status: RUN_MILESTONE_STATUSES.includes(m.status) ? m.status : 'not_started', date: m.date || '' };
 });
 const shipments = run.shipments.map(sh => {
 const items = {};
 const defs = shipmentChecklist(c, sh).filter(def => def.kind !== 'info')
 .map(def => ({ key: def.key, kind: def.kind, labelKey: def.labelKey, noteKey: def.noteKey || '' }));
 defs.forEach(def => {
 if (sh.items[def.key] != null) items[def.key] = sh.items[def.key];
 });
 return { id: sh.id, ref: sh.ref, shipDate: sh.shipDate, clearanceDate: sh.clearanceDate, defs, items, open: shipmentOpenNow(c, partnerId, sh) };
 });
 const available = new Set(documentList(c, partnerId, day).filter(d => d.status === 'received').map(d => d.id));
    const documents = {};
 runDocumentCatalog(c, day).filter(d => !d.personal).forEach(d => {
 const doc = run.documents[d.id] || {};
 documents[d.id] = { expiry: doc.expiry || '', notNeeded: !!doc.notNeeded, status: runDocumentStatus(doc, day), available: available.has(d.id) };
 });
 // Meeting notes are shared unless marked private. owner is turned round: 'us' in the case is 'partner' for the reader of this view.
 const flip = { us: 'partner', partner: 'us', both: 'both' };
 const notes = run.notes.filter(n => n.visibility !== 'private' && (n.agreed || n.next)).map(n => ({ id: n.id, date: n.date, agreed: n.agreed, next: n.next, owner: flip[n.owner] || 'both', due: n.due, done: n.done }));
 const quality = run.quality.filter(q => q.status === 'open')
 .map(q => ({ id: q.id, date: q.date, shipmentRef: q.shipmentRef, problem: q.problem, status: q.status }));
 const files = run.files.filter(f => runFileStatus(f, day) === 'shared')
 .map(f => ({ id: f.id, type: f.type, sample: f.sample, format: f.format, purpose: f.share.purpose, until: f.share.until }));
 return { milestones, shipments, documents, quality, notes, files, calendar: upcomingCalendar(day).map(e => e.id) };
 }

 /**
 * Local demo only: fills a running partnership with fictional data relative to `today`
 * so every tab of step 9 has something to show (late milestone, open shipment items,
 * a registration due soon, an expired certificate, one open and one closed complaint).
 */
 function seedDemoPartnership(c, partnerId, today) {
 const id = Number(partnerId);
 const day = isoDay(today) || localDay();
 const at = n => new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
 ensureCaseShape(c);
 shortlistPartner(c, id);
 if (!c.selectedPartners.length) c.selectedPartners = [id];
 setPartnershipStatus(c, id, 'partnership_active', 'Demo data');
 c.partnerRun[id] = emptyPartnerRun({});
 const plan = { samples: ['done', -60], trial_order: ['done', -30], first_shipment: ['in_progress', 5], quality_review: ['not_started', -2], reorder: ['not_started', 40], yearly_review: ['not_started', 300] };
 Object.keys(plan).forEach(m => {
 setRunMilestone(c, id, m, 'status', plan[m][0]);
 setRunMilestone(c, id, m, 'date', at(plan[m][1]));
 });
 logRunContact(c, id, at(-10));
 const sh1 = addRunShipment(c, id, { ref: 'SH-001', shipDate: at(-20), clearanceDate: at(-5) });
 shipmentChecklist(c, sh1).forEach(d => {
 if (d.kind === 'question') setShipmentItem(c, id, sh1.id, d.key, 'no');
 else if (d.kind === 'status') setShipmentItem(c, id, sh1.id, d.key, 'done');
 });
 addRunShipment(c, id, { ref: 'SH-002', shipDate: at(10), clearanceDate: at(35) });
 runDocumentCatalog(c, day).forEach((d, i) => {
 const offset = d.registration ? (i === 0 ? 20 : 200) : (d.id === 'iatf' ? -10 : 400);
 setRunDocument(c, id, d.id, 'expiry', at(offset));
 });
 addQualityEntry(c, id, { date: at(-40), shipmentRef: 'Samples', problem: 'Two sample parts outside the drawing tolerance.', cause: 'Old tool used for the sample run.', fix: 'New samples made with the series tool.', prevent: 'Tool check added before every sample run.', status: 'closed' });
 addQualityEntry(c, id, { date: at(-3), shipmentRef: 'SH-001', problem: 'Noise on 40 brake pads at the incoming inspection.' });
 addMeetingNote(c, id, { date: at(-10), agreed: 'Trial order of 500 brake pad sets confirmed; packaging in the partner\'s language.', next: 'Send the packaging artwork for approval.', owner: 'us', due: at(-2) });
 seedDemoTeam(c, id, at);
 return c.partnerRun[id];
 }

 /** Demo working-style profiles (voluntary preferences, not nationality rules). */
 function demoCulturalProfileFor(memberId) {
 const profiles = {
 'tm-markus': { communication: 'direct', decision: 'individual', negotiation: 'task_first', meeting: 'structured', formality: 'moderate', planning: 'deadline' },
 'tm-anna': { communication: 'direct', decision: 'individual', negotiation: 'task_first', meeting: 'structured', formality: 'moderate', planning: 'deadline' },
 'tm-thomas': { communication: 'direct', decision: 'individual', negotiation: 'task_first', meeting: 'structured', formality: 'low', planning: 'deadline' },
 'tm-budi': { communication: 'diplomatic', decision: 'collective', negotiation: 'relationship_first', meeting: 'flexible', formality: 'high', planning: 'context' },
 'tm-siti': { communication: 'diplomatic', decision: 'collective', negotiation: 'relationship_first', meeting: 'flexible', formality: 'high', planning: 'context' },
 'tm-andi': { communication: 'direct', decision: 'collective', negotiation: 'task_first', meeting: 'structured', formality: 'moderate', planning: 'deadline' }
 };
 return normalizeCulturalProfile(profiles[memberId] || {});
 }

 /** Six fictional colleagues for the Shared Workspace demonstration. */
 function seedDemoTeam(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const people = [
 { id: 'tm-markus', name: 'Markus Weber', companySide: 'us', department: 'Management', role: 'manager', lang: 'de', presentation: 'de_compact' },
 { id: 'tm-anna', name: 'Anna Fischer', companySide: 'us', department: 'Engineering', role: 'member', lang: 'de', presentation: 'de_compact' },
 { id: 'tm-thomas', name: 'Thomas Müller', companySide: 'us', department: 'Logistics', role: 'member', lang: 'en', presentation: 'de_compact' },
 { id: 'tm-budi', name: 'Budi Santoso', companySide: 'partner', department: 'Management', role: 'manager', lang: 'id', presentation: 'id_guided' },
 { id: 'tm-siti', name: 'Siti Rahma', companySide: 'partner', department: 'Procurement', role: 'member', lang: 'id', presentation: 'id_guided' },
 { id: 'tm-andi', name: 'Andi Pratama', companySide: 'partner', department: 'Logistics', role: 'member', lang: 'en', presentation: 'de_compact' }
 ];
 run.members = people.map(p => normalizeRunMember({ ...p, culturalProfile: demoCulturalProfileFor(p.id) }));
 run.actingMemberId = 'tm-markus';
 run.activityLog = [
 { id: 'ac-demo1', at: at(-3) + 'T08:00:00.000Z', memberId: 'tm-markus', action: 'invited', targetName: 'Anna Fischer', visibility: 'shared' },
 { id: 'ac-demo2', at: at(-3) + 'T08:15:00.000Z', memberId: 'tm-budi', action: 'joined', targetName: '', visibility: 'shared' },
 { id: 'ac-demo3', at: at(-2) + 'T10:00:00.000Z', memberId: 'tm-siti', action: 'milestone_confirmed', targetName: 'trial_order', visibility: 'shared' }
 ].map(normalizeRunActivity);
 run.cultureConflicts = [];
 seedDemoBoardTasks(c, partnerId, at);
 seedDemoChannels(c, partnerId, at);
 seedDemoLibrary(c, partnerId, at);
 seedDemoOrders(c, partnerId, at);
 seedDemoOrderIssues(c, partnerId, at);
 seedDemoAgreements(c, partnerId, at);
 return run;
 }

 function channelMessagesFor(c, partnerId, channelId) {
 const run = partnerRunFor(c, partnerId);
 if (!isChannelId(channelId)) return [];
 return run.channelMessages.filter(m => m.channelId === channelId);
 }

 function findChannelMessage(c, partnerId, messageId) {
 return partnerRunFor(c, partnerId).channelMessages.find(m => m.id === messageId) || null;
 }

 function addChannelMessage(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.channelMessages.length >= CHANNEL_MSG_MAX) run.channelMessages = run.channelMessages.slice(-CHANNEL_MSG_MAX + 1);
 const msg = normalizeChannelMessage(seed);
 if (!msg || !msg.text) return null;
 run.channelMessages.push(msg);
 return msg;
 }

 function linkChannelMessageTask(c, partnerId, messageId, taskId) {
 const msg = findChannelMessage(c, partnerId, messageId);
 if (!msg) return null;
 msg.taskId = typeof taskId === 'string' ? taskId.slice(0, 40) : '';
 return msg;
 }

 function markChannelRead(c, partnerId, channelId, atIso) {
 const run = partnerRunFor(c, partnerId);
 if (!isChannelId(channelId)) return;
 run.channelReadAt[channelId] = atIso || new Date().toISOString();
 }

 function channelUnreadCount(c, partnerId, channelId, actorId) {
 const run = partnerRunFor(c, partnerId);
 const since = run.channelReadAt[channelId] || '';
 return channelMessagesFor(c, partnerId, channelId).filter(m =>
 m.at > since && m.memberId && m.memberId !== actorId
 ).length;
 }

 /**
 * Which adaptations a draft may need, from wording alone — not from nationality.
 * document: requests to send/share papers or certificates
 * decision: confirms, orders, quantities or other commercial commitments
 * general: everything else
 */
 function messageAdaptIntent(text) {
 const raw = String(text || '').trim();
 if (!raw) return 'general';
 const lower = raw.toLowerCase();
 const decisionCue = /\b(confirm|confirmation|order|purchase|quantity|quote|offer|agree|agreement|accept|acceptance|decision|decide|commit|commitment)\b/.test(lower)
 || /\b(brake[\s-]?pad|first order|trial order|\d+\s+(sets?|units?|pieces?))\b/.test(lower);
 const documentCue = /\b(certificate|certificates|document|documents|specification|specifications|drawing|drawings|file|files|attachment|upload|pack(?:ing)? list|invoice)\b/.test(lower)
 || /\b(send|provide|forward|share|attach)\b/.test(lower);
 if (decisionCue && !documentCue) return 'decision';
 if (documentCue && !decisionCue) return 'document';
 if (decisionCue && documentCue) {
 // "Confirm … documents" stays a decision; "Send certificate for the order" stays a document request.
 if (/\b(confirm|agree|accept|decide|decision)\b/.test(lower)) return 'decision';
 return 'document';
 }
 return 'general';
 }

 function alreadyDiplomatic(text) {
 return /\b(thank you|thanks|please|could you|would you|kindly|terima kasih|bitte|möchten|könnten)\b/i.test(text);
 }

 function alreadyCollective(text) {
 return /\b(discuss with (?:your |the )?team|internal (?:consultation|alignment)|consult(?:ation)?|with your team|let us know your decision|abstimmung|tim Anda)\b/i.test(text);
 }

 /** Soften an imperative document request without changing deadlines or the ask. */
 function adaptDiplomaticRequest(text) {
 const trimmed = String(text || '').trim().replace(/[.!?]+$/, '');
 if (!trimmed || alreadyDiplomatic(trimmed)) return null;
 let body = trimmed;
 if (/^(send|give|provide|upload|forward|share)\b/i.test(body)) {
 body = body.charAt(0).toLowerCase() + body.slice(1);
 return ('Thank you for your cooperation. Could you please ' + body + '?').slice(0, 1000);
 }
 body = body.charAt(0).toLowerCase() + body.slice(1);
 return ('Thank you for your cooperation. Could you please ' + body + '?').slice(0, 1000);
 }

 /**
 * Rewrite a confirm/order ask so a collective decision-maker can consult internally,
 * keeping quantity, product and deadline wording intact.
 */
 function adaptCollectiveDecision(text) {
 const trimmed = String(text || '').trim().replace(/[.!?]+$/, '');
 if (!trimmed || alreadyCollective(trimmed)) return null;
 const confirmBy = trimmed.match(/^Confirm\s+(.+?)\s+by\s+(.+)$/i);
 if (confirmBy) {
 return ('Could you discuss ' + confirmBy[1].trim() + ' with your team and let us know your decision by ' + confirmBy[2].trim() + '?').slice(0, 1000);
 }
 const pleaseConfirmBy = trimmed.match(/^(?:Please\s+)?confirm\s+(.+?)\s+by\s+(.+)$/i);
 if (pleaseConfirmBy) {
 return ('Could you discuss ' + pleaseConfirmBy[1].trim() + ' with your team and let us know your decision by ' + pleaseConfirmBy[2].trim() + '?').slice(0, 1000);
 }
 if (/^Confirm\b/i.test(trimmed)) {
 const rest = trimmed.replace(/^Confirm\s+/i, '').trim();
 if (rest) return ('Could you discuss ' + rest + ' with your team and let us know your decision?').slice(0, 1000);
 }
 return null;
 }

 /**
 * Adapt a draft using the recipient's individual cultural profile only.
 * Applies diplomatic wording for document-style asks, and collective consultation
 * for confirm/order decisions — never both unless both intents clearly apply.
 * Never sends; returns the original text with a tip when no reliable rewrite exists.
 */
 function adaptMessageForProfile(text, recipientProfile) {
 const original = String(text || '').trim();
 if (!original) return { text: '', original: '', reasonKeys: [], applied: [], recommendationOnly: false };
 const p = normalizeCulturalProfile(recipientProfile);
 const intent = messageAdaptIntent(original);
 const reasons = [];
 const applied = [];
 let out = original;

 if (intent === 'document' && p.communication === 'diplomatic') {
 const next = adaptDiplomaticRequest(out);
 if (next) {
 out = next;
 applied.push('communication');
 reasons.push('ch_adapt_reason_diplomatic');
 } else {
 reasons.push('ch_adapt_tip_diplomatic');
 }
 }

 if (intent === 'decision' && p.decision === 'collective') {
 const next = adaptCollectiveDecision(out);
 if (next) {
 out = next;
 applied.push('decision');
 reasons.push('ch_adapt_reason_collective');
 } else {
 reasons.push('ch_adapt_tip_collective');
 }
 }

 // General asks: only tip when a preference is set but wording does not support a safe rewrite.
 if (intent === 'general') {
 if (p.communication === 'diplomatic' && !alreadyDiplomatic(out)) reasons.push('ch_adapt_tip_diplomatic');
 if (p.decision === 'collective' && !alreadyCollective(out)) reasons.push('ch_adapt_tip_collective');
 }

 const recommendationOnly = applied.length === 0;
 return {
 text: (recommendationOnly ? original : out).slice(0, 1000),
 original,
 reasonKeys: reasons,
 applied,
 recommendationOnly,
 intent
 };
 }

 /** Simulated phrase-book translation for demo messages. */
 function simulateChannelTranslation(text, fromLang, toLang) {
 const src = String(text || '').trim();
 if (!src || fromLang === toLang) return src;
 const book = [
 { de: 'Können Sie uns die technischen Unterlagen schicken?', en: 'Could you send us the technical documentation?', id: 'Bisakah Anda mengirimkan dokumen teknis kepada kami?' },
 { de: 'Wir bereiten 500 Bremsbelag-Muster vor.', en: 'We are preparing 500 brake-pad samples.', id: 'Kami sedang menyiapkan 500 sampel kampas rem.' },
 { id: 'Kami sedang memeriksa dokumen impor.', en: 'We are currently reviewing the import documents.', de: 'Wir prüfen gerade die Importdokumente.' },
 { id: 'Mohon kirim spesifikasi teknis sebelum Jumat.', en: 'Please send the technical specifications before Friday.', de: 'Bitte senden Sie die technischen Spezifikationen vor Freitag.' },
 { en: 'Send us the certificates before Friday.', de: 'Senden Sie uns die Zertifikate vor Freitag.', id: 'Mohon kirimkan sertifikat sebelum hari Jumat.' },
 { en: 'Thank you for your cooperation. Could you please send us the certificates before Friday?', de: 'Vielen Dank für Ihre Zusammenarbeit. Könnten Sie uns die Zertifikate bitte vor Freitag senden?', id: 'Terima kasih atas kerja samanya. Bisakah Anda mengirimkan sertifikat sebelum hari Jumat?' },
 { en: 'Confirm the first order of 500 brake pad sets by tomorrow.', de: 'Bestätigen Sie die erste Bestellung von 500 Bremsbelag-Sätzen bis morgen.', id: 'Konfirmasikan pesanan pertama 500 set kampas rem sebelum besok.' },
 { en: 'Could you discuss the first order of 500 brake pad sets with your team and let us know your decision by tomorrow?', de: 'Könnten Sie die erste Bestellung von 500 Bremsbelag-Sätzen mit Ihrem Team besprechen und uns Ihre Entscheidung bis morgen mitteilen?', id: 'Bisakah Anda mendiskusikan pesanan pertama 500 set kampas rem dengan tim Anda dan memberi tahu keputusan Anda sebelum besok?' }
 ];
 const hit = book.find(row => row[fromLang] && row[fromLang].toLowerCase() === src.toLowerCase());
 if (hit && hit[toLang]) return hit[toLang];
 const partial = book.find(row => row[fromLang] && src.toLowerCase().includes(String(row[fromLang]).toLowerCase().slice(0, 24)));
 if (partial && partial[toLang]) return partial[toLang];
 return '[' + toLang.toUpperCase() + ' · simulated] ' + src;
 }

 function nextFridayIso(fromDay) {
 const day = isoDay(fromDay) || localDay();
 const d = new Date(day + 'T12:00:00Z');
 const dow = d.getUTCDay();
 const add = dow === 5 ? 7 : (5 - dow + 7) % 7 || 7;
 d.setUTCDate(d.getUTCDate() + add);
 return d.toISOString().slice(0, 10);
 }

 function channelCategory(channelId) {
 if (channelId === 'technical') return 'technical';
 if (channelId === 'commercial') return 'commercial';
 if (channelId === 'logistics') return 'logistics';
 if (channelId === 'compliance') return 'compliance';
 return 'general';
 }

 /** Predefined SW meeting summary for the brake-pad demo call. */
 function demoMeetingSummary() {
 return {
 title: 'First Brake-Pad Shipment Preparation',
 participants: ['tm-markus', 'tm-anna', 'tm-budi', 'tm-siti'],
 summary: 'Both companies discussed the preparation of 500 brake-pad samples, outstanding technical documentation and the expected shipment schedule.',
 decisions: [
 { id: 'd1', label: 'Sample quantity', result: '500 brake-pad samples' },
 { id: 'd2', label: 'Technical documentation', result: 'German manufacturer to provide' },
 { id: 'd3', label: 'Import documentation', result: 'Indonesian distributor to review' },
 { id: 'd4', label: 'Next meeting', result: 'Following week' }
 ],
 actions: [
 { id: 'a1', title: 'Prepare 500 samples', assigneeId: 'tm-anna', priority: 'high', category: 'technical', deadlineOffset: 6 },
 { id: 'a2', title: 'Upload product specifications', assigneeId: 'tm-anna', priority: 'high', category: 'technical', deadlineOffset: 5 },
 { id: 'a3', title: 'Verify import documentation', assigneeId: 'tm-siti', priority: 'high', category: 'compliance', deadlineOffset: 7 },
 { id: 'a4', title: 'Confirm shipment schedule', assigneeId: 'tm-thomas', priority: 'medium', category: 'logistics', deadlineOffset: 9 },
 { id: 'a5', title: 'Schedule follow-up meeting', assigneeId: 'tm-markus', priority: 'medium', category: 'general', deadlineOffset: 12 }
 ],
 agenda: ['Product specifications', 'Import documents', 'Delivery dates', 'Next steps'],
 transcript: [
 { who: 'tm-markus', text: 'Welcome — today we align on the 500 brake-pad samples.', lang: 'en' },
 { who: 'tm-budi', text: 'Terima kasih. Tim kami akan memeriksa dokumen impor minggu ini.', lang: 'id' },
 { who: 'tm-anna', text: 'Die Spezifikationen sind fast fertig; wir laden sie morgen hoch.', lang: 'de' },
 { who: 'tm-siti', text: 'Please send the certificates before Friday.', lang: 'en' }
 ]
 };
 }

 function seedDemoChannels(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.channelMessages.some(m => /^cm-demo/.test(m.id))) return run.channelMessages;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const mk = (id, channelId, memberId, text, lang, extra = {}) => normalizeChannelMessage({
 id: 'cm-demo-' + id,
 channelId,
 memberId,
 text,
 lang,
 at: at(extra.day || -1) + 'T' + (extra.time || '10:00:00.000Z'),
 translation: extra.translation || {},
 docRef: extra.docRef || ''
 });
 const own = run.channelMessages;
 run.channelMessages = [
 mk('g1', 'general', 'tm-markus', 'Welcome to our Partner Workspace — demo only, nothing is sent by e-mail.', 'en', { day: -4, time: '08:00:00.000Z' }),
 mk('g2', 'general', 'tm-budi', 'Terima kasih. Kami siap koordinasi mingguan untuk pengiriman pertama.', 'id', {
 day: -4, time: '08:20:00.000Z',
 translation: { en: 'Thank you. We are ready for weekly coordination on the first shipment.', de: 'Danke. Wir sind bereit für die wöchentliche Abstimmung zur ersten Sendung.' }
 }),
 mk('t1', 'technical', 'tm-anna', 'Wir bereiten 500 Bremsbelag-Muster vor.', 'de', {
 day: -2, time: '09:00:00.000Z',
 translation: { en: 'We are preparing 500 brake-pad samples.', id: 'Kami sedang menyiapkan 500 sampel kampas rem.' }
 }),
 mk('t2', 'technical', 'tm-siti', 'Mohon kirim spesifikasi teknis sebelum Jumat.', 'id', {
 day: -2, time: '09:30:00.000Z',
 translation: { en: 'Please send the technical specifications before Friday.', de: 'Bitte senden Sie die technischen Spezifikationen vor Freitag.' }
 }),
 mk('t3', 'technical', 'tm-markus', 'Anna will upload the drawings tomorrow.', 'en', { day: -1, time: '11:00:00.000Z' }),
 mk('c1', 'commercial', 'tm-budi', 'Please confirm the trial order quantity stays at 500 sets.', 'en', { day: -3 }),
 mk('c2', 'commercial', 'tm-markus', 'Confirmed — 500 sets for the trial order.', 'en', { day: -3, time: '14:00:00.000Z' }),
 mk('l1', 'logistics', 'tm-thomas', 'Target dispatch window is next week if documents are ready.', 'en', { day: -2, time: '15:00:00.000Z' }),
 mk('l2', 'logistics', 'tm-andi', 'Kami siap menerima di Jakarta setelah clearance.', 'id', {
 day: -2, time: '15:20:00.000Z',
 translation: { en: 'We are ready to receive in Jakarta after clearance.', de: 'Wir sind bereit, nach der Abfertigung in Jakarta zu empfangen.' }
 }),
 mk('p1', 'compliance', 'tm-siti', 'Kami sedang memeriksa dokumen impor.', 'id', {
 day: -1, time: '04:00:00.000Z',
 translation: { en: 'We are currently reviewing the import documents.', de: 'Wir prüfen gerade die Importdokumente.' },
 docRef: 'Import checklist.pdf'
 }),
 mk('p2', 'compliance', 'tm-anna', 'Können Sie uns die technischen Unterlagen schicken?', 'de', {
 day: -1, time: '12:00:00.000Z',
 translation: { en: 'Could you send us the technical documentation?', id: 'Bisakah Anda mengirimkan dokumen teknis kepada kami?' }
 }),
 // Direct messages for Markus → Budi and Markus → Andi stay empty so the cultural
 // adapt demo starts from a clean composer (no fictional DM history).
 ].filter(Boolean).concat(own);
 run.channelReadAt = {};
 return run.channelMessages;
 }

 /** Seeds sample messages in a demo run; removes them from a real run. */
function ensureDemoChannels(c, partnerId, atDay) {
 const demo = isDemoRun(c, partnerId); // before reading the run: every read stores a fresh copy
 const run = partnerRunFor(c, partnerId);
 const hasSamples = run.channelMessages.some(m => /^cm-demo/.test(m.id));
 if (!demo && hasSamples) run.channelMessages = run.channelMessages.filter(m => !/^cm-demo/.test(m.id));
 if (demo && !hasSamples) seedDemoChannels(c, partnerId, atDay);
 return demo !== hasSamples;
 }

 /* ——— Package 5: library docs, purchase orders, agreements ——— */

 function normalizeLibraryVersions(seed) {
 if (!Array.isArray(seed)) return [];
 return seed.slice(0, 8).map((v, i) => ({
 id: typeof v.id === 'string' && /^lv-[a-z0-9-]{2,20}$/.test(v.id) ? v.id : ('lv-' + (i + 1)),
 label: String(v.label || ('v' + (i + 1))).slice(0, 40),
 at: isoMoment(v.at) || new Date().toISOString(),
 by: typeof v.by === 'string' ? v.by.slice(0, 40) : ''
 }));
 }

 function normalizeLibraryDoc(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 if (!LIBRARY_FOLDERS.includes(seed.folder)) return null;
 const validId = typeof seed.id === 'string' && /^ld-[a-z0-9-]{2,28}$/.test(seed.id);
 const title = String(seed.title || '').trim().slice(0, 120);
 if (!title) return null;
 return {
 id: validId ? seed.id : ('ld-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
 title,
 folder: seed.folder,
 status: LIBRARY_STATUSES.includes(seed.status) ? seed.status : 'available',
 visibility: LIBRARY_VIS.includes(seed.visibility) ? seed.visibility : 'shared',
 memberId: typeof seed.memberId === 'string' ? seed.memberId.slice(0, 40) : '',
 reviewerId: typeof seed.reviewerId === 'string' ? seed.reviewerId.slice(0, 40) : '',
 format: String(seed.format || 'pdf').slice(0, 8).toLowerCase(),
 size: Math.max(0, Math.min(RUN_FILE_MAX_BYTES, Math.round(Number(seed.size) || 120000))),
 addedAt: isoMoment(seed.addedAt) || new Date().toISOString(),
 modifiedAt: isoMoment(seed.modifiedAt) || isoMoment(seed.addedAt) || new Date().toISOString(),
 runFileId: typeof seed.runFileId === 'string' ? seed.runFileId.slice(0, 40) : '',
 sample: seed.sample !== false,
 versions: normalizeLibraryVersions(seed.versions),
 aiSummary: String(seed.aiSummary || '').slice(0, 600),
 aiIssues: Array.isArray(seed.aiIssues) ? seed.aiIssues.map(x => String(x).slice(0, 160)).filter(Boolean).slice(0, 6) : []
 };
 }

 function libraryDocsFor(c, partnerId) {
 return partnerRunFor(c, partnerId).libraryDocs;
 }

 function findLibraryDoc(c, partnerId, docId) {
 return libraryDocsFor(c, partnerId).find(d => d.id === docId) || null;
 }

 function libraryDocsVisible(c, partnerId, member) {
 return libraryDocsFor(c, partnerId).filter(d => {
 if (d.visibility === 'shared') return true;
 if (!member) return false;
 const owner = partnerRunFor(c, partnerId).members.find(m => m.id === d.memberId);
 return owner && owner.companySide === member.companySide;
 });
 }

 function libraryStorageUsed(c, partnerId) {
 return libraryDocsFor(c, partnerId).reduce((n, d) => n + (d.size || 0), 0);
 }

 function addLibraryDoc(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.libraryDocs.length >= LIBRARY_DOCS_MAX) return null;
 const doc = normalizeLibraryDoc({
 ...seed,
 addedAt: seed.addedAt || new Date().toISOString(),
 modifiedAt: seed.modifiedAt || seed.addedAt || new Date().toISOString()
 });
 if (!doc) return null;
 run.libraryDocs.unshift(doc);
 return doc;
 }

 function updateLibraryDoc(c, partnerId, docId, patch = {}) {
 const doc = findLibraryDoc(c, partnerId, docId);
 if (!doc) return null;
 if (patch.title != null) doc.title = String(patch.title).trim().slice(0, 120) || doc.title;
 if (LIBRARY_FOLDERS.includes(patch.folder)) doc.folder = patch.folder;
 if (LIBRARY_STATUSES.includes(patch.status)) doc.status = patch.status;
 if (LIBRARY_VIS.includes(patch.visibility)) doc.visibility = patch.visibility;
 if (typeof patch.reviewerId === 'string') doc.reviewerId = patch.reviewerId.slice(0, 40);
 if (typeof patch.memberId === 'string') doc.memberId = patch.memberId.slice(0, 40);
 doc.modifiedAt = new Date().toISOString();
 return doc;
 }

 function demoLibraryAi(title) {
 const t = String(title || '');
 if (/distribution agreement/i.test(t)) {
 return {
 aiSummary: 'Simulated analysis: distribution territory and payment terms are present; liability for defective goods needs clearer wording before signature.',
 aiIssues: ['Delivery responsibilities need clarification', 'Quality defect liability incomplete', 'Dispute resolution clause needs review']
 };
 }
 if (/import/i.test(t)) {
 return {
 aiSummary: 'Simulated analysis: import checklist references API-U and origin proof; packing list cross-check still open.',
 aiIssues: ['Origin proof not attached', 'HS / BTKI line to confirm with customs specialist']
 };
 }
 return {
 aiSummary: 'Simulated analysis: document structure looks complete for demo purposes. No live model was used.',
 aiIssues: ['Confirm latest revision with the uploader', 'Cross-check against the related purchase order']
 };
 }

 function seedDemoLibrary(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.libraryDocs.some(d => /^ld-demo/.test(d.id))) return run.libraryDocs;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const mk = (id, title, folder, memberId, status, visibility, extra = {}) => {
 const ai = demoLibraryAi(title);
 return normalizeLibraryDoc({
 id: 'ld-demo-' + id,
 title,
 folder,
 memberId,
 status,
 visibility,
 format: extra.format || 'pdf',
 size: extra.size || 180000,
 reviewerId: extra.reviewerId || '',
 addedAt: at(extra.day || -2) + 'T10:00:00.000Z',
 modifiedAt: at(extra.mod || extra.day || -1) + 'T14:00:00.000Z',
 sample: true,
 versions: extra.versions || [{ id: 'lv-1', label: 'v1', at: at((extra.day || -2) - 2) + 'T09:00:00.000Z', by: memberId }],
 aiSummary: ai.aiSummary,
 aiIssues: ai.aiIssues
 });
 };
 run.libraryDocs = [
 mk('1', 'Brake Pad Technical Specifications.pdf', 'technical', 'tm-anna', 'approved', 'shared', { day: -5, size: 420000, versions: [
 { id: 'lv-a1', label: 'v1', at: at(-8) + 'T09:00:00.000Z', by: 'tm-anna' },
 { id: 'lv-a2', label: 'v2', at: at(-5) + 'T10:00:00.000Z', by: 'tm-anna' }
 ] }),
 mk('2', 'Product Compatibility Sheet.xlsx', 'technical', 'tm-anna', 'available', 'shared', { day: -4, format: 'xlsx', size: 96000 }),
 mk('3', 'Import Documentation.pdf', 'certificates', 'tm-siti', 'under_review', 'shared', { day: -2, reviewerId: 'tm-anna' }),
 mk('4', 'Distribution Agreement v2.pdf', 'contracts', 'tm-markus', 'awaiting_expert', 'shared', { day: -3, size: 510000, versions: [
 { id: 'lv-d1', label: 'v1', at: at(-10) + 'T11:00:00.000Z', by: 'tm-markus' },
 { id: 'lv-d2', label: 'v2', at: at(-3) + 'T11:00:00.000Z', by: 'tm-markus' }
 ] }),
 mk('5', 'Internal Pricing Strategy.xlsx', 'commercial', 'tm-markus', 'available', 'private', { day: -6, format: 'xlsx', size: 88000 }),
 mk('6', 'First Shipment Packing List.pdf', 'orders', 'tm-thomas', 'draft', 'shared', { day: -1, size: 140000 })
 ].filter(Boolean);
 return run.libraryDocs;
 }

 function ensureDemoLibrary(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.libraryDocs.some(d => /^ld-demo/.test(d.id))) return false;
 seedDemoLibrary(c, partnerId, atDay);
 return true;
 }

 function normalizePurchaseOrder(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 // A sample product, or a product of the case with its name.
 const productId = typeof seed.productId === 'string' && /^[a-z0-9_-]{2,40}$/i.test(seed.productId) ? seed.productId : '';
 const productName = String(seed.productName || '').trim().slice(0, 80);
 if (!PO_PRODUCTS.includes(productId) && !productName) return null;
 const validId = typeof seed.id === 'string' && PO_ID.test(seed.id);
 const qty = Math.max(1, Math.min(100000, Math.round(Number(seed.quantity) || 1)));
 const unit = Math.max(0, Math.min(100000, Number(seed.unitPrice) || 0));
 let stage = Number(seed.stage);
 if (!Number.isFinite(stage)) stage = 0;
 stage = Math.max(0, Math.min(PO_STAGES.length - 1, Math.round(stage)));
 const status = PO_STATUSES.includes(seed.status) ? seed.status : 'awaiting_confirmation';
 const paperTasks = {};
 if (seed.paperTasks && typeof seed.paperTasks === 'object') {
 Object.keys(seed.paperTasks).filter(k => PO_PAPER_KEY.test(k) && typeof seed.paperTasks[k] === 'string').slice(0, 40)
 .forEach(k => { paperTasks[k] = seed.paperTasks[k].slice(0, 40); });
 }
 return {
 id: validId ? seed.id : ('po-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 ref: String(seed.ref || '').slice(0, 40) || 'PO-NEW',
 productId,
 productName,
 family: String(seed.family || PO_PRODUCT_FAMILY[productId] || '').slice(0, 40),
 quantity: qty,
 unitPrice: unit,
 currency: seed.currency === 'IDR' ? 'IDR' : 'EUR',
 status,
 stage,
 ownerId: typeof seed.ownerId === 'string' ? seed.ownerId.slice(0, 40) : '',
 expectedDelivery: isoDay(seed.expectedDelivery),
 notes: String(seed.notes || '').slice(0, 500),
 docIds: Array.isArray(seed.docIds) ? seed.docIds.filter(id => typeof id === 'string').slice(0, 12) : [],
 taskIds: Array.isArray(seed.taskIds) ? seed.taskIds.filter(id => typeof id === 'string').slice(0, 40) : [],
 paperTasks,
 goodsCheck: PO_GOODS_CHECK.includes(seed.goodsCheck) ? seed.goodsCheck : '',
 shipmentRef: String(seed.shipmentRef || '').slice(0, 60), // only read once, by linkOrderShipments
 createdAt: isoMoment(seed.createdAt) || new Date().toISOString(),
 updatedAt: isoMoment(seed.updatedAt) || isoMoment(seed.createdAt) || new Date().toISOString(),
 // Entries say which step was reached, so they can be shown in every language. text: entries saved earlier.
 history: Array.isArray(seed.history) ? seed.history.slice(-20).map(h => ({
 at: isoMoment(h.at) || new Date().toISOString(),
 step: h.step === 'created' || PO_STAGES.includes(h.step) ? h.step : '',
 missing: Math.max(0, Math.min(99, Math.round(Number(h.missing) || 0))),
 text: String(h.text || '').slice(0, 160),
 memberId: typeof h.memberId === 'string' ? h.memberId.slice(0, 40) : ''
 })) : []
 };
 }

 /** An order and its shipment are one thing: the shipment names its order. Older orders only named a shipment reference. */
 function linkOrderShipments(run) {
 run.purchaseOrders.forEach(o => {
 if (!o.shipmentRef) return;
 const sh = run.shipments.find(x => x.ref === o.shipmentRef && !x.orderId);
 if (sh && !run.shipments.some(x => x.orderId === o.id)) sh.orderId = o.id;
 o.shipmentRef = '';
 });
 return run;
 }

 function purchaseOrdersFor(c, partnerId) {
 return partnerRunFor(c, partnerId).purchaseOrders;
 }

 function findPurchaseOrder(c, partnerId, orderId) {
 return purchaseOrdersFor(c, partnerId).find(o => o.id === orderId) || null;
 }

 function poStatusFromStage(stage) {
 if (stage >= 7) return 'delivered';
 if (stage >= 5) return 'in_transit';
 if (stage >= 1) return 'in_preparation';
 return 'awaiting_confirmation';
 }

 function addPurchaseOrder(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.purchaseOrders.length >= PO_MAX) return null;
 const n = run.purchaseOrders.length + 1;
 const order = normalizePurchaseOrder({
 ...seed,
 ref: seed.ref || ('PO-' + String(n).padStart(3, '0')),
 createdAt: seed.createdAt || new Date().toISOString(),
 updatedAt: new Date().toISOString(),
 history: seed.history || [{ at: new Date().toISOString(), step: 'created', memberId: seed.ownerId || '' }]
 });
 if (!order) return null;
 run.purchaseOrders.unshift(order);
 if (!run.shipments.some(sh => sh.orderId === order.id)) run.shipments.push(normalizeShipment({ ref: nextShipmentRef(run), orderId: order.id }));
 return order;
 }

 function nextShipmentRef(run) {
 const used = run.shipments.map(sh => Number((/^SH-(\d+)$/.exec(sh.ref) || [])[1]) || 0);
 return 'SH-' + String(Math.max(0, ...used) + 1).padStart(3, '0');
 }

 /* ——— The papers of an order ———
  * Every order step has its papers. Company, product and agreement papers come from the one document list,
  * the others from the order's own shipment. The app only warns: the user can always continue. */

 /** Step in which a shipment paper is needed (index in PO_STAGES). */
 const PO_SHIP_STAGE = { btki: 1, cn: 1, lartas: 1, sni: 1, invoice: 3, packing: 3, export_decl: 4, transport: 5, import_decl: 6, origin_id: 6, origin_eu: 6 };
 /** Responsible side as in trade-data.js (stage C): the importer looks after the import side, the exporter after the rest. */
 const PO_IMPORTER_ITEMS = ['btki', 'cn', 'lartas', 'sni', 'import_decl'];

 function orderShipment(run, orderId) {
 return run.shipments.find(sh => sh.orderId === orderId) || null;
 }

 function shipRequest(c, partnerId, shipmentId, key) {
 const list = (c.documentRequests && c.documentRequests[Number(partnerId)]) || [];
 return list.find(r => r.status !== 'closed' && r.itemId === 'ship:' + shipmentId + ':' + key) || null;
 }

 /**
 * Papers of one order, in step order: { key, kind: 'doc' | 'ship' | 'goods', stage, owner, state, def, value }.
 * state: ok | missing | asked | expired | idle (only needed in some cases) | info (a rule to know, nothing to tick).
 */
 function orderPapers(c, partnerId, orderId, today) {
 const list = documentList(c, partnerId, today);
 const run = partnerRunFor(c, partnerId);
 const order = run.purchaseOrders.find(o => o.id === orderId);
 if (!order) return [];
 const stored = orderShipment(run, orderId);
 const shipment = stored || normalizeShipment({ orderId });
 const weShip = caseShipsGoods(c);
 const sniApplies = shipment.items.sni === 'yes';
 const papers = [];
 list.forEach(def => {
 if (DOC_TEST_PREP[order.family] && def.id.startsWith('test_') && def.id !== 'test_' + order.family) return;
 const stage = def.group !== 'product' ? 0 : def.id === 'specs' ? 1 : 2;
 const needed = !def.conditional || (def.id === 'sni_cert' && sniApplies);
 const state = def.status === 'received' ? (def.expiry === 'expired' ? 'expired' : 'ok')
 : def.status === 'asked' ? 'asked' : def.status === 'stated' ? 'missing'
 : def.status === 'missing' && needed ? 'missing' : 'idle';
 papers.push({ key: 'doc:' + def.id, kind: 'doc', stage, owner: def.owner, state, def, value: def.status });
 });
 shipmentChecklist(c, shipment).forEach(def => {
 const value = shipment.items[def.key] || (def.kind === 'question' ? 'unsure' : 'open');
 const owner = PO_IMPORTER_ITEMS.includes(def.key) === weShip ? 'partner' : 'us';
 const req = stored && shipRequest(c, partnerId, stored.id, def.key);
 const state = def.kind === 'info' ? 'info' : !['open', 'unsure'].includes(value) ? 'ok'
 : req && req.status === 'requested' ? 'asked' : 'missing';
 papers.push({ key: 'ship:' + def.key, kind: 'ship', stage: PO_SHIP_STAGE[def.key], owner, state, def, value });
 });
 papers.push({ key: 'goods', kind: 'goods', stage: PO_STAGES.length - 1, owner: weShip ? 'partner' : 'us', state: order.goodsCheck ? 'ok' : 'missing', def: null, value: order.goodsCheck });
 return papers.sort((a, b) => a.stage - b.stage);
 }

 const PAPER_GAPS = ['missing', 'asked', 'expired'];

 /** What is still missing for the current step (now) and from the steps before it (earlier). */
 function orderCheck(c, partnerId, orderId, today) {
 const papers = orderPapers(c, partnerId, orderId, today);
 const order = findPurchaseOrder(c, partnerId, orderId);
 if (!order) return null;
 // Delivered before orders had papers: there is nothing to ask for.
 const archived = order.stage === PO_STAGES.length - 1 && !orderShipment(partnerRunFor(c, partnerId), orderId);
 const gaps = archived ? [] : papers.filter(p => PAPER_GAPS.includes(p.state));
 return { stage: order.stage, archived, papers, now: gaps.filter(p => p.stage === order.stage), earlier: gaps.filter(p => p.stage < order.stage) };
 }

 /** Open papers of a shipment. With an order only those of the steps reached so far. */
 function shipmentOpenNow(c, partnerId, shipment) {
 const open = shipmentOpenItems(c, shipment);
 if (!shipment.orderId) return open.length;
 const order = findPurchaseOrder(c, partnerId, shipment.orderId);
 return order ? open.filter(i => PO_SHIP_STAGE[i.key] <= order.stage).length : open.length;
 }

 /** Status of a shipment paper or of the goods check. Papers of the document list are set with setDocumentStatus. */
 function setOrderPaper(c, partnerId, orderId, key, value) {
 const run = partnerRunFor(c, partnerId);
 const order = run.purchaseOrders.find(o => o.id === orderId);
 if (!order) return null;
 if (key === 'goods') {
 if (!PO_GOODS_CHECK.includes(value)) return null;
 order.goodsCheck = value;
 return order;
 }
 if (!/^ship:/.test(key)) return null;
 const sh = ensureOrderShipment(run, orderId);
 const item = key.slice(5);
 if (!setShipmentItem(c, partnerId, sh.id, item, value)) return null;
 const req = shipRequest(c, partnerId, sh.id, item);
 if (req) req.status = value === 'open' ? 'requested' : value === 'na' ? 'closed' : 'received';
 return findPurchaseOrder(c, partnerId, orderId);
 }

 /** The shipment of an order; orders saved before orders had papers get one when it is first needed. */
 function ensureOrderShipment(run, orderId) {
 let sh = orderShipment(run, orderId);
 if (!sh) {
 sh = normalizeShipment({ ref: nextShipmentRef(run), orderId });
 run.shipments.push(sh);
 }
 return sh;
 }

 function ensureShipmentForOrder(c, partnerId, orderId) {
 const run = partnerRunFor(c, partnerId);
 return run.purchaseOrders.some(o => o.id === orderId) ? ensureOrderShipment(run, orderId) : null;
 }

 /** A board task that belongs to an order, and to one of its papers when paperKey is given. One open task per paper. */
 function addOrderTask(c, partnerId, orderId, paperKey, seed) {
 const before = findPurchaseOrder(c, partnerId, orderId);
 if (!before) return null;
 const linked = paperKey && before.paperTasks[paperKey] && findBoardTask(c, partnerId, before.paperTasks[paperKey]);
 if (linked && linked.status !== 'done') return null;
 const task = addBoardTask(c, partnerId, seed);
 if (!task) return null;
 const order = findPurchaseOrder(c, partnerId, orderId);
 order.taskIds = [...order.taskIds, task.id].slice(-40);
 if (paperKey) order.paperTasks[paperKey] = task.id;
 return task;
 }

 /** The open task about one Readiness question: on the Task Board, or in the follow-up list before the agreement. */
 function readinessTask(c, partnerId, itemId) {
 const id = Number(partnerId);
 const signed = isRunUnlocked(c, id);
 const board = signed && (((c.partnerRun || {})[id] || {}).boardTasks || []).find(x => x && x.itemId === itemId && x.status !== 'done');
 if (board) return { place: 'board', task: board };
 const action = (c.followUpTasks || []).find(x => !(signed && x.movedTo) && x.itemId === itemId && x.source !== 'document_request' && Number(x.partnerId) === id
 && ['open', 'in_progress'].includes(normalizeFollowActionStatus(x.status)));
 return action ? { place: 'actions', task: action } : null;
 }

 /** One task per question. It stays private: what we doubt about a partner is not shown to the partner. */
 function addReadinessTask(c, partnerId, itemId, seed) {
 if (!itemId || readinessTask(c, partnerId, itemId)) return null;
 if (isRunUnlocked(c, partnerId)) {
 const task = addBoardTask(c, partnerId, { ...seed, itemId, visibility: 'private' });
 return task && { place: 'board', task };
 }
 const task = makeFollowUpTask({ ...seed, status: 'open', partnerId, itemId, source: 'readiness' });
 c.followUpTasks.push(task);
 return { place: 'actions', task };
 }

 /** After every change: an answered question closes its task. A question that opens again can get a new one. */
 function syncReadinessTasks(c) {
 if (!c || !c.partnerReadiness) return;
 Object.keys(c.partnerReadiness).forEach(id => {
 (c.partnerReadiness[id].items || []).forEach(item => {
 if (!['confirmed', 'not_applicable'].includes(assessmentResponseFromItem(item))) return;
 const open = readinessTask(c, id, item.id);
 if (!open) return;
 open.task.status = open.place === 'board' ? 'done' : 'completed';
 open.task.updatedAt = new Date().toISOString();
 });
 });
 }

 const ACTION_TO_BOARD = { open: 'todo', in_progress: 'in_progress', completed: 'done' };
 const BOARD_TO_ACTION = { backlog: 'open', todo: 'open', in_progress: 'in_progress', review: 'in_progress', done: 'completed' };

 /**
 * After every change: one chat, one task list and one list of meeting results per partner.
 * Before the agreement these are the first-contact chat, the follow-up tasks and the meeting results; once it is
 * signed, each of them moves into the channel "general", the Task Board and the meeting notes. The old record
 * stays and remembers where it went, so nothing is lost or moved twice. Moved tasks and notes start private.
 * Returns how many records moved.
 */
 function syncWorkspaceLists(c) {
 if (!c || !c.partnerFollowUp) return 0;
 let moved = 0;
 const movedTasks = {}; // marked at the end: reading a run stores fresh copies of the lists
 const movedResults = {};
 const current = c.selectedPartners && c.selectedPartners[0] != null ? Number(c.selectedPartners[0]) : null;
 Object.keys(c.partnerFollowUp).map(Number).filter(id => isRunUnlocked(c, id)).forEach(id => {
 const conv = (c.conversations || {})[id];
 const waiting = ((conv && conv.messages) || []).filter(m => m && m.text && !m.moved);
 // The sample greeting alone is not a conversation.
 if (waiting.some(m => !String(m.id).startsWith('seed-'))) {
 waiting.forEach((m, i) => {
 const done = addChannelMessage(c, id, { id: ('cm-fc-' + i + '-' + String(m.id).toLowerCase().replace(/[^a-z0-9-]/g, '')).slice(0, 31), channelId: 'general', side: m.from === 'me' ? 'us' : 'partner', text: m.text, at: m.ts });
 if (done) { m.moved = true; moved++; }
 });
 const run = partnerRunFor(c, id);
 run.channelMessages.sort((a, b) => String(a.at).localeCompare(String(b.at)));
 }
 (c.followUpTasks || []).filter(x => !x.movedTo && (x.partnerId == null ? id === current : Number(x.partnerId) === id)).forEach(x => {
 const status = ACTION_TO_BOARD[normalizeFollowActionStatus(x.status)];
 if (!status) return; // cancelled
 const title = x.title || x.text || '';
 const same = x.itemId && x.source !== 'document_request' ? boardTasksFor(c, id).find(b => b.itemId === x.itemId && b.status !== 'done') : null;
 const task = same || addBoardTask(c, id, {
 title,
 description: [title.length > 160 ? title : '', x.description, x.notes].filter(Boolean).join('\n\n'),
 status,
 priority: x.priority,
 deadline: x.deadline,
 category: x.itemId ? 'compliance' : 'general',
 itemId: x.source === 'document_request' ? '' : x.itemId || '',
 followUpTaskId: String(x.id),
 visibility: 'private'
 });
 if (task) { movedTasks[x.id] = task.id; moved++; }
 });
 (c.partnerFollowUp[id].outcomes || []).filter(o => !o.movedTo).forEach(o => {
 const note = addMeetingNote(c, id, {
 date: o.date, meetingId: o.meetingId,
 agreed: [...new Set([o.summary, o.topics, o.decisions].filter(Boolean))].join('\n\n'),
 next: o.nextSteps, visibility: 'private'
 });
 movedResults[o.id] = note.id; moved++;
 });
 });
 (c.followUpTasks || []).filter(x => movedTasks[x.id]).forEach(x => { x.movedTo = movedTasks[x.id]; });
 Object.values(c.partnerFollowUp).flatMap(f => f.outcomes || []).filter(o => movedResults[o.id]).forEach(o => { o.movedTo = movedResults[o.id]; });
 syncReadinessTasks(c);
 // If the agreement is taken back, the follow-up list shows where the work stood.
 (c.followUpTasks || []).filter(x => x.movedTo).forEach(x => {
 const task = Object.values(c.partnerRun || {}).flatMap(r => (r && r.boardTasks) || []).find(b => b && b.id === x.movedTo);
 if (task && BOARD_TO_ACTION[task.status]) x.status = BOARD_TO_ACTION[task.status];
 });
 return moved;
 }

 /** After every change: a received request ticks the shipment paper, and a paper that is there closes its task. */
 function syncOrders(c, today) {
 if (!c || !c.partnerRun) return;
 Object.keys(c.partnerRun).forEach(id => {
 const stored = c.partnerRun[id];
 if (!stored || !Array.isArray(stored.purchaseOrders)) return;
 (stored.shipments || []).filter(sh => sh && sh.orderId).forEach(sh => {
 ((c.documentRequests || {})[id] || []).forEach(r => {
 const key = r.status === 'received' && String(r.itemId || '').startsWith('ship:' + sh.id + ':') ? r.itemId.split(':')[2] : '';
 const value = key && (sh.items || {})[key];
 if (key && (!value || value === 'open')) setShipmentItem(c, id, sh.id, key, 'done');
 });
 });
 stored.purchaseOrders.filter(o => o && o.paperTasks && Object.keys(o.paperTasks).length).map(o => o.id).forEach(orderId => {
 const there = new Set(orderPapers(c, id, orderId, today).filter(p => p.state === 'ok').map(p => p.key));
 const order = findPurchaseOrder(c, id, orderId);
 Object.keys(order.paperTasks).filter(k => there.has(k)).forEach(k => {
 updateBoardTask(c, id, order.paperTasks[k], { status: 'done' });
 delete findPurchaseOrder(c, id, orderId).paperTasks[k];
 });
 });
 });
 }

 /**
 * Next step of an order. With papers missing it returns null unless opts.anyway is set: the user decides,
 * and the number of missing papers is kept in the history.
 */
 function advancePurchaseOrder(c, partnerId, orderId, memberId, opts = {}) {
 const check = orderCheck(c, partnerId, orderId, opts.today);
 const order = findPurchaseOrder(c, partnerId, orderId);
 if (!order || order.status === 'cancelled' || order.stage >= PO_STAGES.length - 1) return null;
 const missing = check.now.length + check.earlier.length;
 if (missing && !opts.anyway) return null;
 order.stage += 1;
 order.status = poStatusFromStage(order.stage);
 order.updatedAt = new Date().toISOString();
 order.history.push({ at: order.updatedAt, step: PO_STAGES[order.stage], missing, text: '', memberId: memberId || '' });
 if (order.status === 'delivered' && partnerRunFor(c, partnerId).milestones.first_shipment.status !== 'done') {
 setRunMilestone(c, partnerId, 'first_shipment', 'status', 'done');
 }
 return findPurchaseOrder(c, partnerId, orderId);
 }

 function orderStats(c, partnerId) {
 const list = purchaseOrdersFor(c, partnerId);
 const issues = orderIssuesFor(c, partnerId).filter(q => q.status === 'open');
 return {
 active: list.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length,
 awaiting_confirmation: list.filter(o => o.status === 'awaiting_confirmation').length,
 in_preparation: list.filter(o => o.status === 'in_preparation').length,
 in_transit: list.filter(o => o.status === 'in_transit').length,
 delivered: list.filter(o => o.status === 'delivered').length,
 outstanding_issues: issues.length
 };
 }

 function seedDemoOrders(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.purchaseOrders.some(o => /^po-demo/.test(o.id))) return run.purchaseOrders;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const docs = run.libraryDocs;
 const docId = title => (docs.find(d => d.title === title) || {}).id || '';
 run.purchaseOrders = [
 normalizePurchaseOrder({
 id: 'po-demo-1', ref: 'PO-001', productId: 'brake_pads', quantity: 500, unitPrice: 15, currency: 'EUR',
 status: 'in_preparation', stage: 2, ownerId: 'tm-thomas', expectedDelivery: at(14),
 notes: 'Initial distributor evaluation order', shipmentRef: 'SH-002', taskIds: ['bt-demo-4'],
 docIds: [docId('Brake Pad Technical Specifications.pdf'), docId('First Shipment Packing List.pdf')].filter(Boolean),
 createdAt: at(-12) + 'T09:00:00.000Z', updatedAt: at(-1) + 'T11:00:00.000Z',
 history: [
 { at: at(-12) + 'T09:00:00.000Z', step: 'created', memberId: 'tm-markus' },
 { at: at(-10) + 'T10:00:00.000Z', step: 'preparation', memberId: 'tm-budi' },
 { at: at(-3) + 'T09:00:00.000Z', step: 'quality', memberId: 'tm-thomas' }
 ]
 }),
 normalizePurchaseOrder({
 id: 'po-demo-2', ref: 'PO-002', productId: 'oil_filters', quantity: 1000, unitPrice: 4.8, currency: 'EUR',
 status: 'awaiting_confirmation', stage: 0, ownerId: 'tm-budi', expectedDelivery: at(28),
 notes: 'Volume trial for filtration line', createdAt: at(-4) + 'T08:00:00.000Z', updatedAt: at(-4) + 'T08:00:00.000Z',
 history: [{ at: at(-4) + 'T08:00:00.000Z', step: 'created', memberId: 'tm-budi' }]
 }),
 normalizePurchaseOrder({
 id: 'po-demo-3', ref: 'PO-003', productId: 'shock_absorbers', quantity: 200, unitPrice: 60, currency: 'EUR',
 status: 'in_transit', stage: 5, ownerId: 'tm-thomas', expectedDelivery: at(5), shipmentRef: 'SH-003',
 createdAt: at(-20) + 'T09:00:00.000Z', updatedAt: at(-2) + 'T16:00:00.000Z',
 history: [
 { at: at(-20) + 'T09:00:00.000Z', step: 'created', memberId: 'tm-markus' },
 { at: at(-2) + 'T16:00:00.000Z', step: 'transit', memberId: 'tm-thomas' }
 ]
 }),
 normalizePurchaseOrder({
 id: 'po-demo-4', ref: 'PO-004', productId: 'brake_pads', quantity: 500, unitPrice: 15, currency: 'EUR',
 status: 'delivered', stage: 7, ownerId: 'tm-andi', expectedDelivery: at(-4), shipmentRef: 'SH-001', goodsCheck: 'problem',
 createdAt: at(-40) + 'T09:00:00.000Z', updatedAt: at(-4) + 'T12:00:00.000Z',
 history: [{ at: at(-4) + 'T12:00:00.000Z', step: 'delivered', memberId: 'tm-andi' }]
 })
 ].filter(Boolean);
 // Pad delivered count toward demo dashboard (7 delivered including PO-004)
 for (let i = 5; i <= 10; i += 1) {
 run.purchaseOrders.push(normalizePurchaseOrder({
 id: 'po-demo-' + i, ref: 'PO-' + String(i).padStart(3, '0'), productId: i % 2 ? 'oil_filters' : 'brake_pads',
 quantity: 100 * i, unitPrice: 10, currency: 'EUR', status: 'delivered', stage: 7,
 ownerId: 'tm-thomas', expectedDelivery: at(-30 - i),
 createdAt: at(-60 - i) + 'T09:00:00.000Z', updatedAt: at(-30 - i) + 'T12:00:00.000Z',
 history: [{ at: at(-30 - i) + 'T12:00:00.000Z', step: 'delivered', memberId: 'tm-thomas' }]
 }));
 }
 // Each sample order up to the step it has reached: delivered, in quality check, on its way without a transport document.
 const samples = [['SH-001', 7, -20, -5], ['SH-002', 1, 10, 35], ['SH-003', 4, -12, 3]];
 samples.forEach(([ref, upTo, ship, clear]) => {
 let sh = run.shipments.find(x => x.ref === ref);
 if (!sh) {
 sh = normalizeShipment({ ref, shipDate: at(ship), clearanceDate: at(clear) });
 run.shipments.push(sh);
 }
 const order = run.purchaseOrders.find(o => o.shipmentRef === ref);
 sh.orderId = order.id;
 order.shipmentRef = '';
 shipmentChecklist(c, sh).filter(def => def.kind !== 'info' && PO_SHIP_STAGE[def.key] <= upTo && !(ref === 'SH-002' && def.key === 'lartas'))
 .forEach(def => { sh.items[def.key] = def.kind === 'question' ? 'no' : 'done'; });
 });
 return run.purchaseOrders;
 }

 /** Problems of one order; they are entries of the one quality list. */
 function orderIssuesFor(c, partnerId, orderId) {
 return partnerRunFor(c, partnerId).quality.filter(q => q.orderId && (!orderId || q.orderId === orderId));
 }

 /** Earlier versions kept order problems in a second list. */
 function qualityFromOrderIssue(i) {
 return normalizeQualityEntry({
 id: 'qe-' + String(i.id || '').replace(/[^a-z0-9]/g, '').slice(0, 20),
 date: String(i.createdAt || '').slice(0, 10), type: i.type, orderId: i.orderId, quantity: i.quantity,
 problem: i.description, status: i.status === 'closed' ? 'closed' : 'open', taskId: i.taskId
 });
 }

 function seedDemoOrderIssues(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.quality.some(q => /^qe-oidemo/.test(q.id))) return run.quality;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 run.quality = [
 normalizeQualityEntry({ id: 'qe-oidemo1', date: at(-2), type: 'product_damage', orderId: 'po-demo-4', quantity: 15, problem: 'Packaging damaged during transport — 15 brake-pad sets affected.' }),
 normalizeQualityEntry({ id: 'qe-oidemo2', date: at(-1), type: 'missing_docs', orderId: 'po-demo-1', problem: 'Import documentation still under review for the trial order.' }),
 ...run.quality
 ];
 return run.quality;
 }

 function normalizeOpsAgreement(seed = {}) {
 if (!seed || typeof seed !== 'object') return null;
 const validId = typeof seed.id === 'string' && /^oa-[a-z0-9-]{2,28}$/.test(seed.id);
 const title = String(seed.title || '').trim().slice(0, 120);
 if (!title) return null;
 const approvals = seed.approvals && typeof seed.approvals === 'object' ? seed.approvals : {};
 return {
 id: validId ? seed.id : ('oa-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
 title,
 version: String(seed.version || 'V1').slice(0, 12),
 status: OPS_AGREEMENT_STATUSES.includes(seed.status) ? seed.status : 'draft',
 summary: String(seed.summary || '').slice(0, 600),
 commercial: String(seed.commercial || '').slice(0, 600),
 docId: typeof seed.docId === 'string' ? seed.docId.slice(0, 40) : '',
 negotiation: Array.isArray(seed.negotiation) ? seed.negotiation.slice(-12).map(n => ({
 at: isoMoment(n.at) || new Date().toISOString(),
 text: String(n.text || '').slice(0, 240),
 memberId: typeof n.memberId === 'string' ? n.memberId.slice(0, 40) : ''
 })) : [],
 diff: Array.isArray(seed.diff) ? seed.diff.map(d => ({
 field: String(d.field || '').slice(0, 80),
 from: String(d.from || '').slice(0, 120),
 to: String(d.to || '').slice(0, 120)
 })).slice(0, 8) : [],
 expertFindings: Array.isArray(seed.expertFindings) ? seed.expertFindings.map(f => ({
 topic: String(f.topic || '').slice(0, 80),
 finding: String(f.finding || '').slice(0, 160)
 })).slice(0, 8) : [],
 approvals: {
 us: !!approvals.us,
 partner: !!approvals.partner,
 usAt: isoMoment(approvals.usAt),
 partnerAt: isoMoment(approvals.partnerAt),
 usBy: typeof approvals.usBy === 'string' ? approvals.usBy.slice(0, 40) : '',
 partnerBy: typeof approvals.partnerBy === 'string' ? approvals.partnerBy.slice(0, 40) : ''
 },
 signedAt: isoMoment(seed.signedAt),
 createdAt: isoMoment(seed.createdAt) || new Date().toISOString()
 };
 }

 function opsAgreementsFor(c, partnerId) {
 return partnerRunFor(c, partnerId).opsAgreements;
 }

 function findOpsAgreement(c, partnerId, agreementId) {
 return opsAgreementsFor(c, partnerId).find(a => a.id === agreementId) || null;
 }

 function approveOpsAgreement(c, partnerId, agreementId, member) {
 const agr = findOpsAgreement(c, partnerId, agreementId);
 if (!agr || !member || member.role !== 'manager') return null;
 const side = member.companySide === 'partner' ? 'partner' : 'us';
 agr.approvals[side] = true;
 agr.approvals[side + 'At'] = new Date().toISOString();
 agr.approvals[side + 'By'] = member.id;
 if (agr.approvals.us && agr.approvals.partner && agr.status === 'management_approval') {
 agr.status = 'signed';
 }
 if (agr.status === 'expert_consultation' || agr.status === 'negotiation') {
 agr.status = 'management_approval';
 }
 return agr;
 }

 function signOpsAgreement(c, partnerId, agreementId) {
 const agr = findOpsAgreement(c, partnerId, agreementId);
 if (!agr) return null;
 if (!(agr.approvals.us && agr.approvals.partner)) return null;
 if (agr.status !== 'signed' && agr.status !== 'management_approval') return null;
 agr.status = 'active';
 agr.signedAt = new Date().toISOString();
 return agr;
 }

 function demoExpertContractReport() {
 return {
 title: 'International Trade & Contract Review (simulated)',
 findings: [
 { topic: 'Delivery responsibilities', finding: 'Needs clarification' },
 { topic: 'Payment conditions', finding: 'Clearly specified' },
 { topic: 'Quality responsibilities', finding: 'Additional detail recommended' },
 { topic: 'Dispute resolution', finding: 'Requires further review' }
 ],
 recommendation: 'Clarify responsibility for defective products before approving the distribution agreement.'
 };
 }

 function seedDemoAgreements(c, partnerId, atDay) {
 const run = partnerRunFor(c, partnerId);
 if (run.opsAgreements.some(a => /^oa-demo/.test(a.id))) return run.opsAgreements;
 const at = typeof atDay === 'function' ? atDay : n => localDay();
 const distDoc = (run.libraryDocs.find(d => /Distribution Agreement/i.test(d.title)) || {}).id || '';
 run.opsAgreements = [
 normalizeOpsAgreement({
 id: 'oa-demo-1', title: 'Distribution Agreement', version: 'V2', status: 'expert_consultation',
 summary: 'Framework for distributing ceramic brake pads and related aftermarket parts in Indonesia.',
 commercial: 'Trial: 500 brake-pad sets · Target landed terms under negotiation · EUR invoicing.',
 docId: distDoc,
 negotiation: [
 { at: at(-14) + 'T10:00:00.000Z', text: 'V1 shared for partner review', memberId: 'tm-markus' },
 { at: at(-9) + 'T11:00:00.000Z', text: 'Partner asked to clarify defect liability', memberId: 'tm-budi' },
 { at: at(-3) + 'T09:00:00.000Z', text: 'V2 prepared; expert review requested', memberId: 'tm-markus' }
 ],
 diff: [
 { field: 'Defect liability', from: 'Supplier bears all returns', to: 'Shared after incoming inspection window' },
 { field: 'Exclusivity', from: 'Nationwide exclusive', to: 'Non-exclusive for trial period' }
 ],
 expertFindings: demoExpertContractReport().findings,
 createdAt: at(-14) + 'T10:00:00.000Z'
 }),
 normalizeOpsAgreement({
 id: 'oa-demo-2', title: 'Confidentiality Agreement', version: 'V1', status: 'signed',
 summary: 'Mutual NDA covering technical drawings and commercial offers.',
 commercial: 'No price commitments.', signedAt: at(-20) + 'T12:00:00.000Z',
 approvals: { us: true, partner: true, usAt: at(-21) + 'T10:00:00.000Z', partnerAt: at(-20) + 'T12:00:00.000Z', usBy: 'tm-markus', partnerBy: 'tm-budi' },
 createdAt: at(-25) + 'T09:00:00.000Z'
 }),
 normalizeOpsAgreement({
 id: 'oa-demo-3', title: 'Commercial Terms', version: 'V3', status: 'negotiation',
 summary: 'Payment, Incoterms preference and reorder lead times.',
 commercial: 'Net 45 proposed · FCA origin under discussion.',
 negotiation: [{ at: at(-5) + 'T15:00:00.000Z', text: 'V3 circulated after commercial call', memberId: 'tm-markus' }],
 createdAt: at(-18) + 'T09:00:00.000Z'
 }),
 normalizeOpsAgreement({
 id: 'oa-demo-4', title: 'Product Quality Agreement', version: 'V1', status: 'draft',
 summary: 'Incoming inspection criteria and 8D expectations for serial supply.',
 commercial: 'Applies after trial order acceptance.',
 createdAt: at(-2) + 'T09:00:00.000Z'
 })
 ].filter(Boolean);
 return run.opsAgreements;
 }

 /** Sample orders, agreements and library files belong to demo runs (fictional team); a real company starts empty. */
 function isDemoRun(c, partnerId) {
 return partnerRunFor(c, partnerId).members.some(m => m.id === 'tm-markus');
 }

 /** Seeds a demo run once. In a real run it removes samples that earlier versions stored there. */
 function ensureDemoOps(c, partnerId, atDay) {
 const demo = isDemoRun(c, partnerId); // before reading the run: every read stores a fresh copy
 const run = partnerRunFor(c, partnerId);
 let changed = false;
 if (!demo) {
 [['libraryDocs', /^ld-demo/], ['purchaseOrders', /^po-demo/], ['quality', /^qe-oidemo/], ['opsAgreements', /^oa-demo/]].forEach(([key, sample]) => {
 const own = run[key].filter(x => !sample.test(x.id));
 if (own.length !== run[key].length) { run[key] = own; changed = true; }
 });
 return changed;
 }
 if (!run.libraryDocs.some(d => /^ld-demo/.test(d.id))) { seedDemoLibrary(c, partnerId, atDay); changed = true; }
 if (!run.purchaseOrders.some(o => /^po-demo/.test(o.id))) { seedDemoOrders(c, partnerId, atDay); seedDemoOrderIssues(c, partnerId, atDay); changed = true; }
 if (!run.opsAgreements.some(a => /^oa-demo/.test(a.id))) { seedDemoAgreements(c, partnerId, atDay); changed = true; }
 return changed;
 }

 function getMemberCulturalProfile(c, partnerId, memberId) {
 const run = partnerRunFor(c, partnerId);
 const m = run.members.find(x => x.id === memberId);
 return m ? normalizeCulturalProfile(m.culturalProfile) : emptyCulturalProfile();
 }

 function setMemberCulturalProfile(c, partnerId, memberId, profile) {
 const run = partnerRunFor(c, partnerId);
 const m = run.members.find(x => x.id === memberId);
 if (!m) return null;
 m.culturalProfile = normalizeCulturalProfile(profile);
 return m.culturalProfile;
 }

 function setMemberCulturalDim(c, partnerId, memberId, dim, value) {
 if (!CULTURE_DIMS.includes(dim)) return null;
 const opts = CULTURE_OPTIONS[dim] || [];
 if (!opts.includes(value)) return null;
 const profile = getMemberCulturalProfile(c, partnerId, memberId);
 profile[dim] = value;
 return setMemberCulturalProfile(c, partnerId, memberId, profile);
 }

 /** Other company's manager (or first other-side member) for compatibility demos. */
 function cultureComparePartner(c, partnerId, actor) {
 const run = partnerRunFor(c, partnerId);
 if (!actor) return null;
 const otherSide = actor.companySide === 'partner' ? 'us' : 'partner';
 const managers = run.members.filter(m => m.companySide === otherSide && m.role === 'manager');
 if (managers.length) return managers[0];
 return run.members.find(m => m.companySide === otherSide) || null;
 }

 function addCultureConflict(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 const entry = normalizeCultureConflict(seed);
 if (!entry) return null;
 run.cultureConflicts.push(entry);
 if (run.cultureConflicts.length > CULTURE_CONFLICTS_MAX) {
 run.cultureConflicts = run.cultureConflicts.slice(-CULTURE_CONFLICTS_MAX);
 }
 return entry;
 }

 function cultureConflictsFor(c, partnerId) {
 return partnerRunFor(c, partnerId).cultureConflicts.slice();
 }

 /** Simulated conflict guidance keys (i18n: ci_conflict_<template>_step_n). */
 function cultureConflictGuidance(template) {
 const t = CULTURE_CONFLICT_TEMPLATES.includes(template) ? template : 'communication';
 return {
 template: t,
 summaryKey: 'ci_conflict_' + t + '_summary',
 steps: [1, 2, 3].map(n => 'ci_conflict_' + t + '_step_' + n)
 };
 }

 /** Tip keys for contextual chips (differences only). */
 function cultureTipKeys(actorProfile, partnerProfile, limit) {
 const rows = compareCulturalProfiles(actorProfile, partnerProfile).filter(r => r.same === false);
 const n = typeof limit === 'number' ? limit : 2;
 return rows.slice(0, n).map(r => r.recKey).filter(Boolean);
 }

 /** Ensure demo colleagues carry cultural profiles after older LocalStorage loads. */
 function ensureDemoCulturalProfiles(c, partnerId) {
 const run = partnerRunFor(c, partnerId);
 let changed = false;
 run.members.forEach(m => {
 if (!/^tm-(markus|anna|thomas|budi|siti|andi)$/.test(m.id)) return;
 if (culturalProfileComplete(m.culturalProfile)) return;
 m.culturalProfile = demoCulturalProfileFor(m.id);
 changed = true;
 });
 return changed;
 }

 /** Two managers named from the companies — used when a partnership has no team yet. */
 function ensureWorkspaceTeam(c, partnerId, opts = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.members.length) return run;
 const usName = String(opts.companyName || 'Partnership Manager').slice(0, 80);
 const partnerName = String(opts.partnerName || 'Partner Manager').slice(0, 80);
 const usLang = opts.originCountry === 'Indonesia' ? 'id' : 'de';
 const partnerLang = opts.partnerCountry === 'Germany' ? 'de' : 'id';
 run.members = [
 normalizeRunMember({ id: 'tm-own', name: usName, companySide: 'us', department: 'Management', role: 'manager', lang: usLang, presentation: usLang === 'id' ? 'id_guided' : 'de_compact' }),
 normalizeRunMember({ id: 'tm-partner', name: partnerName, companySide: 'partner', department: 'Management', role: 'manager', lang: partnerLang, presentation: partnerLang === 'id' ? 'id_guided' : 'de_compact' })
 ];
 run.actingMemberId = run.members[0].id;
 return run;
 }

 function actingMember(c, partnerId) {
 const run = partnerRunFor(c, partnerId);
 if (!run.members.length) return null;
 const m = run.members.find(x => x.id === run.actingMemberId);
 return m || run.members[0];
 }

 function setActingMember(c, partnerId, memberId) {
 const run = partnerRunFor(c, partnerId);
 const m = run.members.find(x => x.id === memberId);
 if (!m) return null;
 run.actingMemberId = m.id;
 return m;
 }

 function addRunMember(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 if (run.members.length >= RUN_MEMBERS_MAX) return null;
 const member = normalizeRunMember(seed);
 if (!member.name) return null;
 run.members.push(member);
 return member;
 }

 function setRunMemberRole(c, partnerId, memberId, role) {
 if (!RUN_MEMBER_ROLES.includes(role)) return null;
 const run = partnerRunFor(c, partnerId);
 const m = run.members.find(x => x.id === memberId);
 if (!m) return null;
 m.role = role;
 return m;
 }

 function appendRunActivity(c, partnerId, seed = {}) {
 const run = partnerRunFor(c, partnerId);
 const entry = normalizeRunActivity(seed);
 run.activityLog.push(entry);
 if (run.activityLog.length > RUN_ACTIVITY_MAX) run.activityLog = run.activityLog.slice(-RUN_ACTIVITY_MAX);
 return entry;
 }

 /** Partnership Manager may invite; Member may not. Demo-only interface rule. */
 function memberCanInvite(member) {
 return !!(member && member.role === 'manager');
 }

 /** Notes visible to the acting company side (shared + own private). */
 function notesForMember(run, member) {
 const side = member && member.companySide === 'partner' ? 'partner' : 'us';
 return (run.notes || []).filter(n => {
 if (n.visibility !== 'private') return true;
 if (n.owner === 'both') return side === 'us';
 return n.owner === side;
 });
 }

 /** Activity lines visible to the acting company side. */
 function activityForMember(run, member) {
 const side = member && member.companySide === 'partner' ? 'partner' : 'us';
 return (run.activityLog || []).filter(a => a.visibility === 'shared' || a.visibility === side).slice().reverse();
 }

 /** Fictional partner for a demo case: a distribution partner in the target country, else any fictional one there. */
 function pickDemoPartner(companies, c) {
 const target = (c && c.targetCountry) || (c && c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 const pool = (companies || []).filter(co => /FICTIONAL/.test(co.name || '') && co.country === target);
 return pool.find(co => /distribution/i.test(co.type || '')) || pool[0] || null;
 }

 /**
 * Example company (landing page): fictional data in the earlier journey steps too, so a demo
 * shows a case in progress. Entry strategy chosen; partner readiness answered from the
 * partner's side as self-reported, nothing verified; document requests drafted from the
 * open gaps; then the running partnership (seedDemoPartnership). The connection
 * request is not sent yet: the page asks the user to send it, waits, then the
 * fictional partner accepts. Trade classification is left to the user: no customs
 * code is proposed on their behalf.
 */
 function seedDemoCase(c, partner, today) {
 if (!c || !partner) return null;
 ensureCaseShape(c);
 const id = Number(partner.id);
 const strategies = entryStrategiesForObjective(c.objective, c.targetCountry);
 if (!c.entryStrategy && strategies.length) c.entryStrategy = strategies[0].id;
 const country = partner.country || c.targetCountry;
 const opts = readinessOptsFor(partner, c);
 c.partnerReadiness[id] = c.partnerReadiness[id]
 ? migratePartnerReadiness(c.partnerReadiness[id], country, opts)
 : defaultPartnerReadiness(country, opts);
 const pattern = ['confirmed', 'confirmed', 'needs_verification', 'confirmed', 'missing'];
 (c.partnerReadiness[id].items || [])
 .filter(i => i.category !== 'post_appointment')
 .forEach((item, i) => applyAssessmentResponse(item, pattern[i % pattern.length]));
 syncDocumentRequestsFromGaps(c, id, country, opts);
 seedDemoPartnership(c, id, today);
 seedDemoFiles(c, id, today);
 return c;
 }

 /** Connection request for one partner: pending until they accept. Nothing is stored for a partner with no request. */
 function partnerConnectOf(c, partnerId) {
 if (!c || !c.partnerConnect || partnerId == null) return null;
 const cur = c.partnerConnect[String(Number(partnerId))];
 if (!cur || (cur.status !== 'pending' && cur.status !== 'accepted')) return null;
 return { status: cur.status, sentAt: cur.sentAt || '', acceptedAt: cur.acceptedAt || '', note: cur.note || '' };
 }

 function connectStamp(now) {
 return typeof now === 'string' && now.includes('T') ? now : new Date().toISOString();
 }

 /** Start a connection request. An accepted request stays accepted. */
 function beginPartnerConnect(c, partnerId, now, note) {
 ensureCaseShape(c);
 const key = String(Number(partnerId));
 if (c.partnerConnect[key] && c.partnerConnect[key].status === 'accepted') return partnerConnectOf(c, partnerId);
 c.partnerConnect[key] = {
 status: 'pending',
 sentAt: connectStamp(now),
 acceptedAt: '',
 note: String(note == null ? '' : note).trim().slice(0, 500)
 };
 return partnerConnectOf(c, partnerId);
 }

 /** The fictional partner accepts. No request means nothing changes. */
 function acceptPartnerConnect(c, partnerId, now) {
 ensureCaseShape(c);
 const key = String(Number(partnerId));
 const cur = c.partnerConnect[key];
 if (!cur || (cur.status !== 'pending' && cur.status !== 'accepted')) return null;
 if (cur.status !== 'accepted') {
 cur.status = 'accepted';
 cur.acceptedAt = connectStamp(now);
 }
 return partnerConnectOf(c, partnerId);
 }

 /**
 * Bring forward open readiness/doc-request actions into followUpTasks without duplicates.
 * Completing a follow-up task does NOT close readiness gaps.
 */
 function syncFollowUpActionsFromSources(c, partnerId, partnerCountry, opts = {}) {
 ensureCaseShape(c);
 const id = Number(partnerId);
 syncActionPlan(c, id, partnerCountry, opts);
 const pr = c.partnerReadiness[id];
 const actions = (pr?.actionPlan || []).filter(a => a.status !== 'completed' && !a.archived && a.source !== 'legacy_unanswered');
 let added = 0;
 actions.forEach(a => {
 const exists = (c.followUpTasks || []).some(t =>
 (t.actionPlanId && t.actionPlanId === a.id) ||
 (t.itemId && t.itemId === a.itemId && t.source === 'action_plan' && normalizeFollowActionStatus(t.status) !== 'cancelled')
 );
 if (exists) return;
 c.followUpTasks.push(makeFollowUpTask({
 title: a.title,
 text: a.title,
 description: a.description || '',
 owner: a.owner || '',
 deadline: a.deadline || '',
 priority: a.priority === 1 ? 'high' : a.priority === 3 ? 'low' : 'medium',
 partnerId: id,
 actionPlanId: a.id,
 itemId: a.itemId || null,
 source: 'action_plan',
 status: a.status === 'in_progress' ? 'in_progress' : 'open'
 }));
 added++;
 });
 const docs = documentRequestsForPartner(c, id).filter(d => d.status === 'draft' || d.status === 'requested');
 docs.forEach(d => {
 const exists = (c.followUpTasks || []).some(t =>
 t.docRequestId === d.id || (t.itemId === d.itemId && t.source === 'document_request' && normalizeFollowActionStatus(t.status) !== 'cancelled')
 );
 if (exists) return;
 c.followUpTasks.push(makeFollowUpTask({
 title: d.title || 'Document request',
 text: d.title || 'Document request',
 description: d.draftMessage || '',
 owner: 'Potential partner',
 partnerId: id,
 itemId: d.itemId || null,
 docRequestId: d.id,
 source: 'document_request',
 status: d.status === 'requested' ? 'in_progress' : 'open',
 priority: 'high'
 }));
 added++;
 });
 return { added, tasks: c.followUpTasks };
 }

 function statusLabel(st) {
 const map = {
 unknown: 'Not started',
 requested: 'Requested',
 supplied: 'Supplied',
 under_review: 'Under review',
 reviewed: 'Reviewed (not verified)',
 not_applicable: 'Not applicable',
 provided_unverified: 'Supplied'
 };
 return map[st] || st;
 }

 function buildGapAnalysis(c, companyId, partnerCountry, opts = {}) {
 ensureCaseShape(c);
 const country = partnerCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 const catalog = partnerReadinessCatalog(country, opts);
 const pr = c.partnerReadiness[companyId]
 ? migratePartnerReadiness(c.partnerReadiness[companyId], country, opts)
 : defaultPartnerReadiness(country, opts);
 const family = detectProductFamily(c.productDescription);
 const hints = productTradeHints(family, c.originCountry, c.targetCountry);
 const progress = assessmentProgress(pr);
 const rows = (pr.items || []).map(item => {
 const meta = catalog.find(x => x.id === item.id) || { title: item.id, question: '', hint: '', evidenceAsk: '', section: item.section };
 const status = normalizeReadyStatus(item.status);
 const response = assessmentResponseFromItem(item);
 const row = {
 id: item.id,
 title: meta.title,
 category: item.category,
 section: meta.section || item.section || 'commercial',
 status,
 statusLabel: statusLabel(status),
 response,
 answer: normalizeAnswer(item.answer),
 evidenceNote: item.evidenceNote || '',
 notes: item.notes || '',
 askPartner: item.askPartner || '',
 question: meta.question || '',
 hint: meta.hint || '',
 evidenceAsk: meta.evidenceAsk || '',
 nextAction: null
 };
 row.stage = assessmentStageForItem(item.id);
 row.reportLabel = reportStatusLabel(row);
 if (response === 'missing') {
 row.nextAction = meta.evidenceAsk || `Request evidence for: ${meta.title}`;
 } else if (response === 'needs_verification' || status === 'requested') {
 row.nextAction = meta.evidenceAsk || `Request supporting evidence for: ${meta.title}`;
 } else if (response === 'confirmed') {
 row.nextAction = `Keep on file (self-reported — not independently verified): ${meta.title}`;
 }
 return row;
 });
 // Gaps = explicitly assessed as missing. Unanswered ≠ gap.
 const missing = rows.filter(r =>
 r.category !== 'post_appointment' && r.response === 'missing'
 );
 const inReview = rows.filter(r =>
 r.category !== 'post_appointment' && r.response === 'needs_verification'
 );
 const confirmedReview = rows.filter(r => r.response === 'confirmed' && r.category !== 'post_appointment');
 const unanswered = rows.filter(r => !r.response && r.category !== 'post_appointment');
 const ok = rows.filter(r => ['reviewed', 'not_applicable'].includes(r.status) || r.response === 'not_applicable');
 const later = rows.filter(r => r.category === 'post_appointment' && r.response !== 'not_applicable' && r.status !== 'reviewed');
 const risks = [];
 if (missing.some(m => m.id === 'api_u' || m.id === 'eori' || m.id === 'import_customs')) {
 risks.push('Importer-of-record / customs identity evidence is incomplete — clarify before travel.');
 }
 if (missing.some(m => m.id === 'nib_kbli' || m.id === 'handelsregister' || m.id === 'company_identity')) {
 risks.push('Basic company-registration evidence is still missing.');
 }
 if (missing.some(m => m.section === 'product' || m.id === 'product_match' || m.id === 'product_specs')) {
 risks.push('Product compatibility still needs confirmation.');
 }
 if (missing.some(m => m.section === 'logistics' || m.id === 'warehouse' || m.id === 'mfg_experience')) {
 risks.push('Logistics or production capability evidence is incomplete.');
 }
 if (missing.some(m => m.section === 'aftersales' || m.id === 'aftersales')) {
 risks.push('After-sales / support arrangements are still unclear.');
 }
 if (confirmedReview.length || inReview.length) {
 risks.push('Some answers are self-reported or need verification — PartPakt does not independently verify companies.');
 }
 if (family === 'braking' && (c.targetCountry === 'Indonesia' || country === 'Indonesia')) {
 risks.push('Brake-pad partnerships may involve product-specific standards — confirm applicability before quoting.');
 }
 if (!risks.length && missing.length) {
 risks.push('Identified gaps should be clarified before committing travel budget.');
 }
 if (!missing.length && !inReview.some(m => m.response === 'needs_verification') && !unanswered.length) {
 risks.push('Assessment questions are complete — This is not legal verification.');
 }

 const questions = openDiligenceQuestions(c, companyId, country, opts);
 const suggestedActions = [];
 const pushAction = (sug) => {
 if (sug.itemId && suggestedActions.some(a => a.itemId === sug.itemId && a.kind === sug.kind)) return;
 const resp = responsibilityForSuggestion(sug.kind, sug.itemId, c.companyName);
 suggestedActions.push({
 ...sug,
 actionOwner: sug.actionOwner || resp.actionOwner,
 evidenceProvider: sug.evidenceProvider || resp.evidenceProvider,
 owner: sug.owner || resp.ownerLabel
 });
 };
 missing.forEach(m => pushAction({
 priority: m.category === 'mandatory' ? 1 : 2,
 title: m.id === 'api_u' || /import|API-U|EORI/i.test(m.title)
 ? (m.evidenceAsk || m.nextAction || `Request importer registration evidence`)
 : (m.nextAction || `Request evidence: ${m.title}`),
 description: m.hint || m.question || 'Identified gap — request evidence. Completing this task does not confirm legal compliance.',
 text: m.nextAction,
 itemId: m.id,
 kind: 'request',
 suggestedNext: 'Prepare document request in Communication'
 }));
 // Do NOT auto-generate tasks from unanswered questions.
 inReview.filter(m => m.response === 'needs_verification').forEach(m => pushAction({
 priority: m.category === 'mandatory' ? 1 : 2,
 title: m.evidenceAsk || m.nextAction || `Request evidence: ${m.title}`,
 description: 'Needs verification — request supporting evidence. Not independent legal verification.',
 text: m.evidenceAsk || m.nextAction || `Request evidence: ${m.title}`,
 itemId: m.id,
 kind: 'request',
 suggestedNext: 'Prepare document request in Communication'
 }));
 if (missing.length || inReview.some(m => m.response === 'needs_verification')) {
 pushAction({
 priority: 3,
 title: 'Schedule an introductory qualification call',
 description: 'Discuss identified gaps and verification needs before travel.',
 text: 'Schedule an introductory qualification call',
 itemId: null,
 kind: 'meeting',
 suggestedNext: 'Prepare Qualification Meeting Pack'
 });
 }
 suggestedActions.sort((a, b) => a.priority - b.priority);

 const summary = {
 partnerReadyLabel: missing.filter(m => m.category === 'mandatory').length
 ? 'Mandatory gaps identified — clarify before travel'
 : inReview.some(m => m.response === 'needs_verification')
 ? 'Verification needed — assessment in progress'
 : unanswered.length === progress.applicable
 ? 'Complete the partner assessment to identify gaps and verification needs'
 : unanswered.length
 ? 'Assessment in progress — unanswered questions are not gaps'
 : 'Assessment complete (not legally verified)',
 counts: {
 total: rows.length,
 applicable: progress.applicable,
 assessed: progress.assessed,
 missing: missing.length,
 gapsIdentified: progress.gapsIdentified,
 inReview: inReview.filter(m => m.response === 'needs_verification').length,
 needsVerification: progress.needsVerification,
 settled: ok.length,
 unanswered: unanswered.length,
 notAssessed: progress.notAssessed,
 notApplicable: progress.notApplicable,
 later: later.length,
 progressPercent: progress.percent
 }
 };

 return {
 summary,
 rows,
 missing,
 inReview,
 unanswered,
 later,
 progress,
 risks,
 questions,
 actions: suggestedActions,
 productHints: hints,
 disclaimer: 'Assessment progress measures completion only. Confirmed answers are self-reported / not independently verified. Unanswered questions are not gaps.'
 };
 }

 /**
 * Sync persisted action plan from identified gaps / verification needs only.
 * Preserves user edits; archives legacy "Assess:" tasks from unanswered questions;
 * does not delete historical tasks when assessment changes.
 */
 function syncActionPlan(c, companyId, partnerCountry, opts = {}) {
 ensureCaseShape(c);
 const country = partnerCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 if (!c.partnerReadiness[companyId]) {
 c.partnerReadiness[companyId] = defaultPartnerReadiness(country, opts);
 } else {
 migratePartnerReadiness(c.partnerReadiness[companyId], country, opts);
 }
 const pr = c.partnerReadiness[companyId];
 const gap = buildGapAnalysis(c, companyId, country, opts);
 const prior = (pr.actionPlan || []).map(normalizeAction);
 const existing = Object.fromEntries(prior.map(a => [`${a.itemId || 'none'}::${a.kind || a.source}`, a]));
 const activeKeys = new Set();
 const next = gap.actions.map(sug => {
 const key = `${sug.itemId || 'none'}::${sug.kind}`;
 activeKeys.add(key);
 const prev = existing[key];
 const item = sug.itemId ? pr.items.find(i => i.id === sug.itemId) : null;
 const resp = item ? assessmentResponseFromItem(item) : '';
 const autoDone = item && (resp === 'not_applicable' || normalizeReadyStatus(item.status) === 'reviewed' || resp === 'confirmed');
 const autoProgress = item && normalizeReadyStatus(item.status) === 'requested';
 let status = prev?.status || 'todo';
 if (autoDone && status !== 'completed') status = 'completed';
 else if (autoProgress && status === 'todo' && sug.kind === 'request') status = 'in_progress';
 // Do not reopen user-completed tasks when the suggestion still exists
 if (prev?.status === 'completed') status = 'completed';
 const due = prev?.deadline || (() => { const d = new Date(); d.setDate(d.getDate() + (sug.priority === 1 ? 5 : 10)); return d.toISOString().slice(0, 10); })();
 const respMeta = responsibilityForSuggestion(sug.kind, sug.itemId, c.companyName);
 return normalizeAction({
 id: prev?.id,
 title: prev?.title || sug.title || sug.text,
 description: prev?.description || sug.description || '',
 itemId: sug.itemId,
 owner: prev?.owner || sug.owner || respMeta.ownerLabel,
 actionOwner: prev?.actionOwner || sug.actionOwner || respMeta.actionOwner,
 evidenceProvider: prev?.evidenceProvider || sug.evidenceProvider || respMeta.evidenceProvider,
 priority: sug.priority,
 deadline: due,
 status,
 suggestedNext: sug.suggestedNext || '',
 source: prev?.source === 'manual' ? 'manual' : 'gap_analysis',
 kind: sug.kind,
 archived: false
 });
 });

 prior.forEach(a => {
 if (a.source === 'manual') {
 if (!next.some(n => n.id === a.id)) next.push(normalizeAction({ ...a, archived: !!a.archived }));
 return;
 }
 const key = `${a.itemId || 'none'}::${a.kind || a.source}`;
 if (activeKeys.has(key)) return;
 // Legacy auto tasks from unanswered questions (kind review / "Assess:") — archive, do not delete
 const isLegacyUnanswered = a.kind === 'review' || /^Assess:/i.test(a.title || '');
 const item = a.itemId ? pr.items.find(i => i.id === a.itemId) : null;
 const resp = item ? assessmentResponseFromItem(item) : '';
 const resolved = item && (resp === 'confirmed' || resp === 'not_applicable' || resp === 'missing' || resp === 'needs_verification');
 next.push(normalizeAction({
 ...a,
 source: isLegacyUnanswered ? 'legacy_unanswered' : (a.source || 'gap_analysis'),
 status: a.status === 'completed' ? 'completed' : (resolved || isLegacyUnanswered ? 'completed' : a.status),
 archived: true,
 description: a.description || (isLegacyUnanswered
 ? 'Archived: previously generated from an unanswered question (no longer treated as a gap).'
 : 'No longer an active recommendation — assessment changed. History preserved.')
 }));
 });

 pr.actionPlan = next;
 return pr.actionPlan;
 }

 function buildQualificationMeetingPack(c, partner, opts = {}) {
 ensureCaseShape(c);
 const country = partner?.country || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
 const gap = buildGapAnalysis(c, partner?.id, country, { ...readinessOptsFor(partner, c), ...opts });
 const missingDocs = gap.rows
 .filter(r =>
 r.response === 'missing' ||
 r.response === 'needs_verification' ||
 r.status === 'requested' ||
 r.reportLabel === 'Later-stage requirement'
 )
 .map(r => `${r.title}: ${r.reportLabel}`);
 // Discussion prompts: confirmed findings first; then a few not-yet-assessed screening questions (not gaps).
 const techQs = gap.questions.slice(0, 8);
 if (techQs.length < 4) {
 gap.unanswered.filter(r => r.stage === 'screening').slice(0, 4 - techQs.length).forEach(r => {
 const q = r.question || `Not yet assessed: ${r.title}`;
 if (!techQs.includes(q)) techQs.push(q);
 });
 }
 if (!techQs.length) {
 gap.unanswered.slice(0, 4).forEach(r => {
 const q = r.question || `Not yet assessed: ${r.title}`;
 if (!techQs.includes(q)) techQs.push(q);
 });
 }
 const agenda = [
 '1) Introductions and partnership objective',
 '2) Product scope and technical requirements',
 '3) Outstanding readiness / documentation topics',
 '4) Commercial expectations and next diligence steps',
 '5) Agree follow-up actions and meeting outcome'
 ].join('\n');
 return {
 objective: `Qualification meeting — assess readiness with ${partner?.name || 'partner'} before travel`,
 partnerSnapshot: partner
 ? `${partner.name} · ${partner.city}, ${partner.country} · ${partner.type} · profile`
 : '',
 productSpecs: c.productDescription || '',
 marketFindings: (c.marketResearch?.findings || []).slice(0, 8),
 missingDocs,
 openTradeQuestions: techQs,
 techCommercialQuestions: [
 'Who will be responsible for importing the automotive components?',
 'What warehouse or logistics capacity can be committed?',
 'How are warranty claims and technical support handled?',
 'Which product certifications need to be confirmed?'
 ],
 agenda,
 status: 'Draft',
 expectedDecisions: 'Confirm open document requests, agree who imports, and decide whether an in-person visit is justified.',
 updatedAt: new Date().toISOString()
 };
 }

 global.TBCase = {
 createCase,
 ensureCaseShape,
 citiesForCountry,
 CITIES_BY_COUNTRY,
 TARGET_CITY_COUNTRY,
 getMarketPack,
 getTradePreparation,
 setPrepItemStatus,
 importDestinationForCase,
 exportOriginForCase,
 resolveCaseTradeContext,
 isSourcingObjective,
 getMarketIntelligence,
 primaryCaseProduct,
 isGenericProductLabel,
 categoryLabelForProduct,
 isInvestmentPath,
 tradeTaskMeta,
 investTaskMeta,
 nextAction,
 JOURNEY_STEPS,
 DEMO_PLANS,
 normalizeDemoPlan,
 planIncludesRun,
 RUN_MILESTONES,
 RUN_MILESTONE_STATUSES,
 SHIPMENT_ITEM_STATUSES,
 SHIPMENT_QUESTION_ANSWERS,
 partnerRunFor,
 isRunUnlocked,
 runPartnerIds,
 setRunMilestone,
 addRunShipment,
 updateRunShipment,
 setShipmentItem,
 removeRunShipment,
 shipmentChecklist,
 shipmentOpenItems,
 lastRunContact,
 partnershipHealth,
 logRunContact,
 RUN_DOC_STATUSES,
 QUALITY_STATUSES,
 REMINDER_CHANNELS,
 DOC_LIST_GROUPS, documentDefs, documentStatusOptions, syncDocuments, setDocumentStatus, documentList, documentCounts,
    runDocumentCatalog,
 runDocumentStatus,
 runDocumentNeedsAttention,
 setRunDocument,
 addQualityEntry,
 updateQualityEntry,
 removeQualityEntry,
 MEETING_NOTE_OWNERS,
 RUN_NOTE_VISIBILITY,
 RUN_MEMBER_ROLES,
 RUN_MEMBER_SIDES,
 RUN_MEMBER_LANGS,
 RUN_MEMBER_PRES,
 RUN_ACTIVITY_ACTIONS,
 addMeetingNote,
 updateMeetingNote,
 removeMeetingNote,
 meetingNotesOverdue,
 seedDemoTeam,
 seedDemoBoardTasks,
 ensureWorkspaceTeam,
 actingMember,
 CULTURE_DIMS,
 CULTURE_OPTIONS,
 CULTURE_CONFLICT_TEMPLATES,
 CULTURE_CONFLICT_STATUSES,
 emptyCulturalProfile,
 normalizeCulturalProfile,
 culturalProfileComplete,
 compareCulturalProfiles,
 cultureRecKey,
 getMemberCulturalProfile,
 setMemberCulturalProfile,
 setMemberCulturalDim,
 cultureComparePartner,
 addCultureConflict,
 cultureConflictsFor,
 cultureConflictGuidance,
 cultureTipKeys,
 ensureDemoCulturalProfiles,
 demoCulturalProfileFor,
 CHANNEL_IDS,
 CHANNEL_LANGS,
 isChannelId,
 normalizeChannelMessage,
 channelMessagesFor,
 findChannelMessage,
 addChannelMessage,
 linkChannelMessageTask,
 markChannelRead,
 channelUnreadCount,
 messageAdaptIntent,
 adaptMessageForProfile,
 simulateChannelTranslation,
 nextFridayIso,
 channelCategory,
 demoMeetingSummary,
 seedDemoChannels,
 ensureDemoChannels,
 LIBRARY_FOLDERS,
 LIBRARY_STATUSES,
 LIBRARY_VIS,
 LIBRARY_QUOTA_BYTES,
 normalizeLibraryDoc,
 libraryDocsFor,
 libraryDocsVisible,
 findLibraryDoc,
 libraryStorageUsed,
 addLibraryDoc,
 updateLibraryDoc,
 demoLibraryAi,
 seedDemoLibrary,
 ensureDemoLibrary,
 PO_STATUSES,
 PO_STAGES,
 PO_PRODUCTS,
 orderCheck,
 orderShipment,
 setOrderPaper,
 ensureShipmentForOrder,
 addOrderTask,
 syncOrders,
 readinessTask,
 addReadinessTask,
 syncReadinessTasks,
 syncWorkspaceLists,
 shipmentOpenNow,
 normalizePurchaseOrder,
 purchaseOrdersFor,
 findPurchaseOrder,
 addPurchaseOrder,
 advancePurchaseOrder,
 orderStats,
 seedDemoOrders,
 ORDER_ISSUE_TYPES,
 ORDER_ISSUE_PRIORITIES,
 orderIssuesFor,
 seedDemoOrderIssues,
 OPS_AGREEMENT_STATUSES,
 normalizeOpsAgreement,
 opsAgreementsFor,
 findOpsAgreement,
 approveOpsAgreement,
 signOpsAgreement,
 demoExpertContractReport,
 seedDemoAgreements,
 ensureDemoOps,
 isDemoRun,
 workspaceNext,
 BOARD_STATUSES,
 BOARD_PRIORITIES,
 BOARD_CATEGORIES,
 normalizeBoardTask,
 boardTasksFor,
 boardTasksVisible,
 findBoardTask,
 addBoardTask,
 updateBoardTask,
 setBoardTaskStatus,
 toggleBoardSubtask,
 addBoardComment,
 approveBoardTask,
 boardTaskStats,
 boardDeadlines,
 setActingMember,
 addRunMember,
 setRunMemberRole,
 appendRunActivity,
 memberCanInvite,
 notesForMember,
 activityForMember,
 reminderChannelFor,
 setReminderChannel,
 upcomingCalendar,
 runAlerts,
 seedDemoPartnership,
 seedDemoCase,
 pickDemoPartner,
 partnerConnectOf,
 beginPartnerConnect,
 acceptPartnerConnect,
 isInviteCode,
 partnerInvite,
 partnerInviteFor,
 sharedRunView,
 RUN_FILE_GROUPS, RUN_FILE_PURPOSES, RUN_FILE_ACTIONS, RUN_FILE_MAX_BYTES, RUN_FILE_SHARE_MAX_DAYS,
 runFileGroups, runFileStatus, findRunFile, logRunFile, addRunFile, shareRunFile, withdrawRunFile, removeRunFile,
 syncRunFiles, runFileLog,
 journeyProgressForCase,
 isSetupComplete,
 isBerlinBrakeTechDemoCase,
 healBerlinBrakeTechDemoProducts,
 demoSetupDraft,
 partnerFit,
 partnerMatchesProductFilter,
 productMatchLevel,
 companyProducts,
 companyProductCategories,
 companyBusinessTypes,
 companyCapabilityStatus,
 shortlistPartner,
 removeShortlistedPartner,
 isShortlisted,
 partnerTypesForObjective,
 companyMatchesPartnerRole,
 defaultPartnerTypeForObjective,
 entryStrategiesForObjective,
 defaultTradeTasks,
 defaultInvestTasks,
 partnerReadinessCatalog,
 readinessPartnerType,
 readinessOptsFor,
 defaultPartnerReadiness,
 migratePartnerReadiness,
 normalizeReadyStatus,
 normalizeAnswer,
 answerToStatus,
 assessmentResponseFromItem,
 applyAssessmentResponse,
 clearAssessmentResponse,
 assessmentProgress,
 itemApplicable,
 answerSourceForItem,
 registerCheckLinks,
 directoryPrefill,
 readinessSideKey,
 ANSWER_SOURCE_ORDER,
 assessmentStageForItem,
 SCREENING_ITEM_IDS,
 READY_SECTIONS,
 ASSESSMENT_RESPONSES,
 RESPONSIBILITY_ROLES,
 normalizeResponsibility,
 responsibilityForSuggestion,
 emptyMeetingPack,
 normalizeDocRequest,
 syncDocumentRequestsFromGaps,
 documentRequestsForPartner,
 DOC_REQUEST_STATUSES,
 readinessGaps,
 openDiligenceQuestions,
 makeFollowUpTask,
 normalizeFollowActionStatus,
 FOLLOWUP_ACTION_STATUSES,
 PARTNER_INTEREST,
 PARTNERSHIP_PIPELINE,
 NEGOTIATION_TERM_STATUSES,
 NEGOTIATION_FIELDS,
 emptyNegotiation,
 emptyMeetingOutcome,
 emptyPartnerFollowUp,
 partnerFollowUpFor,
 setNegotiationField,
 setPartnershipStatus,
 syncFollowUpActionsFromSources,
 buildGapAnalysis,
 syncActionPlan,
 buildQualificationMeetingPack,
 reportStatusLabel,
 detectProductFamily,
 productTradeHints,
 travelDocGuidance,
 isTripEligibleMeeting,
 tripEligibleMeetings,
 caseProductEntries,
 caseProductGroups,
 setProductClassification,
 classificationProgress,
 hasClassificationEvidence,
 tradeCompletionGaps,
 isTradeComplete,
 meetingBelongsToCase,
 detachCasePartner,
 previousDirectionMeetings,
 emptyTripPlan,
 normalizeTripPlan,
 TRAVEL_PREP_ITEMS,
 TRIP_PREP_STATUSES,
 visitChecklistCatalog,
 statusLabel,
 PRODUCT_CATEGORIES,
 PRIORITY_PRODUCT_IDS,
 isProductInResearchScope,
 isCaseInResearchScope,
 listOnboardingCategories,
 BUSINESS_TYPES,
 objectivesForBusinessTypes,
 findProductMeta,
 normalizeProductEntry,
 productsToDescription,
 READY_STATUSES,
 READY_ANSWERS,
 ACTION_STATUSES
 };
})(window);
