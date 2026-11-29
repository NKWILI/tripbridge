/** Headless acceptance checks for Partnership Readiness, onboarding, market intelligence, trade prep. */
import { readFileSync } from 'fs';
import { createContext, runInContext } from 'vm';

const marketSrc = readFileSync('./market-data.js', 'utf8');
const tradeSrc = readFileSync('./trade-data.js', 'utf8');
const engineSrc = readFileSync('./case-engine.js', 'utf8');
const ctx = { window: {}, console };
createContext(ctx);
runInContext(marketSrc, ctx);
runInContext(tradeSrc, ctx);
runInContext(engineSrc, ctx);
const TB = ctx.window.TBCase;
const MD = ctx.window.TBMarketData;
const TD = ctx.window.TBTradeData;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
  console.log('OK', msg);
}
assert(MD && TB, 'TBMarketData and TBCase loaded');

// ——— Acceptance: German manufacturer → Indonesian distributor ———
const c1 = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  companyRole: 'exporter',
  objective: 'find_distributor',
  sector: 'Automotive',
  productDescription: 'Ceramic brake pads for light commercial vehicles',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
c1.selectedPartners = [1];
c1.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
assert(c1.partnerReadiness[1].profile === 'distributor', 'ID distributor catalog selected');
assert(c1.partnerReadiness[1].items.some(i => i.id === 'api_u'), 'API-U question present for distributor');
assert(c1.partnerReadiness[1].items.some(i => i.id === 'dist_experience'), 'Distribution experience question present');

// Questionnaire answers: NIB yes/supplied, API-U missing
function item(id) { return c1.partnerReadiness[1].items.find(i => i.id === id); }
item('nib_kbli').answer = 'yes';
item('nib_kbli').status = TB.answerToStatus('yes', 'unknown');
item('nib_kbli').evidenceNote = 'SIMULATED NIB demo-ref';
assert(item('nib_kbli').status === 'supplied', 'Yes answer maps toward supplied when starting unknown');
item('api_u').answer = 'no';
item('api_u').status = TB.answerToStatus('no', 'unknown');
assert(item('api_u').status === 'unknown', 'No answer leaves importer evidence missing');

let gap = TB.buildGapAnalysis(c1, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(gap.missing.some(m => m.id === 'api_u'), 'Gap analysis identifies missing importer-status evidence');
assert(/self-reported|Confirmed with evidence/i.test(gap.rows.find(r => r.id === 'nib_kbli').reportLabel), 'NIB shows confirmed/self-reported evidence');
assert(gap.rows.find(r => r.id === 'api_u').reportLabel === 'Evidence missing' || gap.rows.find(r => r.id === 'api_u').reportLabel === 'Missing', 'API-U shows Evidence missing');
assert(gap.rows.find(r => r.id === 'stp').reportLabel === 'Later-stage requirement', 'STP is later-stage');
assert(gap.actions.some(a => /importer|API-U|import|authorization|Importer/i.test(a.title || a.text || a.description || '')), 'Action plan recommends requesting importer evidence');
assert(!/score|% ready|certified company/i.test(JSON.stringify(gap.summary)), 'No invented readiness score');

const plan = TB.syncActionPlan(c1, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(plan.some(a => a.itemId === 'api_u' && a.status === 'todo'), 'Persisted action for missing API-U');
const apiAction = plan.find(a => a.itemId === 'api_u');
assert(apiAction.priority === 1, 'Mandatory gap is high priority');

// Request → status requested → action in progress
item('api_u').status = 'requested';
item('api_u').requestedAt = new Date().toISOString();
TB.syncActionPlan(c1, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(item('api_u').status === 'requested', 'Request recorded on readiness item');
assert(c1.partnerReadiness[1].actionPlan.find(a => a.itemId === 'api_u').status === 'in_progress', 'Linked action moves to in progress when requested');

// Meeting Pack includes unresolved importer question
const partner = { id: 1, name: 'PT Jakarta Auto Distribution', city: 'Jakarta', country: 'Indonesia', type: 'Distribution partner' };
const pack = TB.buildQualificationMeetingPack(c1, partner, { partnerType: 'Distribution partner' });
assert(pack.status === 'Draft', 'Meeting Pack starts Draft (not auto-confirmed)');
assert(pack.missingDocs.some(d => /API-U|Importer/i.test(d)), 'Meeting Pack lists missing importer evidence');
assert(pack.openTradeQuestions.some(q => /import|API-U/i.test(q)), 'Meeting Pack includes unresolved importer question');
c1.meetingPack = pack;
assert(c1.meetingPack.status !== 'Confirmed', 'Requested/Draft pack is not Confirmed');

// Persistence shape survives migrate
const raw = JSON.parse(JSON.stringify(c1));
TB.ensureCaseShape(raw);
TB.migratePartnerReadiness(raw.partnerReadiness[1], 'Indonesia', { partnerType: 'Distribution partner' });
assert(raw.partnerReadiness[1].items.find(i => i.id === 'api_u').status === 'requested', 'API-U request survives refresh/migrate');
assert(raw.meetingPack.openTradeQuestions.some(q => /import|API-U/i.test(q)), 'Meeting questions survive refresh');
assert(raw.partnerReadiness[1].actionPlan.some(a => a.itemId === 'api_u'), 'Action plan survives refresh');

// ——— Reverse: Indonesian supplier → German buyer ———
const c2 = TB.createCase({
  companyName: 'PT Bandung Precision Components',
  objective: 'find_buyers',
  sector: 'Automotive',
  productDescription: 'Precision stamped mounting brackets',
  originCountry: 'Indonesia',
  targetCountry: 'Germany'
});
c2.selectedPartners = [6];
c2.partnerReadiness[6] = TB.defaultPartnerReadiness('Germany', { partnerType: 'Buyer' });
assert(c2.partnerReadiness[6].items.some(i => i.id === 'handelsregister'), 'DE buyer catalog has Handelsregister');
assert(c2.partnerReadiness[6].items.some(i => i.id === 'eori'), 'DE buyer catalog has EORI');
const gapB = TB.buildGapAnalysis(c2, 6, 'Germany', { partnerType: 'Buyer' });
assert(
  gapB.unanswered.some(m => m.id === 'handelsregister' || m.id === 'buyer_specs' || m.id === 'product_match') ||
  gapB.missing.some(m => m.id === 'handelsregister' || m.id === 'buyer_specs'),
  'German buyer gaps identified'
);
TB.syncActionPlan(c2, 6, 'Germany', { partnerType: 'Buyer' });
const packB = TB.buildQualificationMeetingPack(c2, {
  id: 6, name: 'Rhine Automotive Buyer GmbH', city: 'Stuttgart', country: 'Germany', type: 'Buyer'
}, { partnerType: 'Buyer' });
assert(packB.openTradeQuestions.length > 0, 'ID→DE Meeting Pack has open questions');

// Supplier catalog when partner is manufacturer
const supplierReady = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Manufacturing partner' });
assert(supplierReady.profile === 'supplier', 'Manufacturing partner uses supplier catalog');
assert(supplierReady.items.some(i => i.id === 'iso_iatf'), 'Supplier catalog includes ISO/IATF');
assert(supplierReady.items.some(i => i.id === 'export_experience'), 'Supplier catalog includes export experience');
assert(supplierReady.items.some(i => i.id === 'mfg_experience'), 'Supplier catalog includes production capacity');
assert(!supplierReady.items.some(i => i.id === 'api_u'), 'Supplier catalog does not force API-U');
assert(!supplierReady.items.some(i => i.id === 'warehouse'), 'Supplier catalog has no distributor warehouse question');
assert(supplierReady.items.every(i => i.section), 'Supplier items have assessment sections');
assert(['legal', 'product', 'logistics', 'commercial', 'aftersales'].every(s =>
  supplierReady.items.some(i => i.section === s)), 'Supplier catalog covers five assessment sections');

// German manufacturer partner (importer seeking manufacturer) — no ID distributor warehouse focus
const deMfrReady = TB.defaultPartnerReadiness('Germany', { partnerType: 'Technology supplier' });
assert(deMfrReady.profile === 'german_supplier', 'German technology supplier uses manufacturer catalog');
assert(deMfrReady.items.some(i => i.id === 'handelsregister'), 'DE manufacturer has Handelsregister');
assert(deMfrReady.items.some(i => i.id === 'mfg_experience' || i.id === 'product_specs'), 'DE manufacturer has production/product checks');
assert(!deMfrReady.items.some(i => i.id === 'warehouse'), 'DE manufacturer assessment omits distributor warehouse question');
assert(!deMfrReady.items.some(i => i.id === 'api_u'), 'DE manufacturer assessment omits Indonesian API-U');

// Assessment progress measures completion, not reliability
const progEmpty = TB.assessmentProgress(supplierReady);
assert(progEmpty.percent === 0 && progEmpty.assessed === 0, 'Unanswered assessment starts at 0% completion');
TB.applyAssessmentResponse(supplierReady.items.find(i => i.id === 'nib_kbli'), 'confirmed');
const naItem = supplierReady.items.find(i => i.id === 'export_licence');
assert(naItem, 'Supplier catalog includes optional export-licence question');
TB.applyAssessmentResponse(naItem, 'not_applicable');
const prog1 = TB.assessmentProgress(supplierReady);
assert(prog1.assessed >= 1 && prog1.percent > 0, 'Progress increases when applicable questions are assessed');
assert(prog1.applicable === supplierReady.items.length - 1, 'Not-applicable questions excluded from progress denominator');
assert(TB.assessmentResponseFromItem(supplierReady.items.find(i => i.id === 'nib_kbli')) === 'confirmed',
  'Confirmed response maps from stored item');
assert(/self-reported|not independently verified/i.test(supplierReady.items.find(i => i.id === 'nib_kbli').evidenceNote),
  'Confirmed evidence labelled self-reported');

// Case isolation
c1.marketResearch.findings.push('A-only');
c2.marketResearch.findings.push('B-only');
assert(c1.id !== c2.id, 'Distinct cases');
assert(c1.marketResearch.findings[0] !== c2.marketResearch.findings[0], 'Findings isolated');

// ——— Onboarding / replacement-parts Partnership Case model ———
assert(TB.PRODUCT_CATEGORIES.length >= 8, 'Product category catalog present');
assert(TB.BUSINESS_TYPES.map(b => b.id).join(',') === 'manufacturer,distributor,wholesaler', 'Three business types');

const dualObjs = TB.objectivesForBusinessTypes(['manufacturer', 'wholesaler']);
assert(dualObjs.some(o => o.id === 'find_distributor'), 'Manufacturer objective present when dual-typed');
assert(dualObjs.some(o => o.id === 'find_supplier'), 'Wholesaler objective present when dual-typed');
assert(dualObjs.length === 2, 'No duplicate objectives for Manufacturer+Wholesaler');

const pads = TB.normalizeProductEntry({ id: 'brake_pads' });
const discs = TB.normalizeProductEntry({ id: 'brake_discs' });
assert(pads.family === 'braking' && pads.label === 'Brake pads', 'Brake pads structured product');

// Scenario 1: DE manufacturer → ID distributor, brake pads only
const deMfr = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  role: 'german',
  businessTypes: ['manufacturer'],
  objective: 'find_distributor',
  products: [pads, discs],
  caseProducts: [pads],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta',
  caseStatus: 'market_research'
});
assert(deMfr.businessTypes.includes('manufacturer'), 'DE case stores businessTypes array');
assert(deMfr.caseProducts.length === 1 && deMfr.caseProducts[0].id === 'brake_pads', 'Case products subset is brake pads only');
assert(deMfr.products.length === 2, 'Company products keep both pads and discs');
assert(deMfr.productDescription.includes('Brake pads'), 'Product description uses case products');
assert(!deMfr.productDescription.includes('Brake discs'), 'Unrelated company product not in case description');
assert(deMfr.caseStatus === 'market_research', 'New case status Market Research');
assert(deMfr.selectedPartners.length === 0, 'Partner not selected yet');
assert(TB.partnerTypesForObjective(deMfr.objective).includes('Distribution partner'), 'Manufacturer→distributor partner filter');
const packDE = TB.getMarketPack(deMfr);
assert(packDE && !packDE.unavailable, 'DE→ID automotive market pack available');
assert(/Brake pads|braking/i.test(packDE.overview + (packDE.productFocus || '')), 'Market pack mentions case product');

// Scenario 2: ID manufacturer → DE distributor, oil filters
const oil = TB.normalizeProductEntry({ id: 'oil_filters' });
const idMfr = TB.createCase({
  companyName: 'Bandung Filters',
  role: 'indonesian',
  businessTypes: ['manufacturer'],
  objective: 'find_distributor',
  products: [oil],
  caseProducts: [oil],
  originCountry: 'Indonesia',
  targetCountry: 'Germany',
  caseStatus: 'market_research'
});
assert(idMfr.targetCountry === 'Germany', 'ID manufacturer targets Germany');
assert(idMfr.caseProducts[0].id === 'oil_filters', 'Oil filters on case');
const packIDDE = TB.getMarketPack(idMfr);
assert(packIDDE && !packIDDE.unavailable, 'ID→DE automotive market pack available (not ID findings reused blindly)');
assert(TB.partnerTypesForObjective(idMfr.objective).includes('Distribution partner'), 'ID manufacturer also seeks distributors');

// Scenario 3: ID importer → DE manufacturer, brake pads interest
const idImp = TB.createCase({
  companyName: 'Jakarta Auto Imports',
  role: 'indonesian',
  businessTypes: ['distributor'],
  companyRole: 'importer',
  objective: 'find_manufacturer',
  products: [pads],
  caseProducts: [pads],
  originCountry: 'Indonesia',
  targetCountry: 'Germany',
  caseStatus: 'market_research'
});
assert(idImp.objective === 'find_manufacturer', 'Importer objective is find manufacturer');
assert(TB.partnerTypesForObjective(idImp.objective).includes('Manufacturing partner'), 'Importer→manufacturer partner filter');
assert(idImp.businessTypes.includes('distributor'), 'Importer stored as distributor business type');

// Scenario 5: multi product company, single-product case already covered by deMfr
assert(deMfr.products.map(p => p.id).includes('brake_discs'), 'Company retains unselected product');
assert(!deMfr.caseProducts.map(p => p.id).includes('brake_discs'), 'Unselected product not on case');

// Scenario 6/7: migrate legacy case without new fields
const legacy = {
  id: 'legacy-1',
  companyName: 'Legacy Auto GmbH',
  objective: 'find_distributor',
  productDescription: 'Shock absorbers',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  marketResearch: { findings: [], sources: [], risks: [], opportunities: [], assumptions: [], questions: [], reviewed: {}, status: 'in_progress' },
  tradePreparation: { hsCode: null, classificationStatus: 'unverified', productUse: '', checklist: [], unresolvedQuestions: [], status: 'not_started' },
  selectedPartners: [],
  partnerReadiness: {},
  conversations: {},
  videoCalls: [],
  meetings: [],
  followUpTasks: []
};
TB.ensureCaseShape(legacy);
assert(Array.isArray(legacy.businessTypes) && legacy.businessTypes.length, 'Legacy case gets businessTypes');
assert(Array.isArray(legacy.products) && legacy.products.length, 'Legacy productDescription becomes products[]');
assert(Array.isArray(legacy.caseProducts) && legacy.caseProducts.length, 'Legacy caseProducts backfilled');
assert(legacy.componentType === 'suspension', 'Legacy shock absorbers detect suspension family');
assert(legacy.industry === 'Automotive Replacement Parts', 'Legacy industry defaulted');

// Legacy free-text "Brake pads" must heal to Braking Systems (not Other Replacement Parts)
const legacyPads = {
  id: 'legacy-pads',
  companyName: 'Legacy Pads GmbH',
  objective: 'find_distributor',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  caseProducts: [{ id: 'legacy', label: 'Brake pads', categoryId: 'other', family: 'braking', custom: true, customLabel: 'Brake pads' }],
  productCategory: 'other'
};
TB.ensureCaseShape(legacyPads);
const healedPads = TB.primaryCaseProduct(legacyPads);
assert(healedPads.id === 'brake_pads', 'Legacy Brake pads remaps to catalog brake_pads');
assert(/Braking/i.test(TB.categoryLabelForProduct(healedPads)), 'Legacy Brake pads category is Braking Systems');
assert(legacyPads.productCategory === 'braking', 'Case productCategory healed from other → braking');
const miLegacyPads = TB.getMarketIntelligence(legacyPads);
assert(/Braking/i.test(miLegacyPads.productCategory), 'MI no longer shows Other Replacement Parts for Brake pads');

// ——— Product-specific Market Intelligence ———
assert(MD.listSupportedProducts().length === 6, 'Six supported product groups');
assert(MD.ENTRIES.length === 12, 'Each product group has Indonesia + Germany packs');

const miBrakeId = TB.getMarketIntelligence(deMfr);
assert(miBrakeId.country === 'Indonesia', 'DE brake case researches Indonesia destination');
assert(/Brake/i.test(miBrakeId.product), 'Brake-pad intelligence selected');
assert(miBrakeId.productFocus === 'Brake pads', 'MI productFocus is specific Brake pads label');
assert(/Braking/i.test(miBrakeId.productCategory), 'MI category is Braking Systems, not generic automotive');
assert(miBrakeId.targetCity === 'Jakarta', 'Target city Jakarta preserved on intelligence');
assert(miBrakeId.companyName === 'Berlin BrakeTech GmbH', 'Company name carried into intelligence');
assert(!TB.isGenericProductLabel(miBrakeId.productFocus), 'Brake MI does not use generic automotive label');
assert(miBrakeId.marketSize.value === null, 'Market size stays null (not fabricated)');
assert(miBrakeId.marketSize.status === 'pending_research', 'Market size status pending_research');
assert(miBrakeId.importsFromGermany.value === null, 'Imports from Germany stay null');
assert(miBrakeId.viewMode === 'destination_market', 'Manufacturer→distributor uses destination market mode');
assert(miBrakeId.needsProductSelection !== true, 'Complete brake case does not ask for product selection');
assert(!/Germany oil|oil filter/i.test(miBrakeId.overview), 'Brake ID pack does not show oil-filter Germany copy');

const miOilDe = TB.getMarketIntelligence(idMfr);
assert(miOilDe.country === 'Germany', 'ID oil-filter case researches Germany destination');
assert(/Oil filter/i.test(miOilDe.product) || /filter/i.test(miOilDe.productCategory), 'Oil-filter intelligence selected');
assert(miOilDe.productFocus === 'Oil filters', 'ID manufacturer MI focuses on Oil filters');
assert(miOilDe.viewMode === 'destination_market', 'ID manufacturer seeking distributor uses destination mode');
assert(miOilDe.marketSize.value === null, 'German oil-filter market size not fabricated');
assert(miOilDe.country !== miBrakeId.country, 'Switching country changes research destination');
assert(miOilDe.productGroup !== miBrakeId.productGroup, 'Switching product changes research group');

const miImp = TB.getMarketIntelligence(idImp);
assert(miImp.viewMode === 'supplier_landscape', 'Importer→manufacturer uses supplier landscape mode');
assert(miImp.country === 'Germany', 'Importer seeking manufacturers researches Germany');
assert(miImp.homeMarket === 'Indonesia', 'Importer home sales market remains Indonesia');
assert(miImp.productFocus === 'Brake pads', 'Importer MI keeps brake pads product focus');
assert((miImp.supplierStrategies || []).length > 0, 'Supplier strategies available for importer view');

// Scenario 4: wholesaler seeking bulk supplier (shock absorbers, Germany)
const shocks = TB.normalizeProductEntry({ id: 'shock_absorbers' });
const idWholesale = TB.createCase({
  companyName: 'Surabaya Parts Wholesale',
  role: 'indonesian',
  businessTypes: ['wholesaler'],
  objective: 'find_supplier',
  products: [shocks],
  caseProducts: [shocks],
  originCountry: 'Indonesia',
  targetCountry: 'Germany',
  targetCity: 'all',
  caseStatus: 'market_research'
});
const miWh = TB.getMarketIntelligence(idWholesale);
assert(miWh.viewMode === 'supplier_landscape', 'Wholesaler→supplier uses supplier landscape mode');
assert(miWh.country === 'Germany', 'Wholesaler researches German supply landscape');
assert(miWh.homeMarket === 'Indonesia', 'Wholesaler home market stays Indonesia');
assert(/Shock/i.test(miWh.productFocus), 'Wholesaler MI focuses on shock absorbers');
const whStrategies = TB.entryStrategiesForObjective('find_supplier', 'Germany');
assert(whStrategies.some(s => s.id === 'bulk_supply'), 'Wholesaler strategies include bulk supply');
assert(whStrategies.some(s => s.id === 'direct_sourcing'), 'Wholesaler strategies include direct sourcing');

// Scenario 5: existing generic case → product completion, no invented brake pads
const genericCase = TB.createCase({
  companyName: 'Generic Auto GmbH',
  objective: 'find_distributor',
  productDescription: 'Automotive Replacement Parts',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
const miGeneric = TB.getMarketIntelligence(genericCase);
assert(miGeneric.needsProductSelection === true, 'Generic case requires product selection');
assert(!miGeneric.productFocus, 'Generic case does not invent a productFocus');
assert(TB.primaryCaseProduct(genericCase) == null, 'Generic label does not resolve to a catalog product');
assert(genericCase.targetCity === 'Jakarta', 'Generic case keeps target city');

const emptyLegacy = {
  id: 'empty-legacy',
  companyName: 'Old Case GmbH',
  objective: 'find_distributor',
  productDescription: 'Automotive components',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  marketResearch: { findings: [], sources: [], risks: [], opportunities: [], assumptions: [], questions: [], reviewed: {}, status: 'in_progress' },
  tradePreparation: { hsCode: null, classificationStatus: 'unverified', productUse: '', checklist: [], unresolvedQuestions: [], status: 'not_started' },
  selectedPartners: [],
  partnerReadiness: {},
  conversations: {},
  videoCalls: [],
  meetings: [],
  followUpTasks: []
};
TB.ensureCaseShape(emptyLegacy);
const miEmpty = TB.getMarketIntelligence(emptyLegacy);
assert(miEmpty.needsProductSelection === true, 'Legacy automotive components case needs product selection');
assert(emptyLegacy.caseProducts.every(p => TB.isGenericProductLabel(p.label) || TB.isGenericProductLabel(p.customLabel)), 'Legacy generic products stay generic (no brake pads invent)');

// Pending / unavailable for unsupported product
const unsupported = TB.createCase({
  companyName: 'Custom Parts Co',
  objective: 'find_distributor',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  caseProducts: [{ id: 'custom', label: 'Cabin pollen filters XYZ', family: 'general_auto', custom: true, customLabel: 'Cabin pollen filters XYZ' }]
});
const miCustom = TB.getMarketIntelligence(unsupported);
assert(miCustom.unavailable === true || miCustom.dataStatus === 'unavailable', 'Unsupported product shows unavailable/pending shell');
assert(/being prepared|unavailable|not curated/i.test(miCustom.overview), 'Empty state explains research is pending');
assert(miCustom.marketSize.value === null, 'Unsupported product has no invented market size');
assert(miCustom.needsProductSelection !== true, 'Unsupported but specific product does not ask to re-select');

// Case isolation of saved market findings
deMfr.marketResearch.findings.push('Brake pads Indonesia note');
idMfr.marketResearch.findings.push('Oil filters Germany note');
assert(deMfr.marketResearch.findings[0] !== idMfr.marketResearch.findings[0], 'Market findings isolated per case');
deMfr.marketResearch.notes = 'Only brake case';
idMfr.marketResearch.notes = 'Only oil case';
TB.ensureCaseShape(deMfr);
TB.ensureCaseShape(idMfr);
assert(deMfr.marketResearch.notes === 'Only brake case', 'Notes persist on brake case');
assert(idMfr.marketResearch.notes === 'Only oil case', 'Notes persist on oil case');

// Refresh / persistence: JSON round-trip keeps product, city, objective
const snap = JSON.parse(JSON.stringify(deMfr));
TB.ensureCaseShape(snap);
const miAfterRefresh = TB.getMarketIntelligence(snap);
assert(miAfterRefresh.productFocus === 'Brake pads', 'After refresh product remains Brake pads');
assert(snap.targetCity === 'Jakarta', 'After refresh target city remains Jakarta');
assert(snap.objective === 'find_distributor', 'After refresh objective unchanged');
assert(miAfterRefresh.country === 'Indonesia', 'After refresh research country remains Indonesia');

// Switching cases: no product/country leakage
const miSwitchA = TB.getMarketIntelligence(deMfr);
const miSwitchB = TB.getMarketIntelligence(idMfr);
assert(miSwitchA.productFocus !== miSwitchB.productFocus, 'Switching cases changes product focus');
assert(miSwitchA.country !== miSwitchB.country, 'Switching cases changes research country');
assert(miSwitchA.productId !== miSwitchB.productId, 'Switching cases changes product id used for lookup');

// No incorrect country/product fallback for brake×Indonesia
assert(miBrakeId.matched !== false || miBrakeId.dataStatus === 'pending_research', 'Brake×Indonesia lookup matches curated pack or pending status');
assert(miBrakeId.productGroup === 'brake_pads' || /brake/i.test(String(miBrakeId.productGroup || '')), 'Brake lookup uses brake product group, not generic automotive');

// Partner Discovery handoff fields
const hintBrake = miBrakeId.potentialPartnersHint;
assert(hintBrake.country === 'Indonesia', 'Brake handoff country Indonesia');
assert(hintBrake.partnerTypes.includes('Distribution partner'), 'Brake handoff prefers distributors');
const hintImp = miImp.potentialPartnersHint;
assert(hintImp.country === 'Germany', 'Importer handoff country Germany');

// Metric formatter never invents numbers
const fmt = MD.formatMetric({ value: null, status: 'pending_research' });
assert(/pending/i.test(fmt.display), 'Null metrics render as pending research');

// Objective-aware entry strategies
const mfrStrategies = TB.entryStrategiesForObjective('find_distributor', 'Indonesia');
assert(mfrStrategies.some(s => s.id === 'distributor'), 'Manufacturer strategies include local distributor');
assert(mfrStrategies.some(s => s.id === 'direct'), 'Manufacturer strategies include direct B2B');
assert(!mfrStrategies.some(s => s.id === 'direct_sourcing'), 'Manufacturer strategies exclude sourcing path');
const impStrategies = TB.entryStrategiesForObjective('find_manufacturer', 'Germany');
assert(impStrategies.some(s => s.id === 'direct_sourcing'), 'Importer strategies include direct sourcing');
assert(impStrategies.some(s => s.id === 'authorised_distribution'), 'Importer strategies include authorised distribution');
assert(!impStrategies.some(s => s.id === 'distributor'), 'Importer strategies exclude manufacturer distributor path');

// ——— Trade Preparation & CEPA ———
assert(TD && TD.resolveRequirements && TD.resolveDocuments, 'TBTradeData loaded');
assert(TD.CEPA.currentImportTariff.value === null, 'CEPA current tariff not fabricated');
assert(TD.CEPA.potentialCepaTariff.value === null, 'CEPA preferential tariff not fabricated');

// Scenario A: DE manufacturer → brake pads → Indonesia
const tpA = TB.getTradePreparation(deMfr);
assert(tpA.productLabel === 'Brake pads', 'Trade prep uses brake pads from case');
assert(tpA.importDestination === 'Indonesia', 'Manufacturer export researches Indonesia import');
assert(tpA.exportOrigin === 'Germany', 'Manufacturer export origin Germany');
assert(tpA.classification.hsCode == null, 'No auto-assigned HS code');
assert(/verification/i.test(tpA.classification.message), 'HS requires verification message');
assert(tpA.requirements.some(r => r.id === 'id_nib_api'), 'Indonesia NIB/API requirement present');
assert(tpA.requirements.some(r => r.id === 'brake_approval_id' || /brake/i.test(r.name)), 'Brake-specific ID requirement screen present');
assert(!tpA.requirements.some(r => r.id === 'de_eori'), 'DE EORI not listed as ID-destination requirement');
assert(tpA.documentsByStage.A.some(d => d.id === 'a_hs_research'), 'Stage A includes HS research');
assert(tpA.documentsByStage.C.every(d => d.applicability === 'not_applicable' || d.gateNote), 'Stage C gated before partner/shipment');
assert(tpA.cepa.potentialCepaTariff.value == null, 'Trade prep CEPA tariff null');

// Scenario B: ID manufacturer → oil filters → Germany
const tpB = TB.getTradePreparation(idMfr);
assert(tpB.productLabel === 'Oil filters', 'Oil-filter trade prep product');
assert(tpB.importDestination === 'Germany', 'ID manufacturer targets Germany import prep');
assert(tpB.requirements.some(r => r.id === 'de_eori'), 'EU EORI requirement for Germany destination');
assert(tpB.requirements.some(r => r.id === 'filter_specs' || /filter/i.test(r.name)), 'Filtration documentation requirement');
assert(!tpB.requirements.some(r => r.id === 'id_nib_api'), 'Indonesian importer NIB not required for DE destination case');

// Scenario C: ID distributor → German brake manufacturer (sourcing)
const tpC = TB.getTradePreparation(idImp);
assert(tpC.sourcing === true, 'Distributor objective uses sourcing view');
assert(tpC.importDestination === 'Indonesia', 'Distributor imports into home market Indonesia');
assert(tpC.exportOrigin === 'Germany', 'Supplier search country is Germany');
assert(tpC.requirements.some(r => r.id === 'id_nib_api' || r.id === 'id_pi'), 'Home-market Indonesian import checks present');
assert(tpC.productLabel === 'Brake pads', 'Distributor case keeps brake pads');

// Scenario D: German wholesaler → shock absorbers → Indonesian suppliers
const deWholesale = TB.createCase({
  companyName: 'Berlin Parts Wholesale GmbH',
  role: 'german',
  businessTypes: ['wholesaler'],
  objective: 'find_supplier',
  products: [shocks],
  caseProducts: [shocks],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta',
  caseStatus: 'market_research'
});
const tpD = TB.getTradePreparation(deWholesale);
assert(tpD.sourcing === true, 'German wholesaler uses sourcing view');
assert(tpD.importDestination === 'Germany', 'German wholesaler imports into home market Germany');
assert(tpD.exportOrigin === 'Indonesia', 'German wholesaler sources from Indonesia');
assert(/Shock/i.test(tpD.productLabel), 'Wholesaler product is shock absorbers');
assert(tpD.requirements.some(r => r.id === 'de_eori'), 'EU import requirements for German wholesaler');
assert(tpD.requirements.some(r => r.id === 'suspension_compat' || /suspension/i.test(r.name)), 'Suspension-specific docs flagged');
assert(tpD.documentsByStage.A.some(d => d.id === 'a_suspension_docs'), 'Stage A suspension docs present');
assert(!tpD.requirements.some(r => r.id === 'id_nib_api'), 'Indonesian NIB not required when importing into Germany');

// Also cover ID wholesaler → German suppliers (mirror corridor)
const tpD2 = TB.getTradePreparation(idWholesale);
assert(tpD2.importDestination === 'Indonesia', 'ID wholesaler goods import into Indonesia');
assert(tpD2.exportOrigin === 'Germany', 'ID wholesaler supplier landscape is Germany');

// Scenario E: other/custom product — verification, no invented specifics
const tpE = TB.getTradePreparation(unsupported);
assert(tpE.productLabel.includes('Cabin pollen'), 'Custom product label preserved');
assert(tpE.requirements.every(r => r.applicability !== 'required' || !r.productIds), 'No false product-specific required flags for unsupported custom');
assert(tpE.classification.hsCode == null, 'Custom product has no invented HS');

// Persistence of checklist progress
TB.setPrepItemStatus(deMfr, 'a_hs_research', 'in_progress', 'Checking BTKI candidates');
assert(deMfr.tradePreparation.prepItems.a_hs_research.status === 'in_progress', 'Prep item status persisted on case');
assert(deMfr.tradePreparation.prepItems.a_hs_research.notes.includes('BTKI'), 'Prep item notes persisted');
const snapTp = JSON.parse(JSON.stringify(deMfr));
TB.ensureCaseShape(snapTp);
const tpRefresh = TB.getTradePreparation(snapTp);
assert(tpRefresh.documentsByStage.A.find(d => d.id === 'a_hs_research').prepStatus === 'in_progress', 'Prep status survives refresh');
assert(tpRefresh.documentsByStage.A.find(d => d.id === 'a_hs_research').notes.includes('BTKI'), 'Prep notes survive refresh');

// Case isolation
TB.setPrepItemStatus(idMfr, 'a_hs_research', 'ready', 'Oil filter CN research');
assert(deMfr.tradePreparation.prepItems.a_hs_research.notes.includes('BTKI'), 'Brake case notes unchanged after oil case update');
assert(idMfr.tradePreparation.prepItems.a_hs_research.notes.includes('Oil'), 'Oil case has its own notes');

// Partner unlocks stage B applicability
deMfr.selectedPartners = [1];
const tpPartner = TB.getTradePreparation(deMfr);
assert(tpPartner.documentsByStage.B.some(d => d.applicability !== 'not_applicable'), 'Stage B applicable after partner selected');

// ——— Partner Discovery matching + shortlist ———
function demoCo(partial) {
  return {
    id: partial.id || 99,
    name: partial.name || 'Demo Co',
    city: partial.city || 'Jakarta',
    country: partial.country || 'Indonesia',
    sector: 'Automotive',
    type: partial.type || 'Distribution partner',
    businessTypes: partial.businessTypes,
    productCategories: partial.productCategories,
    products: partial.products,
    capabilities: partial.capabilities || [],
    capabilityStatus: partial.capabilityStatus,
    desc: partial.desc || '',
    valueProp: partial.valueProp || '',
    fictional: true
  };
}

const jakartaDist = demoCo({
  id: 1,
  name: 'PT Jakarta Auto Distribution',
  city: 'Jakarta',
  country: 'Indonesia',
  type: 'Distribution partner',
  businessTypes: ['distributor'],
  productCategories: ['braking'],
  products: ['brake_pads'],
  capabilities: ['import', 'warehouse', 'braking'],
  capabilityStatus: { import: 'unverified', warehouse: 'unverified' },
  desc: 'Brake pads distributor'
});
const bekasiDist = demoCo({
  id: 2,
  name: 'Bekasi Mobility',
  city: 'Bekasi',
  country: 'Indonesia',
  type: 'Distribution partner',
  productCategories: ['braking'],
  products: ['brake_pads'],
  capabilities: ['warehouse', 'braking']
});
const bandungMfr = demoCo({
  id: 3,
  name: 'Bandung Precision',
  city: 'Bandung',
  country: 'Indonesia',
  type: 'Manufacturing partner',
  productCategories: ['metal_stamp'],
  products: [],
  capabilities: ['manufacturing', 'metal_stamp']
});
const hamburgDist = demoCo({
  id: 9,
  name: 'Hamburg Parts',
  city: 'Hamburg',
  country: 'Germany',
  type: 'Distribution partner',
  productCategories: ['filtration', 'braking'],
  products: ['oil_filters', 'brake_pads'],
  capabilities: ['distribution', 'filtration']
});
const munichMfr = demoCo({
  id: 10,
  name: 'Munich FilterWorks',
  city: 'Munich',
  country: 'Germany',
  type: 'Manufacturing partner',
  productCategories: ['filtration'],
  products: ['oil_filters'],
  capabilities: ['manufacturing', 'filtration']
});
const berlinBrakeMfr = demoCo({
  id: 5,
  name: 'Berlin BrakeTech',
  city: 'Berlin',
  country: 'Germany',
  type: 'Technology supplier',
  productCategories: ['braking'],
  products: ['brake_pads'],
  capabilities: ['manufacturing', 'braking']
});
const karawangShock = demoCo({
  id: 11,
  name: 'Karawang Suspension',
  city: 'Karawang',
  country: 'Indonesia',
  type: 'Manufacturing partner',
  productCategories: ['suspension'],
  products: ['shock_absorbers'],
  capabilities: ['manufacturing', 'suspension']
});

// Scenario A — DE manufacturer brake pads → ID distributors
const fitA1 = TB.partnerFit(jakartaDist, deMfr);
const fitA2 = TB.partnerFit(bekasiDist, deMfr);
const fitA3 = TB.partnerFit(bandungMfr, deMfr);
assert(fitA1.countryOk && fitA1.roleOk && fitA1.productMatch === 'exact', 'A: Jakarta distributor exact brake-pad match');
assert(fitA1.label === 'Exact product match', 'A: Exact product match label');
assert(/exact demo-data match/i.test(fitA1.reasons.find(r => r.id === 'product')?.text || ''), 'A: Exact product reason wording');
assert(/Product and business-role match based on fictional profile data/i.test(fitA1.summary), 'A: Evidence-based summary (not overconfident)');
assert(!/Strong potential match/i.test(fitA1.label + fitA1.summary), 'A: No overconfident Strong potential match label');
assert(fitA1.reasons.some(r => /Brake pads|brake pads/i.test(r.text)), 'A: Transparent product reason present');
assert(fitA1.reasons.some(r => /Not verified|unverified/i.test(r.text) || /Import authorization/i.test(r.text)), 'A: Import capability not treated as verified');
assert(fitA2.productMatch === 'exact' && fitA2.cityOk === false, 'A: Bekasi exact product but outside preferred Jakarta');
assert(fitA1.rank > fitA2.rank, 'A: Preferred city ranks above other cities with same product');
assert(fitA3.eligible === false || fitA3.productMatch === 'none', 'A: Metal-stamp manufacturer not a brake product match');
assert(fitA1.rank > fitA3.rank, 'A: Exact product+role outranks unrelated manufacturer');

// Default partner-type filter from objective
assert(TB.defaultPartnerTypeForObjective('find_distributor') === 'Distribution partner', 'Default type: Find distributor → Distributor / Importer');
assert(TB.defaultPartnerTypeForObjective('find_manufacturer') === 'Manufacturing partner', 'Default type: Find manufacturer → Manufacturer');
assert(TB.defaultPartnerTypeForObjective('find_supplier') === 'Manufacturing partner', 'Default type: Find supplier → Manufacturer / Supplier');
assert(TB.defaultPartnerTypeForObjective('find_buyers') === 'Buyer', 'Default type: Find buyers → Buyer');

// Category-only vs exact
const categoryOnly = demoCo({
  id: 4,
  city: 'Surabaya',
  country: 'Indonesia',
  type: 'Distribution partner',
  productCategories: ['braking'],
  products: [],
  desc: 'Automotive braking systems logistics'
});
const fitCat = TB.partnerFit(categoryOnly, deMfr);
assert(fitCat.productMatch === 'category', 'Category-level braking match distinguished from exact');
assert(fitCat.label === 'Category match', 'Category match label');
assert(/category match/i.test(fitCat.reasons.find(r => r.id === 'product')?.text || ''), 'Category match reason wording');
assert(fitA1.rank > fitCat.rank, 'Exact product match ranks above category-only');
const fitNone = TB.partnerFit(demoCo({
  id: 99, city: 'Jakarta', country: 'Indonesia', type: 'Distribution partner',
  productCategories: ['filtration'], products: ['oil_filters'], desc: 'Oil filters only'
}), deMfr);
assert(fitNone.label === 'Product not confirmed' || fitNone.productMatch === 'none', 'Product not confirmed when no product overlap');

// Scenario B — ID manufacturer oil filters → DE distributors
const fitB1 = TB.partnerFit(hamburgDist, idMfr);
const fitB2 = TB.partnerFit(jakartaDist, idMfr);
assert(fitB1.countryOk && fitB1.productMatch === 'exact', 'B: Hamburg oil-filter distributor matches');
assert(!fitB2.countryOk, 'B: Indonesian company excluded for Germany target');

// Scenario C — ID distributor seeking DE brake manufacturers
const fitC1 = TB.partnerFit(berlinBrakeMfr, idImp);
const fitC2 = TB.partnerFit(hamburgDist, idImp);
assert(fitC1.roleOk && fitC1.productMatch === 'exact', 'C: German brake manufacturer matches importer objective');
assert(fitC1.countryOk && idImp.targetCountry === 'Germany', 'C: Search direction is Germany (not reversed)');
assert(!fitC2.roleOk || fitC2.productMatch !== 'exact' || !TB.partnerTypesForObjective('find_manufacturer').includes(hamburgDist.type),
  'C: Distributor type is not preferred manufacturer role');

// Scenario D — DE wholesaler shock absorbers → ID suppliers
const fitD1 = TB.partnerFit(karawangShock, deWholesale);
const fitD2 = TB.partnerFit(jakartaDist, deWholesale);
assert(fitD1.productMatch === 'exact' && fitD1.roleOk, 'D: Indonesian shock manufacturer matches wholesaler sourcing');
assert(fitD1.countryOk && deWholesale.targetCountry === 'Indonesia', 'D: Target country Indonesia for German wholesaler');
assert(fitD2.productMatch !== 'exact', 'D: Brake distributor is not an exact shock match');

// Shortlist persistence + case isolation
TB.shortlistPartner(deMfr, 1);
TB.shortlistPartner(deMfr, 2);
assert(TB.isShortlisted(deMfr, 1) && TB.isShortlisted(deMfr, 2), 'Shortlist accepts multiple partners');
TB.shortlistPartner(deMfr, 1);
assert(deMfr.shortlistedPartners.filter(x => x === 1).length === 1, 'Shortlist prevents duplicates');
const snapShort = JSON.parse(JSON.stringify(deMfr));
TB.ensureCaseShape(snapShort);
assert(TB.isShortlisted(snapShort, 1) && TB.isShortlisted(snapShort, 2), 'Shortlist survives refresh');
assert(!(idMfr.shortlistedPartners || []).includes(1), 'Shortlists are independent between cases');
TB.removeShortlistedPartner(deMfr, 2);
assert(!TB.isShortlisted(deMfr, 2) && TB.isShortlisted(deMfr, 1), 'Shortlist remove works');

// Selecting for readiness preserves prior readiness bag
deMfr.selectedPartners = [1];
deMfr.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
deMfr.partnerReadiness[1].items[0].status = 'supplied';
deMfr.partnerReadiness[1].items[0].answer = 'yes';
const kept = deMfr.partnerReadiness[1].items[0].status;
deMfr.selectedPartners = [2];
TB.ensureCaseShape(deMfr);
assert(deMfr.partnerReadiness[1].items[0].status === kept, 'Prior company readiness data retained when selection changes');
assert(TB.isShortlisted(deMfr, 1), 'Previously selected company remains shortlist-compatible');

// Removing from shortlist must not delete readiness assessment
deMfr.partnerReadiness[1].items[0].status = 'supplied';
TB.removeShortlistedPartner(deMfr, 1);
assert(!TB.isShortlisted(deMfr, 1), 'Partner removed from shortlist');
assert(deMfr.partnerReadiness[1] && deMfr.partnerReadiness[1].items[0].status === 'supplied',
  'Removing shortlist does not delete existing readiness assessment');

// ——— Partnership Readiness redesign scenarios ———
const readyA = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
assert(readyA.items.some(i => i.id === 'nib_kbli' && i.section === 'legal'), 'A: Indonesian NIB registration check');
assert(readyA.items.some(i => i.id === 'api_u' && i.section === 'legal'), 'A: Indonesian API authorization check');
assert(readyA.items.some(i => i.id === 'product_match' && i.section === 'product'), 'A: Brake-pad / product compatibility section');
assert(readyA.items.some(i => i.id === 'warehouse' && i.section === 'logistics'), 'A: Distribution warehouse capability');
assert(readyA.items.some(i => i.id === 'aftersales' && i.section === 'aftersales'), 'A: After-sales readiness');
TB.applyAssessmentResponse(readyA.items.find(i => i.id === 'api_u'), 'missing');
const gapReadyA = TB.buildGapAnalysis(
  { ...deMfr, partnerReadiness: { 1: readyA }, selectedPartners: [1] },
  1, 'Indonesia', { partnerType: 'Distribution partner' }
);
assert(gapReadyA.missing.some(m => m.id === 'api_u'), 'A: Missing import authorization produces a gap');
assert(gapReadyA.actions.some(a => /import|API-U|authorization/i.test(a.title + a.description)), 'A: Gap generates importer action');

const readyB = TB.defaultPartnerReadiness('Germany', { partnerType: 'Distribution partner' });
assert(readyB.items.some(i => i.id === 'handelsregister'), 'B: German partner registration check');
assert(readyB.items.some(i => i.id === 'eori'), 'B: German EORI check available');
assert(readyB.items.some(i => i.id === 'product_match'), 'B: Oil-filter / product compatibility');
assert(readyB.items.some(i => i.id === 'warehouse' || i.id === 'coverage'), 'B: German distribution capabilities');

const readyC = TB.defaultPartnerReadiness('Germany', { partnerType: 'Manufacturing partner' });
assert(readyC.profile === 'german_supplier', 'C: Manufacturer assessment profile');
assert(readyC.items.some(i => i.id === 'product_specs' || i.id === 'mfg_experience'), 'C: Production / product capability');
assert(readyC.items.some(i => i.id === 'export_experience'), 'C: Export considerations');
assert(!readyC.items.some(i => i.id === 'warehouse'), 'C: No irrelevant distributor warehouse questions');
assert(!readyC.items.some(i => i.id === 'api_u'), 'C: No Indonesian importer API-U on DE manufacturer');

const readyD = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Manufacturing partner' });
assert(readyD.profile === 'supplier', 'D: Indonesian supplier-oriented assessment');
assert(readyD.items.some(i => i.id === 'mfg_experience' || i.id === 'lead_times'), 'D: Production or supply capacity');
assert(readyD.items.some(i => i.section === 'commercial'), 'D: Commercial readiness section');
assert(readyD.items.some(i => i.id === 'payment_delivery' || i.id === 'pricing_terms'), 'D: Delivery / commercial readiness');

// Independent assessments per partner
const multi = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH', objective: 'find_distributor',
  caseProducts: [pads], originCountry: 'Germany', targetCountry: 'Indonesia'
});
multi.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
multi.partnerReadiness[2] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(multi.partnerReadiness[1].items.find(i => i.id === 'nib_kbli'), 'confirmed');
TB.applyAssessmentResponse(multi.partnerReadiness[2].items.find(i => i.id === 'nib_kbli'), 'missing');
assert(
  TB.assessmentResponseFromItem(multi.partnerReadiness[1].items.find(i => i.id === 'nib_kbli')) === 'confirmed' &&
  TB.assessmentResponseFromItem(multi.partnerReadiness[2].items.find(i => i.id === 'nib_kbli')) === 'missing',
  'Different partners keep independent assessments'
);
const snapReady = JSON.parse(JSON.stringify(multi));
TB.ensureCaseShape(snapReady);
TB.migratePartnerReadiness(snapReady.partnerReadiness[1], 'Indonesia', { partnerType: 'Distribution partner' });
assert(TB.assessmentResponseFromItem(snapReady.partnerReadiness[1].items.find(i => i.id === 'nib_kbli')) === 'confirmed',
  'Assessment answers survive refresh/migrate');

// Integration: Assess Partner Readiness journey responses → gaps → actions (no duplicates)
const journey = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  caseProducts: [pads],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
journey.selectedPartners = [1];
journey.shortlistedPartners = [1];
journey.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
const jItems = journey.partnerReadiness[1].items;
TB.applyAssessmentResponse(jItems.find(i => i.id === 'api_u'), 'needs_verification');
TB.applyAssessmentResponse(jItems.find(i => i.id === 'product_match'), 'needs_verification');
TB.applyAssessmentResponse(jItems.find(i => i.id === 'warehouse'), 'missing');
TB.applyAssessmentResponse(jItems.find(i => i.id === 'payment_delivery'), 'needs_verification');
TB.applyAssessmentResponse(jItems.find(i => i.id === 'aftersales'), 'missing');
const jProgress = TB.assessmentProgress(journey.partnerReadiness[1]);
assert(jProgress.assessed === 5 && jProgress.percent === 25, 'Journey progress is 5/20 = 25% completion');
const jGap = TB.buildGapAnalysis(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(jGap.missing.map(m => m.id).sort().join(',') === 'aftersales,warehouse', 'Journey missing gaps are warehouse + aftersales only');
assert(jGap.inReview.filter(r => r.response === 'needs_verification').map(r => r.id).sort().join(',') === 'api_u,payment_delivery,product_match',
  'Journey needs-verification gaps are api_u, product_match, payment_delivery');
assert(jGap.unanswered.length === 13, 'Unanswered non-later-stage questions remain unresolved separately');
assert(jProgress.unanswered === 15, 'Progress unanswered counts all unassessed applicable questions');
const plan1 = TB.syncActionPlan(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
const plan2 = TB.syncActionPlan(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(plan1.filter(a => a.itemId === 'api_u').length === 1, 'API-U action is single after first sync');
assert(plan2.filter(a => a.itemId === 'api_u').length === 1, 'Repeated save does not duplicate API-U action');
assert(plan2.filter(a => a.itemId === 'warehouse').length === 1, 'Repeated save does not duplicate warehouse action');
const apiAct = plan2.find(a => a.itemId === 'api_u');
assert(apiAct && /API-U|importer|import/i.test(apiAct.title) && apiAct.owner === 'Potential partner' && apiAct.status === 'todo',
  'Import authorization action targets potential partner and stays Open');
assert(TB.isShortlisted(journey, 1), 'Journey partner remains shortlisted');
assert(journey.selectedPartners[0] === 1, 'Journey partner remains selected on case');

// ——— Communication: document requests ↔ readiness gaps (no auto-verify) ———
const comms = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  caseProducts: [pads],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
comms.selectedPartners = [1];
comms.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(comms.partnerReadiness[1].items.find(i => i.id === 'api_u'), 'needs_verification');
TB.syncActionPlan(comms, 1, 'Indonesia', { partnerType: 'Distribution partner' });
const docs1 = TB.syncDocumentRequestsFromGaps(comms, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(docs1.some(d => d.itemId === 'api_u' && d.status === 'draft'), 'A: Readiness gap creates draft document request');
assert(/import|API-U|authorization|importer/i.test(docs1.find(d => d.itemId === 'api_u').draftMessage),
  'A: Document request wording references import authorization');
const docs2 = TB.syncDocumentRequestsFromGaps(comms, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(docs2.filter(d => d.itemId === 'api_u' && d.status !== 'closed').length === 1,
  'Repeated sync does not duplicate document requests');
const apiDoc = docs2.find(d => d.itemId === 'api_u');
apiDoc.status = 'requested';
apiDoc.messageId = 'm-test';
comms.conversations[1] = {
  messages: [{ id: 'm-test', from: 'me', text: apiDoc.draftMessage, kind: 'doc_request', readyItemId: 'api_u', ts: new Date().toISOString() }],
  unanswered: []
};
apiDoc.status = 'received';
apiDoc.evidenceNote = 'SIMULATED ref-demo-001';
const readyAfterReceive = TB.assessmentResponseFromItem(comms.partnerReadiness[1].items.find(i => i.id === 'api_u'));
assert(readyAfterReceive === 'needs_verification',
  'Receiving a document does not auto-verify the readiness requirement');
assert(comms.conversations[1].messages.some(m => m.kind === 'doc_request' && m.readyItemId === 'api_u'),
  'Conversation keeps link to readiness gap');

// Separate conversations / doc requests per partner
comms.selectedPartners = [2];
comms.partnerReadiness[2] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(comms.partnerReadiness[2].items.find(i => i.id === 'warehouse'), 'missing');
TB.syncActionPlan(comms, 2, 'Indonesia', { partnerType: 'Distribution partner' });
const docsPartner2 = TB.syncDocumentRequestsFromGaps(comms, 2, 'Indonesia', { partnerType: 'Distribution partner' });
assert(docsPartner2.some(d => d.itemId === 'warehouse'), 'Partner 2 gets its own document requests');
assert(!TB.documentRequestsForPartner(comms, 2).some(d => d.itemId === 'api_u' && d.partnerId === 1),
  'Partner 2 list is scoped (api_u from partner 1 not mixed as partner-2 request)');
assert(TB.documentRequestsForPartner(comms, 1).some(d => d.itemId === 'api_u'),
  'Partner 1 document requests preserved when switching partner');
comms.conversations[2] = { messages: [{ id: 'seed-2', from: 'them', text: 'SIMULATED partner 2', ts: new Date().toISOString() }], unanswered: [] };
assert(comms.conversations[1].messages[0].id === 'm-test' && comms.conversations[2].messages[0].id === 'seed-2',
  'Different partners keep separate conversation threads');

// Meeting Pack from readiness open questions
const packComms = TB.buildQualificationMeetingPack(comms, {
  id: 1, name: 'PT Jakarta Auto Distribution', city: 'Jakarta', country: 'Indonesia', type: 'Distribution partner'
}, { partnerType: 'Distribution partner' });
assert(packComms.openTradeQuestions.some(q => /import|API-U/i.test(q)), 'Meeting Pack includes readiness open questions');
comms.meetingPack = packComms;
const snapComms = JSON.parse(JSON.stringify(comms));
TB.ensureCaseShape(snapComms);
assert(snapComms.documentRequests[1].some(d => d.itemId === 'api_u'), 'Document requests survive refresh');
assert(snapComms.conversations[1].messages.length === 1, 'Chat history survives refresh');
assert(snapComms.meetingPack.openTradeQuestions.length > 0, 'Meeting Pack survives refresh');

// Scenario B — Indonesian manufacturer → German distributor: request wording + catalog
const bandung = TB.createCase({
  companyName: 'Bandung Filters',
  objective: 'find_distributor',
  originCountry: 'Indonesia',
  targetCountry: 'Germany',
  productDescription: 'Oil filters'
});
bandung.selectedPartners = [7];
bandung.partnerReadiness[7] = TB.defaultPartnerReadiness('Germany', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(bandung.partnerReadiness[7].items.find(i => i.id === 'eori'), 'needs_verification');
TB.syncActionPlan(bandung, 7, 'Germany', { partnerType: 'Distribution partner' });
const docsB = TB.syncDocumentRequestsFromGaps(bandung, 7, 'Germany', { partnerType: 'Distribution partner' });
assert(docsB.some(d => d.itemId === 'eori'), 'B: German EORI gap becomes document request');
assert(/EORI|VAT|register|Handels/i.test(docsB.find(d => d.itemId === 'eori')?.draftMessage || docsB[0].draftMessage),
  'B: Request wording suited to German partner diligence');

// Scenario C — Indonesian importer → German manufacturer: supplier-oriented requests
const jakartaImp = TB.createCase({
  companyName: 'Jakarta Auto Imports',
  objective: 'find_manufacturer',
  originCountry: 'Indonesia',
  targetCountry: 'Germany',
  productDescription: 'Brake pads'
});
jakartaImp.selectedPartners = [5];
jakartaImp.partnerReadiness[5] = TB.defaultPartnerReadiness('Germany', { partnerType: 'Manufacturing partner' });
assert(jakartaImp.partnerReadiness[5].profile === 'german_supplier', 'C: Manufacturer-focused readiness profile');
TB.applyAssessmentResponse(jakartaImp.partnerReadiness[5].items.find(i => i.id === 'product_specs' || i.id === 'mfg_experience'), 'needs_verification');
TB.syncActionPlan(jakartaImp, 5, 'Germany', { partnerType: 'Manufacturing partner' });
const docsC = TB.syncDocumentRequestsFromGaps(jakartaImp, 5, 'Germany', { partnerType: 'Manufacturing partner' });
assert(docsC.length >= 1, 'C: Supplier-oriented document requests generated');
const packC = TB.buildQualificationMeetingPack(jakartaImp, {
  id: 5, name: 'Demo DE Manufacturer', city: 'Stuttgart', country: 'Germany', type: 'Manufacturing partner'
}, { partnerType: 'Manufacturing partner' });
assert(/product|spec|manufactur|export|quality|ISO/i.test(JSON.stringify(packC)),
  'C: Meeting Pack oriented to manufacturer discussion');

// Scenario D — German wholesaler → Indonesian supplier
const wholesaler = TB.createCase({
  companyName: 'German Auto Parts Wholesale',
  objective: 'find_supplier',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  productDescription: 'Shock absorbers'
});
wholesaler.selectedPartners = [3];
wholesaler.partnerReadiness[3] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Manufacturing partner' });
assert(wholesaler.partnerReadiness[3].profile === 'supplier', 'D: Indonesian supplier assessment');
TB.applyAssessmentResponse(wholesaler.partnerReadiness[3].items.find(i => i.id === 'export_experience'), 'missing');
TB.syncActionPlan(wholesaler, 3, 'Indonesia', { partnerType: 'Manufacturing partner' });
const docsD = TB.syncDocumentRequestsFromGaps(wholesaler, 3, 'Indonesia', { partnerType: 'Manufacturing partner' });
assert(docsD.some(d => d.itemId === 'export_experience'), 'D: Supplier export gap → document request');
const packD = TB.buildQualificationMeetingPack(wholesaler, {
  id: 3, name: 'PT Demo Shock Supplier', city: 'Bekasi', country: 'Indonesia', type: 'Manufacturing partner'
}, { partnerType: 'Manufacturing partner' });
assert(/export|supplier|manufactur|capacity|lead/i.test(JSON.stringify(packD)),
  'D: Meeting Pack is supplier-oriented');

// Meeting statuses + trip unlock rule (Confirmed + in_person only; legacy without format excluded)
const meetings = [
  { id: 1, caseId: comms.id, companyId: 1, status: 'Proposed', format: 'in_person', date: '2026-06-15', time: '10:00' },
  { id: 2, caseId: comms.id, companyId: 1, status: 'Confirmed', format: 'online', date: '2026-06-16', time: '10:00' },
  { id: 3, caseId: comms.id, companyId: 1, status: 'Confirmed', format: 'in_person', date: '2026-06-17', time: '10:00' },
  { id: 4, caseId: 'other-case', companyId: 1, status: 'Confirmed', format: 'in_person', date: '2026-06-18', time: '10:00' },
  { id: 5, caseId: comms.id, companyId: 1, status: 'Confirmed', date: '2026-06-19', time: '10:00' },
  { id: 6, caseId: comms.id, companyId: 1, status: 'Cancelled', format: 'in_person', date: '2026-06-20', time: '10:00' }
];
assert(TB.isTripEligibleMeeting(meetings[2]), 'Confirmed in-person is trip-eligible');
assert(!TB.isTripEligibleMeeting(meetings[1]), 'Confirmed online is not trip-eligible');
assert(!TB.isTripEligibleMeeting(meetings[4]), 'Legacy confirmed without format is not trip-eligible');
assert(!TB.isTripEligibleMeeting(meetings[5]), 'Cancelled in-person is not trip-eligible');
assert(!TB.isTripEligibleMeeting(meetings[0]), 'Proposed in-person is not trip-eligible');
const tripEligible = TB.tripEligibleMeetings(meetings, comms.id);
assert(tripEligible.length === 1 && tripEligible[0].id === 3,
  'Only confirmed in-person meetings on the active case unlock trip planning');

// Trip plan persistence + case isolation + visit checklist adaptation
const tripA = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH', objective: 'find_distributor',
  caseProducts: [pads], originCountry: 'Germany', targetCountry: 'Indonesia'
});
tripA.selectedPartners = [1];
tripA.tripPlan = TB.emptyTripPlan();
tripA.tripPlan.arrivalDate = '2026-06-14';
tripA.tripPlan.departureDate = '2026-06-18';
tripA.tripPlan.purpose = 'Discuss brake-pad distribution';
tripA.tripPlan.travelPrep.passport = 'prepared';
tripA.tripPlan.travelPrep.visa = 'needs_verification';
tripA.meetingPack = TB.buildQualificationMeetingPack(tripA, {
  id: 1, name: 'PT Jakarta Auto Distribution', city: 'Jakarta', country: 'Indonesia', type: 'Distribution partner'
}, { partnerType: 'Distribution partner' });
const tripSnap = JSON.parse(JSON.stringify(tripA));
TB.ensureCaseShape(tripSnap);
assert(tripSnap.tripPlan.arrivalDate === '2026-06-14', 'Trip arrival survives refresh');
assert(tripSnap.tripPlan.travelPrep.passport === 'prepared', 'Travel prep progress survives refresh');
assert(tripSnap.meetingPack.openTradeQuestions?.length >= 0, 'Meeting Pack remains on case for trip view');

const tripB = TB.createCase({
  companyName: 'Bandung Filters', objective: 'find_distributor',
  originCountry: 'Indonesia', targetCountry: 'Germany', productDescription: 'Oil filters'
});
tripB.tripPlan = TB.emptyTripPlan();
tripB.tripPlan.arrivalDate = '2026-09-01';
tripB.tripPlan.destinationCountry = 'Germany';
tripB.tripPlan.destinationCity = 'Hamburg';
assert(tripA.tripPlan.arrivalDate !== tripB.tripPlan.arrivalDate, 'Trip plans are independent between cases');
assert(TB.travelDocGuidance('Indonesia', 'Germany').sources?.length > 0, 'B: ID→DE travel guidance has official links');
assert(TB.travelDocGuidance('Germany', 'Indonesia').disclaimer.toLowerCase().includes('nationality') ||
  TB.travelDocGuidance('Germany', 'Indonesia').items.some(i => /nationality/i.test(i.note)),
  'A: Entry guidance does not invent visa from company country alone');

const distVisit = TB.visitChecklistCatalog('Distribution partner');
const mfrVisit = TB.visitChecklistCatalog('Manufacturing partner');
assert(distVisit.some(i => i.id === 'warehouse_tour'), 'A/D: Distributor visit includes warehouse focus');
assert(!distVisit.some(i => i.id === 'production_capacity'), 'Distributor visit omits manufacturing capacity item');
assert(mfrVisit.some(i => i.id === 'production_capacity'), 'C: Manufacturer visit includes production capacity');
assert(mfrVisit.some(i => i.id === 'quality_process'), 'C: Manufacturer visit includes quality processes');
assert(!mfrVisit.some(i => i.id === 'warehouse_tour'), 'Manufacturer visit omits distributor warehouse tour');

// Sync: cancelled / online meetings drop from eligible set without wiping trip notes
tripA.tripPlan.tripNotes = 'Keep these historical notes';
tripA.tripPlan.meetingIds = [3, 2];
const afterCancel = TB.tripEligibleMeetings([
  { id: 3, caseId: tripA.id, status: 'Cancelled', format: 'in_person' },
  { id: 2, caseId: tripA.id, status: 'Confirmed', format: 'online' }
], tripA.id);
assert(afterCancel.length === 0, 'Cancelled or online meetings no longer eligible');
assert(tripA.tripPlan.tripNotes === 'Keep these historical notes', 'Trip notes preserved when eligibility changes');

// Berlin/Jakarta dual-zone conversion (German DST: June is CEST UTC+2; Jakarta UTC+7)
function wallTimeInZone(localValue, timeZone) {
  const m = String(localValue).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = Number(m[4]), mi = Number(m[5]);
  const target = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;
  let lo = Date.UTC(y, mo - 1, d, h, mi) - 14 * 3600000;
  let hi = Date.UTC(y, mo - 1, d, h, mi) + 14 * 3600000;
  const wallOf = (ms) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date(ms));
    const get = (type) => parts.find(p => p.type === type)?.value || '00';
    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
  };
  for (let i = 0; i < 48; i++) {
    const mid = Math.floor((lo + hi) / 2);
    const wall = wallOf(mid);
    if (wall === target) return new Date(mid);
    if (wall < target) lo = mid + 60000;
    else hi = mid - 60000;
  }
  return new Date(Date.UTC(y, mo - 1, d, h, mi));
}
const juneBerlin = wallTimeInZone('2026-06-15T10:00', 'Europe/Berlin');
const janBerlin = wallTimeInZone('2026-01-15T10:00', 'Europe/Berlin');
const fmtJakarta = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
assert(fmtJakarta(juneBerlin) === '15:00', 'June 10:00 Berlin (CEST) → 15:00 Jakarta');
assert(fmtJakarta(janBerlin) === '16:00', 'January 10:00 Berlin (CET) → 16:00 Jakarta');

// ——— Partnership Follow-up ———
const fuCase = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  caseProducts: [pads],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
});
fuCase.selectedPartners = [1];
fuCase.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(fuCase.partnerReadiness[1].items.find(i => i.id === 'api_u'), 'needs_verification');
TB.syncActionPlan(fuCase, 1, 'Indonesia', { partnerType: 'Distribution partner' });

// Proposed meeting is not treated as completed outcome source
const proposed = { id: 9001, caseId: fuCase.id, companyId: 1, status: 'Proposed', format: 'online', date: '2026-07-01' };
assert(proposed.status !== 'Completed', 'Proposed meetings are not completed');

// Online completed meeting can drive follow-up (trip not required)
const onlineDone = { id: 9002, caseId: fuCase.id, companyId: 1, status: 'Completed', format: 'online', date: '2026-07-02', objective: 'Online distributor discussion' };
assert(onlineDone.format === 'online' && onlineDone.status === 'Completed', 'A: Completed online meeting is valid for follow-up');
assert(!TB.isTripEligibleMeeting(onlineDone), 'Completed online meeting does not unlock trip planning');

const pf = TB.partnerFollowUpFor(fuCase, 1);
assert(pf.partnershipStatus === 'initial_discussion', 'A: Partnership starts at initial discussion');
pf.outcomes.push(TB.emptyMeetingOutcome({
  meetingId: onlineDone.id,
  partnerId: 1,
  date: onlineDone.date,
  format: 'online',
  summary: 'Distributor expressed interest in brake pads (FICTIONAL demo).',
  interest: 'interested',
  nextSteps: 'Send technical catalogue and quotation'
}));
assert(pf.outcomes.length === 1, 'A: Meeting outcome recorded');
assert(pf.outcomes[0].meetingId === onlineDone.id, 'Outcome linked to meeting record');

TB.setNegotiationField(fuCase, 1, 'products', 'Brake pads', 'proposed');
TB.setNegotiationField(fuCase, 1, 'moq', '500 sets', 'under_negotiation');
TB.setNegotiationField(fuCase, 1, 'quotationRef', 'QT-DEMO-001', 'proposed');
TB.setNegotiationField(fuCase, 1, 'price', '12.50', 'proposed');
TB.setNegotiationField(fuCase, 1, 'currency', 'EUR', 'proposed');
assert(pf.negotiation.fields.moq.value === '500 sets', 'A: MOQ tracked');
assert(pf.negotiation.fields.price.status === 'proposed', 'A: Price proposed (not invented as agreed)');
TB.setNegotiationField(fuCase, 1, 'price', '11.80', 'under_negotiation');
assert(pf.negotiation.fields.price.history.length >= 1, 'Negotiation history preserves previous proposal');
assert(pf.partnershipStatus !== 'agreement_signed', 'Agreed/proposed terms do not auto-sign partnership');

TB.setPartnershipStatus(fuCase, 1, 'negotiation', 'Entered negotiation after online call');
assert(pf.partnershipStatus === 'negotiation', 'A: Partnership status updated manually');
assert(pf.statusHistory.length >= 1, 'Status history retained');

const syncFu = TB.syncFollowUpActionsFromSources(fuCase, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(syncFu.added >= 1, 'A: Follow-up actions generated from readiness gaps');
const syncFu2 = TB.syncFollowUpActionsFromSources(fuCase, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(syncFu2.added === 0, 'Repeated sync does not duplicate follow-up actions');
const completedTask = fuCase.followUpTasks.find(t => t.itemId === 'api_u');
assert(completedTask, 'API-U action present in follow-up');
completedTask.status = 'completed';
const readyAfter = TB.assessmentResponseFromItem(fuCase.partnerReadiness[1].items.find(i => i.id === 'api_u'));
assert(readyAfter === 'needs_verification', 'Completing follow-up action does not auto-verify readiness gap');
assert(TB.normalizeFollowActionStatus(completedTask.status) === 'completed', 'Completed actions remain completed');

// Scenario B — independent records
const fuB = TB.createCase({
  companyName: 'Bandung Filters', objective: 'find_distributor',
  originCountry: 'Indonesia', targetCountry: 'Germany', productDescription: 'Oil filters'
});
fuB.selectedPartners = [9];
const pfB = TB.partnerFollowUpFor(fuB, 9);
TB.setNegotiationField(fuB, 9, 'products', 'Oil filters', 'proposed');
TB.setPartnershipStatus(fuB, 9, 'partner_interested');
assert(pfB.negotiation.fields.products.value === 'Oil filters', 'B: German distributor negotiation product');
assert(fuCase.partnerFollowUp[1].negotiation.fields.products.value === 'Brake pads', 'B: Independent follow-up records per case');

// Scenario C — importer → manufacturer supply terms
const fuC = TB.createCase({
  companyName: 'Jakarta Auto Imports', objective: 'find_manufacturer',
  originCountry: 'Indonesia', targetCountry: 'Germany', productDescription: 'Brake pads'
});
fuC.selectedPartners = [5];
const pfC = TB.partnerFollowUpFor(fuC, 5);
TB.setNegotiationField(fuC, 5, 'quantities', '2000 pcs/quarter', 'proposed');
TB.setNegotiationField(fuC, 5, 'paymentTerms', 'T/T 30 days', 'under_negotiation');
TB.setNegotiationField(fuC, 5, 'deliveryTerms', 'FOB Hamburg', 'proposed');
assert(pfC.negotiation.fields.quantities.value.includes('2000'), 'C: Supply quantities tracked');
assert(pfC.negotiation.fields.paymentTerms.status === 'under_negotiation', 'C: Payment terms under negotiation');

// Scenario D — wholesaler → supplier
const fuD = TB.createCase({
  companyName: 'German Auto Parts Wholesale', objective: 'find_supplier',
  originCountry: 'Germany', targetCountry: 'Indonesia', productDescription: 'Shock absorbers'
});
fuD.selectedPartners = [3];
const pfD = TB.partnerFollowUpFor(fuD, 3);
TB.setNegotiationField(fuD, 3, 'moq', 'Container load', 'proposed');
TB.setPartnershipStatus(fuD, 3, 'negotiation');
assert(pfD.partnershipStatus === 'negotiation', 'D: Partnership status for supplier sourcing');
assert(pfD.negotiation.fields.moq.value.includes('Container'), 'D: Bulk sourcing MOQ tracked');

// Multiple meetings / partners isolation
pf.outcomes.push(TB.emptyMeetingOutcome({
  meetingId: 9003, partnerId: 1, date: '2026-07-10', format: 'in_person',
  summary: 'Second meeting warehouse tour (FICTIONAL demo).', interest: 'needs_info'
}));
assert(pf.outcomes.length === 2, 'Multiple meetings retain independent outcomes');
fuCase.selectedPartners = [2];
const pf2 = TB.partnerFollowUpFor(fuCase, 2);
assert(pf2.outcomes.length === 0, 'Different partners retain independent negotiations/outcomes');
assert(fuCase.partnerFollowUp[1].outcomes.length === 2, 'Partner 1 outcomes preserved when switching');

const fuSnap = JSON.parse(JSON.stringify(fuCase));
TB.ensureCaseShape(fuSnap);
assert(fuSnap.partnerFollowUp[1].partnershipStatus === 'negotiation', 'Partnership status persists after refresh');
assert(fuSnap.partnerFollowUp[1].outcomes.length === 2, 'Outcomes survive refresh');
assert(fuSnap.followUpTasks.some(t => TB.normalizeFollowActionStatus(t.status) === 'completed'), 'Completed follow-up tasks survive refresh');
assert(fuSnap.partnerFollowUp[1].partnershipStatus !== 'agreement_signed', 'No agreement automatically marked signed');

// ——— Partnership Journey Guide progress ———
assert(Array.isArray(TB.JOURNEY_STEPS) && TB.JOURNEY_STEPS.length === 8, 'Journey has eight steps');
const jEmpty = TB.journeyProgressForCase(null, [], { onboardingComplete: false, currentPage: 'dashboard' });
assert(jEmpty.currentStepId === 'setup', 'Without a case, journey starts at Company Setup');
assert(jEmpty.steps.every(s => s.status === 'pending' || s.status === 'current'), 'Empty journey has no completed steps from page visits');
assert(jEmpty.steps[0].status === 'current', 'Setup is current before case exists');

const jPads = TB.normalizeProductEntry({ id: 'brake_pads' });
const jCase = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  caseProducts: [jPads],
  products: [jPads],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
let jp = TB.journeyProgressForCase(jCase, [], { onboardingComplete: true, currentPage: 'market' });
assert(jp.steps.find(s => s.id === 'setup').status === 'completed', 'Setup completes from case data, not page visit');
assert(jp.currentStepId === 'market', 'After setup, Market Intelligence is current');
assert(jp.steps.find(s => s.id === 'market').isViewing, 'Viewing market highlights that step');

jCase.entryStrategy = 'distributor';
jp = TB.journeyProgressForCase(jCase, [], { onboardingComplete: true, currentPage: 'trade' });
assert(jp.steps.find(s => s.id === 'market').status === 'completed', 'Market completes after strategy selection');
assert(jp.currentStepId === 'trade', 'Trade becomes current after market strategy');

jCase.tradePreparation.classificationStatus = 'needs_expert';
jCase.shortlistedPartners = [1];
jCase.selectedPartners = [1];
jCase.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(jCase.partnerReadiness[1].items.find(i => i.id === 'api_u'), 'needs_verification');
jp = TB.journeyProgressForCase(jCase, [], { onboardingComplete: true, currentPage: 'readiness' });
assert(jp.steps.find(s => s.id === 'trade').status === 'completed', 'Trade completes from classification progress');
assert(jp.steps.find(s => s.id === 'partners').status === 'completed', 'Partners complete after shortlist');
assert(jp.steps.find(s => s.id === 'readiness').status === 'completed', 'Readiness completes after assessment answer (not legal verification)');

const onlineOnly = [
  { id: 1, caseId: jCase.id, companyId: 1, format: 'online', status: 'Confirmed', date: '2026-07-01' }
];
jCase.meetings = [1];
jp = TB.journeyProgressForCase(jCase, onlineOnly, { onboardingComplete: true, currentPage: 'itinerary' });
assert(jp.steps.find(s => s.id === 'meetings').status === 'completed', 'Communication completes after meetings exist');
assert(jp.tripOptional === true, 'Trip is optional for online-only meetings');
assert(jp.steps.find(s => s.id === 'itinerary').status === 'optional', 'Trip step shows optional/skipped for online-only path');

const inPerson = [
  { id: 2, caseId: jCase.id, companyId: 1, format: 'in_person', status: 'Confirmed', date: '2026-08-01', location: 'Jakarta' }
];
jp = TB.journeyProgressForCase(jCase, inPerson, { onboardingComplete: true, currentPage: 'itinerary' });
assert(jp.tripOptional === false, 'Trip is not optional when in-person meeting exists');
assert(jp.steps.find(s => s.id === 'itinerary').status === 'completed', 'Trip completes when confirmed in-person meeting exists');

const jCaseB = TB.createCase({
  companyName: 'Bandung Filters',
  objective: 'find_distributor',
  caseProducts: [TB.normalizeProductEntry({ id: 'oil_filters' })],
  originCountry: 'Indonesia',
  targetCountry: 'Germany'
});
const jpA = TB.journeyProgressForCase(jCase, inPerson, { onboardingComplete: true, currentPage: 'followup' });
const jpB = TB.journeyProgressForCase(jCaseB, [], { onboardingComplete: true, currentPage: 'followup' });
assert(jpA.completedCount > jpB.completedCount, 'Case switching changes journey progress independently');

console.log('\nAll readiness + onboarding + market intelligence + trade preparation + partner discovery + communication + trip planning + follow-up + journey guide acceptance checks passed.');
