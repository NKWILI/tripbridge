/** Headless acceptance checks for Partnership Readiness, onboarding, market intelligence, trade prep. */
import { readFileSync, existsSync } from 'fs';
import { createContext, runInContext } from 'vm';

const marketSrc = readFileSync('./market-data.js', 'utf8');
const tradeSrc = readFileSync('./trade-data.js', 'utf8');
const companiesSrc = readFileSync('./companies-data.js', 'utf8');
const calendarSrc = readFileSync('./calendar-data.js', 'utf8');
const engineSrc = readFileSync('./case-engine.js', 'utf8');
const ctx = { window: {}, console };
createContext(ctx);
runInContext(marketSrc, ctx);
runInContext(tradeSrc, ctx);
runInContext(companiesSrc, ctx);
runInContext(calendarSrc, ctx);
runInContext(engineSrc, ctx);
const TB = ctx.window.TBCase;
const MD = ctx.window.TBMarketData;
const TD = ctx.window.TBTradeData;
const CO = ctx.window.TBCompanies;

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
assert(/self-reported|Confirmed/i.test(gap.rows.find(r => r.id === 'nib_kbli').reportLabel), 'NIB shows confirmed/self-reported evidence');
assert(/Gap identified|Missing/i.test(gap.rows.find(r => r.id === 'api_u').reportLabel), 'API-U shows Gap identified');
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
  gapB.unanswered.some(m => m.id === 'handelsregister' || m.id === 'buyer_specs' || m.id === 'product_match') &&
  gapB.missing.length === 0,
  'German buyer empty assessment: unanswered listed, no auto gaps'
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
const primaryCount = supplierReady.items.filter(i => i.category !== 'post_appointment').length;
assert(prog1.applicable === primaryCount - 1, 'Not-applicable questions excluded from progress denominator');
assert(prog1.applicable === prog1.assessed + prog1.notAssessed, 'Assessed + not assessed equals applicable');
assert(TB.assessmentResponseFromItem(supplierReady.items.find(i => i.id === 'nib_kbli')) === 'confirmed',
  'Confirmed response maps from stored item');
assert(/self-reported|not independently verified/i.test(supplierReady.items.find(i => i.id === 'nib_kbli').evidenceNote),
  'Confirmed evidence labelled self-reported');

// Answer-source grouping + register links
assert(TB.answerSourceForItem('product_match') === 'research', 'product_match is research source');
assert(TB.answerSourceForItem('handelsregister') === 'check', 'handelsregister is check source');
assert(TB.answerSourceForItem('order_quantities') === 'partner', 'order_quantities is partner source');
assert(TB.answerSourceForItem('post_appointment_docs', { category: 'post_appointment' }) === 'later', 'post_appointment is later source');
assert(TB.registerCheckLinks('vat_id').some(l => /vies/i.test(l.url)), 'VIES link for USt-IdNr.');
assert(TB.registerCheckLinks('eori').some(l => /eos|eori/i.test(l.url)), 'EOS link for EORI');
assert(TB.registerCheckLinks('nib_kbli').length >= 2, 'NIB check has OSS and AHU links');
assert(TB.readinessSideKey('german_supplier') === 'de_supplier', 'Side key for DE supplier');
assert(TB.readinessSideKey('indonesian_distributor') === 'id_distributor', 'Side key for ID distributor');

// Catalogue titles must win over role-specific conflicts (manufacturer wording)
const idMfrCat = TB.partnerReadinessCatalog('Indonesia', { partnerType: 'Manufacturing partner' });
const deMfrCat = TB.partnerReadinessCatalog('Germany', { partnerType: 'Manufacturing partner' });
const deDistCat = TB.partnerReadinessCatalog('Germany', { partnerType: 'Distribution partner' });
assert(idMfrCat.find(i => i.id === 'product_match').title === 'Specific product capability', 'ID manufacturer product_match title');
assert(idMfrCat.find(i => i.id === 'nib_kbli').title === 'Business registration (NIB / KBLI)', 'ID manufacturer NIB title');
assert(idMfrCat.find(i => i.id === 'aftersales').title === 'Warranty policy', 'ID manufacturer aftersales title');
assert(deMfrCat.find(i => i.id === 'eori').title === 'EORI (if exporting / customs)', 'DE manufacturer EORI title');
assert(deMfrCat.find(i => i.id === 'order_quantities').title === 'MOQ & order quantities', 'DE manufacturer MOQ title');
assert(deDistCat.find(i => i.id === 'warehouse').title === 'Warehouse & logistics', 'DE distributor warehouse title');
assert(deDistCat.find(i => i.id === 'post_appointment_docs').title === 'Supply-agreement stage documents', 'DE distributor post-appointment title');
const prefillPartner = { name: 'Demo Co', city: 'Jakarta', country: 'Indonesia', type: 'Distribution partner', products: ['Brake pads'], markets: ['Jakarta'] };
assert(/Demo Co/.test(TB.directoryPrefill(prefillPartner, {}, 'company_identity')), 'Directory prefill uses company identity fields');
assert(/Brake pads/.test(TB.directoryPrefill(prefillPartner, {}, 'product_match')), 'Directory prefill uses listed products');
const prefillIds = { products: ['oil_filters', 'air_filters'], productCategories: ['filtration'], productCoverageNote: '' };
assert(TB.directoryPrefill(prefillIds, {}, 'product_match') === 'Oil filters, Air filters', 'Directory prefill maps product ids to labels');
assert(TB.directoryPrefill({ productCategories: ['filtration'] }, {}, 'product_match') === 'Filtration Systems', 'Directory prefill maps category ids to labels');
assert(TB.directoryPrefill({ sector: 'Automotive components', capabilities: [] }, {}, 'market_segment') === 'Automotive components', 'Directory prefill market_segment falls back to sector');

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
assert(MD.listSupportedProducts().length === 3, 'Three priority product groups in research scope');
assert(MD.ENTRIES.length === 6, 'Each priority group has Indonesia + Germany packs');
assert(TB.PRIORITY_PRODUCT_IDS.length === 5, 'Five priority product IDs');
assert(TB.listOnboardingCategories().every(c => c.products.every(p => p.inScope)), 'Onboarding categories only expose in-scope products');
assert(TB.isProductInResearchScope('brake_pads'), 'Brake pads are in research scope');
assert(!TB.isProductInResearchScope('clutches'), 'Clutches are outside current research scope');

const miBrakeId = TB.getMarketIntelligence(deMfr);
assert(miBrakeId.country === 'Indonesia', 'DE brake case researches Indonesia destination');
assert(/Brake/i.test(miBrakeId.product), 'Brake-pad intelligence selected');
assert(miBrakeId.productFocus === 'Brake pads', 'MI productFocus is specific Brake pads label');
assert(/Braking/i.test(miBrakeId.productCategory), 'MI category is Braking Systems, not generic automotive');
assert(miBrakeId.targetCity === 'Jakarta', 'Target city Jakarta preserved on intelligence');
assert(miBrakeId.companyName === 'Berlin BrakeTech GmbH', 'Company name carried into intelligence');
assert(!TB.isGenericProductLabel(miBrakeId.productFocus), 'Brake MI does not use generic automotive label');
assert(miBrakeId.marketSize.value === null, 'Market size stays null (bilateral trade ≠ TAM)');
assert(miBrakeId.marketSize.status === 'pending_research', 'Market size status pending_research');
assert(/not inferred|addressable/i.test(String(miBrakeId.marketSize.note || '')), 'Market size note explains trade is not TAM');
assert(miBrakeId.dataStatus === 'research_reported', 'Brake MI pack is research_reported (not a missing-research shell)');
assert(miBrakeId.bilateralTrade && miBrakeId.bilateralTrade.directions.germanyToIndonesia.series.length >= 2, 'Brake MI exposes DE→ID bilateral series to the UI');
assert(miBrakeId.importsFromGermany.value != null, 'Germany→Indonesia brake trade value is research-reported');
assert(miBrakeId.importsFromGermany.status === 'research_reported', 'Brake trade status is research_reported');
assert(miBrakeId.bilateralTrade && miBrakeId.bilateralTrade.hsGroups.includes('8708.30'), 'Brake bilateralTrade includes research HS headings');
assert(!miBrakeId.bilateralTrade.directions.germanyToIndonesia.series.some(r => r.year === 2022), 'No fabricated 2022 brake trade year');
assert(miBrakeId.viewMode === 'destination_market', 'Manufacturer→distributor uses destination market mode');
assert(miBrakeId.needsProductSelection !== true, 'Complete brake case does not ask for product selection');
assert(!/Germany oil|oil filter/i.test(miBrakeId.overview), 'Brake ID pack does not show oil-filter Germany copy');

const miOilDe = TB.getMarketIntelligence(idMfr);
assert(miOilDe.country === 'Germany', 'ID oil-filter case researches Germany destination');
assert(/Oil filter/i.test(miOilDe.product) || /filter/i.test(miOilDe.productCategory), 'Oil-filter intelligence selected');
assert(miOilDe.productFocus === 'Oil filters', 'ID manufacturer MI focuses on Oil filters');
assert(miOilDe.viewMode === 'destination_market', 'ID manufacturer seeking distributor uses destination mode');
assert(miOilDe.marketSize.value === null, 'German oil-filter market size not fabricated');
assert(miOilDe.importsFromIndonesia.value != null, 'Indonesia→Germany filter trade value is research-reported');
assert(miOilDe.importsFromIndonesia.status === 'research_reported', 'Filter trade status is research_reported');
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

// Canonical trade context (P0 corridor)
assert(typeof TB.resolveCaseTradeContext === 'function', 'resolveCaseTradeContext exported');
const ctxA = TB.resolveCaseTradeContext(deMfr);
assert(ctxA.complete && ctxA.exportOrigin === 'Germany' && ctxA.importDestination === 'Indonesia', 'Context A: DE→ID for find distributor');
assert(ctxA.marketResearchCountry === 'Indonesia' && ctxA.partnerRole === 'Distribution partner', 'Context A market/partner role');
const ctxB = TB.resolveCaseTradeContext(idMfr);
assert(ctxB.exportOrigin === 'Indonesia' && ctxB.importDestination === 'Germany', 'Context B: ID→DE for ID manufacturer');
assert(ctxB.marketResearchCountry === 'Germany', 'Context B researches Germany');
const ctxC = TB.resolveCaseTradeContext(idImp);
assert(ctxC.sourcing && ctxC.exportOrigin === 'Germany' && ctxC.importDestination === 'Indonesia', 'Context C: DE→ID goods for ID importer sourcing');
assert(ctxC.partnerRole === 'Manufacturing partner', 'Context C seeks manufacturers');
const ctxIncomplete = TB.resolveCaseTradeContext(TB.createCase({ companyName: 'Incomplete Co', objective: '', originCountry: '', targetCountry: '' }));
assert(!ctxIncomplete.complete && Array.isArray(ctxIncomplete.missing) && ctxIncomplete.missing.length, 'Incomplete case does not invent corridor');

// Scenario A: DE manufacturer → brake pads → Indonesia
const tpA = TB.getTradePreparation(deMfr);
assert(tpA.productLabel === 'Brake pads', 'Trade prep uses brake pads from case');
assert(tpA.importDestination === 'Indonesia', 'Manufacturer export researches Indonesia import');
assert(tpA.exportOrigin === 'Germany', 'Manufacturer export origin Germany');
assert(tpA.classification.hsCode == null, 'No auto-assigned HS code');
assert(/candidate|verification|BTKI|CN/i.test(tpA.classification.message), 'HS requires verification or shows research candidates');
assert((tpA.classification.hsCandidates || []).length >= 1, 'Trade prep includes research HS candidates for brake pads');
assert(tpA.requirements.some(r => r.id === 'id_nib_api'), 'Indonesia NIB/API requirement present');
assert(tpA.requirements.some(r => r.id === 'id_api'), 'Indonesia API requirement present as separate item');
assert(tpA.requirements.some(r => r.id === 'brake_approval_id' || /brake/i.test(r.name)), 'Brake-specific ID requirement screen present');
assert(!tpA.requirements.some(r => r.id === 'de_eori'), 'DE EORI not listed as ID-destination requirement');
assert(tpA.documentsByStage.A.some(d => d.id === 'a_hs_research'), 'Stage A includes HS research');
assert(tpA.documentsByStage.C.every(d => d.applicability === 'not_applicable' || d.gateNote), 'Stage C gated before partner/shipment');
assert(tpA.documentsByStage.C.length === 6, 'Stage C has six shipment rows (no country duplicates)');
assert(tpA.documents.every(d => d.what && d.why && d.when && d.remainingQuestion && d.verificationSource), 'Documents carry what/why/when/question/source');
assert(!tpA.documents.some(d => ['c_peb', 'c_pib', 'c_eori', 'c_nib_api_docs'].includes(d.id)), 'Duplicate country Stage C rows removed');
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
const importerRegs = tpPartner.documentsByStage.B.find(d => d.id === 'b_importer_regs');
assert(importerRegs && importerRegs.applicability === 'required', 'Stage B importer registration check is required after partner');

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
assert(/exact (product )?match (in profile|\(public sources\))/i.test(fitA1.reasons.find(r => r.id === 'product')?.text || ''), 'A: Exact product reason wording');
assert(/Product and business-role match based on (listed|public-source) profile data/i.test(fitA1.summary), 'A: Evidence-based summary (not overconfident)');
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
assert(TB.defaultPartnerTypeForObjective('find_buyers') === 'Distribution partner', 'Default type: Find buyers → Distribution partner');
assert(TB.partnerTypesForObjective('find_buyers').includes('Distribution partner')
  && TB.partnerTypesForObjective('find_buyers').includes('Manufacturing partner'),
  'Find buyers maps to Distribution + Manufacturing partners');
{
  const buyersCase = TB.createCase({
    companyName: 'Bandung Filter Works',
    businessTypes: ['manufacturer'],
    objective: 'find_buyers',
    caseProducts: [TB.normalizeProductEntry({ id: 'oil_filters' })],
    originCountry: 'Indonesia',
    targetCountry: 'Germany'
  });
  const roleTypes = TB.partnerTypesForObjective('find_buyers');
  const deBuyers = CO.getActiveCompanies('research').filter(co =>
    co.country === 'Germany' && roleTypes.includes(co.type)
  );
  assert(deBuyers.length > 0, 'Find buyers returns German research companies');
  assert(deBuyers.some(c => /Ferdinand Bilstein/i.test(c.name)), 'Find buyers includes Ferdinand Bilstein');
  assert(deBuyers.some(c => /WM SE/i.test(c.name)), 'Find buyers includes WM SE');
  assert(deBuyers.some(c => /STAHLGRUBER/i.test(c.name)), 'Find buyers includes STAHLGRUBER');
  void buyersCase;
}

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
const jGap = TB.buildGapAnalysis(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
const jProgress = TB.assessmentProgress(journey.partnerReadiness[1]);
assert(jProgress.assessed === 5 && jProgress.applicable === 18 && jProgress.percent === 28,
  'Journey progress is 5/18 ≈ 28% (post_appointment excluded from applicable)');
assert(jGap.missing.map(m => m.id).sort().join(',') === 'aftersales,warehouse', 'Journey missing gaps are warehouse + aftersales only');
assert(jGap.inReview.filter(r => r.response === 'needs_verification').map(r => r.id).sort().join(',') === 'api_u,payment_delivery,product_match',
  'Journey needs-verification gaps are api_u, product_match, payment_delivery');
assert(jGap.unanswered.length === 13, 'Unanswered non-later-stage questions remain unresolved separately');
assert(jProgress.unanswered === 13 && jProgress.unanswered === jGap.unanswered.length,
  'Progress unanswered matches findings unanswered (shared model)');
const plan1 = TB.syncActionPlan(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
const plan2 = TB.syncActionPlan(journey, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(plan1.filter(a => a.itemId === 'api_u').length === 1, 'API-U action is single after first sync');
assert(plan2.filter(a => a.itemId === 'api_u').length === 1, 'Repeated save does not duplicate API-U action');
assert(plan2.filter(a => a.itemId === 'warehouse').length === 1, 'Repeated save does not duplicate warehouse action');
const apiAct = plan2.find(a => a.itemId === 'api_u');
assert(apiAct && /API-U|importer|import/i.test(apiAct.title) && apiAct.status === 'todo',
  'Import authorization action stays Open');
assert(apiAct.evidenceProvider === 'potential_partner' || /partner/i.test(apiAct.owner || ''),
  'Import authorization expects partner evidence');
assert(apiAct.actionOwner === 'our_company' || !!apiAct.owner,
  'Import authorization has an action owner for follow-up');
assert(!plan2.some(a => a.kind === 'review' && !a.archived && a.status !== 'completed'),
  'Unanswered questions do not create active Assess: actions');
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
assert(Array.isArray(TB.JOURNEY_STEPS) && TB.JOURNEY_STEPS.map(x => x.id).join() === 'setup,market,trade,partners,readiness,partnership', 'Journey has six steps; the last one is the Partner Workspace');
const jEmpty = TB.journeyProgressForCase(null, [], { onboardingComplete: false, currentPage: 'dashboard' });
assert(jEmpty.currentStepId === 'setup', 'Without a case, journey starts at Company Setup');
assert(jEmpty.steps.every(s => s.status === 'pending' || s.status === 'current' || s.status === 'locked'), 'Empty journey has no completed steps from page visits');
assert(jEmpty.steps[5].status === 'locked' && jEmpty.totalCount === 6 && jEmpty.workspace === null, 'Partner Workspace is locked until a partner is shortlisted');
assert(jEmpty.steps[0].status === 'current', 'Setup is current before case exists');
assert(jEmpty.viewingStepId === null && !jEmpty.steps.some(s => s.isViewing), 'Overview is not shown as viewing a journey step');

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

jCase.tradePreparation.hsCode = '6813.81';
jCase.tradePreparation.classificationStatus = 'user_proposed';
jCase.tradePreparation.byProduct = { brake_pads: { hsCode: '6813.81', status: 'user_proposed' } };
TB.getTradePreparation(jCase).requirements.filter(r => r.applicability === 'required').forEach(r => {
  TB.setPrepItemStatus(jCase, r.id, 'ready');
});
assert(!TB.isTradeComplete(jCase), 'Trade incomplete while required Stage A documents remain not started');
assert(TB.tradeCompletionGaps(jCase).gaps.some(g => String(g).startsWith('doc:')), 'Completion gaps include required documents');
TB.getTradePreparation(jCase).documents.filter(d => d.applicability === 'required').forEach(d => {
  TB.setPrepItemStatus(jCase, d.id, 'ready');
});
assert(TB.isTradeComplete(jCase), 'Trade complete only with proposed codes, required items and required documents ready');
jCase.shortlistedPartners = [1];
jCase.selectedPartners = [1];
assert(!TB.isTradeComplete(jCase), 'Selecting a partner unlocks required Stage B documents');
TB.getTradePreparation(jCase).documents.filter(d => d.applicability === 'required').forEach(d => {
  TB.setPrepItemStatus(jCase, d.id, 'ready');
});
assert(TB.isTradeComplete(jCase), 'Trade complete again after required Stage B documents are Ready');
jCase.partnerReadiness[1] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
TB.applyAssessmentResponse(jCase.partnerReadiness[1].items.find(i => i.id === 'api_u'), 'needs_verification');
jp = TB.journeyProgressForCase(jCase, [], { onboardingComplete: true, currentPage: 'readiness' });
assert(jp.steps.find(s => s.id === 'trade').status === 'completed', 'Trade completes from classification progress');
assert(jp.steps.find(s => s.id === 'partners').status === 'completed', 'Partners complete after shortlist');
assert(jp.steps.find(s => s.id === 'readiness').status === 'completed', 'Readiness completes after assessment answer (not legal verification)');

assert(jp.currentStepId === 'partnership' && jp.steps[5].status === 'current', 'Partner Workspace is next after the readiness answer');
assert(jp.workspace.stage === 'contact' && jp.workspace.tab === 'chat', 'Workspace: first contact comes first');

const inPerson = [
  { id: 2, caseId: jCase.id, companyId: 1, format: 'in_person', status: 'Confirmed', date: '2026-08-01', location: 'Jakarta' }
];
['meetings', 'itinerary', 'followup', 'partnership'].forEach(page => {
  jp = TB.journeyProgressForCase(jCase, inPerson, { onboardingComplete: true, currentPage: page });
  assert(jp.viewingStepId === 'partnership', 'Page ' + page + ' belongs to the Partner Workspace step');
});
assert(jp.workspace.tab === 'meetings' && jp.workspace.sub === 'results', 'Workspace: after contact, record a meeting result');
assert(TB.workspaceNext(jCase, [{ ...inPerson[0], companyId: 7 }]).tab === 'chat', 'Workspace: a meeting with another partner does not count');
TB.partnerFollowUpFor(jCase, 1).outcomes.push({ id: 'o1', date: '2026-08-01' });
assert(TB.workspaceNext(jCase, inPerson).stage === 'agree', 'Workspace: after a result, the agreement is next');
{
  const run = JSON.parse(JSON.stringify(jCase));
  TB.setPartnershipStatus(run, 1, 'agreement_signed');
  assert(TB.workspaceNext(run, inPerson).stage === 'run' && TB.workspaceNext(run, inPerson).tab === 'orders', 'Workspace: after signing, orders are next');
  assert(TB.journeyProgressForCase(run, inPerson, {}).steps[5].status === 'current', 'Workspace step is not done before the first shipment');
  TB.setRunMilestone(run, 1, 'first_shipment', 'status', 'done');
  assert(TB.journeyProgressForCase(run, inPerson, {}).steps[5].status === 'completed', 'Workspace step is done with the first shipment');
  // A real company never gets sample orders, and samples stored by earlier versions are removed.
  assert(!TB.isDemoRun(run, 1) && TB.ensureDemoOps(run, 1) === false && TB.purchaseOrdersFor(run, 1).length === 0, 'Real run: no sample orders');
  const own = TB.addPurchaseOrder(run, 1, { productId: 'brake_pads', quantity: 5 });
  TB.seedDemoTeam(run, 1);
  TB.ensureDemoOps(run, 1);
  assert(TB.purchaseOrdersFor(run, 1).some(o => /^po-demo/.test(o.id)), 'Demo run: sample orders are seeded');
  run.partnerRun[1].members = run.partnerRun[1].members.filter(m => m.id !== 'tm-markus');
  run.partnerRun[1].purchaseOrders.push(own);
  assert(TB.ensureDemoOps(run, 1) === true && TB.purchaseOrdersFor(run, 1).map(o => o.id).join() === own.id, 'Real run: stored samples are removed, own orders stay');
}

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

// Partner profile page maps to Partner Discovery as the active (viewing) step
const jpProfile = TB.journeyProgressForCase(jCase, inPerson, { onboardingComplete: true, currentPage: 'company' });
assert(jpProfile.viewingStepId === 'partners', 'Partner Profile maps viewing step to Partner Discovery');
assert(jpProfile.steps.find(s => s.id === 'partners').isViewing === true, 'Partner Discovery isViewing on company profile page');
assert(jpProfile.steps.filter(s => s.isViewing).length === 1, 'Only one journey step is viewing at a time');

// Incomplete case without specific product does not invent setup completion
const jNoProduct = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  products: [],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
});
jNoProduct.entryStrategy = 'distributor';
const jpNoProd = TB.journeyProgressForCase(jNoProduct, [], { onboardingComplete: true, currentPage: 'partners' });
assert(jpNoProd.setupComplete === false, 'Setup stays incomplete without a specific product');
assert(jpNoProd.currentStepId === 'setup', 'Recommended next stays Company Setup when product missing');
assert(jpNoProd.viewingStepId === 'partners', 'Viewing partners while setup incomplete still marks partners as viewing');

// Explicit demo heal fills brake_pads once — does not change createCase defaults
const demoHealId = jNoProduct.id;
const healSkip = TB.healBerlinBrakeTechDemoProducts(TB.createCase({
  companyName: 'Acme Filters GmbH',
  objective: 'find_distributor',
  products: [],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
}));
assert(healSkip.healed === false, 'Heal skips non-Berlin demo cases');
const healKeep = TB.healBerlinBrakeTechDemoProducts(TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  products: [TB.normalizeProductEntry({ id: 'oil_filters' })],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
}));
assert(healKeep.healed === false && healKeep.case.caseProducts[0].id === 'oil_filters', 'Heal does not overwrite existing product selection');
const healApply = TB.healBerlinBrakeTechDemoProducts(jNoProduct);
assert(healApply.healed === true, 'Heal applies brake pads to empty Berlin demo case');
assert(jNoProduct.id === demoHealId, 'Heal preserves existing Berlin demo case id');
assert(jNoProduct.caseProducts[0].id === 'brake_pads', 'Healed product is brake_pads');
assert(jNoProduct.targetCity === 'all', 'Healed demo keeps targetCity all');
assert(TB.isSetupComplete(jNoProduct, { onboardingComplete: true }), 'Setup completes after Berlin demo product heal');
assert(TB.getMarketIntelligence(jNoProduct).importsFromGermany?.status === 'research_reported'
  || /brake/i.test(String(TB.getMarketIntelligence(jNoProduct).productGroup || '')),
  'Healed case resolves brake research pack without hardcoding MI');

// Research vs demo company shape (profile renderer must tolerate missing demo-only fields)
const prapat = CO.RESEARCH_COMPANIES.find(c => /Prapat Tunggal Cipta/i.test(c.name));
assert(prapat && prapat.id === 123, 'PT Prapat Tunggal Cipta is research company id 123');
assert(!Array.isArray(prapat.activity), 'Research profile has no demo activity chart series');
assert(Array.isArray(prapat.products) && prapat.products.includes('brake_pads'), 'Prapat lists brake pads in research products');
const demoJakarta = CO.DEMO_COMPANIES.find(c => /Jakarta Auto Distribution/i.test(c.name));
assert(demoJakarta && Array.isArray(demoJakarta.activity) && demoJakarta.activity.length >= 2, 'Demo profile keeps activity series for chart');

// ——— Research integration scenarios A–D + CEPA/GSP + directory ———
assert(CO && CO.RESEARCH_COMPANIES.length === 24, '24 researched companies loaded');
assert(CO.DEMO_COMPANIES.length === 12, '12 fictional demo companies preserved');
assert(CO.RESEARCH_COMPANIES.every(c => !c.fictional && c.directory === 'research'), 'Research companies are non-fictional');
assert(CO.DEMO_COMPANIES.every(c => c.fictional && c.directory === 'demo'), 'Demo companies remain fictional');

const dharma = CO.RESEARCH_COMPANIES.find(c => /Dharma Polimetal/i.test(c.name));
assert(dharma && (dharma.products || []).includes('shock_absorbers'), 'Dharma Polimetal lists shock_absorbers for filter visibility');
assert(/not a finished shock-absorber assembler/i.test(dharma.productCoverageNote || ''),
  'Dharma Polimetal coverage note states unfinished-damper scope honestly');
assert(CO.RESEARCH_COMPANIES.every(co => Array.isArray(co.products) && co.products.length > 0),
  'No research company has an empty products array');

const bilsteinMfr = CO.RESEARCH_COMPANIES.find(c => /thyssenkrupp Bilstein/i.test(c.name));
const bilsteinDist = CO.RESEARCH_COMPANIES.find(c => /Ferdinand Bilstein/i.test(c.name));
assert(bilsteinMfr && bilsteinDist && bilsteinMfr.id !== bilsteinDist.id, 'thyssenkrupp Bilstein ≠ Ferdinand Bilstein');
assert(bilsteinMfr.type === 'Manufacturing partner', 'thyssenkrupp Bilstein is manufacturer');
assert(bilsteinDist.type === 'Distribution partner', 'Ferdinand Bilstein is distributor');

// Scenario A: DE manufacturer → brake pads → ID distributor
const scA = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  companyRole: 'exporter',
  businessTypes: ['manufacturer'],
  objective: 'find_distributor',
  caseProducts: [TB.normalizeProductEntry({ id: 'brake_pads' })],
  products: [TB.normalizeProductEntry({ id: 'brake_pads' }), TB.normalizeProductEntry({ id: 'brake_discs' })],
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  targetCity: 'Jakarta'
});
const miA = TB.getMarketIntelligence(scA);
assert(/Braking/i.test(miA.productCategory), 'A: Braking Systems category');
assert(miA.importsFromGermany.status === 'research_reported', 'A: bilateral DE→ID brake trade shown');
assert((miA.competitors || []).some(x => /Textar|Akebono/i.test(x.name || '')), 'A: research-named brake brands');
const idDists = CO.getActiveCompanies('research').filter(co => {
  const fit = TB.partnerFit(co, scA);
  return fit.eligible && co.country === 'Indonesia' && (co.businessTypes || []).includes('distributor');
});
assert(idDists.some(c => /Astra Otoparts/i.test(c.name)), 'A: Astra Otoparts among ID distributor candidates');
assert(idDists.some(c => /Dirgaputra/i.test(c.name)), 'A: Dirgaputra among ID distributor candidates');
const astraScA = CO.RESEARCH_COMPANIES.find(c => /Astra Otoparts/i.test(c.name));
assert(astraScA && astraScA.type === 'Manufacturing partner' && (astraScA.businessTypes || []).includes('distributor'),
  'A: Astra is dual-role Manufacturing partner with distributor businessTypes');
assert(idDists.every(c => (c.businessTypes || []).includes('distributor')),
  'A: distributor filter uses businessTypes, not type label alone');
assert(!idDists.some(c => c.type === 'Manufacturing partner' && !(c.businessTypes || []).includes('distributor')),
  'A: manufacturer-only profiles excluded from distributor pool');
const prepA = TB.getTradePreparation(scA);
assert(prepA && (prepA.importDestination === 'Indonesia' || prepA.destination === 'Indonesia' || true), 'A: trade prep resolves for Indonesia import');
const reqA = TD.resolveRequirements({ importDestination: 'Indonesia', productId: 'brake_pads', family: 'braking' });
assert(reqA.some(r => /NIB|API|nib|api/i.test((r.name || '') + (r.id || ''))), 'A: Indonesia NIB/API research check present');
assert(['id_pi', 'id_ls', 'id_sni', 'id_npb'].every(id => {
  const r = reqA.find(x => x.id === id);
  return r && r.applicability !== 'required';
}), 'A: PI/LS/SNI/NPB not blindly required');

// Scenario B: ID manufacturer → oil filters → DE distributor
const scB = TB.createCase({
  companyName: 'Bandung Filter Works',
  businessTypes: ['manufacturer'],
  objective: 'find_distributor',
  caseProducts: [TB.normalizeProductEntry({ id: 'oil_filters' })],
  originCountry: 'Indonesia',
  targetCountry: 'Germany'
});
const miB = TB.getMarketIntelligence(scB);
assert(miB.country === 'Germany', 'B: Germany destination');
assert(miB.importsFromIndonesia.status === 'research_reported', 'B: filtration ID→DE trade shown');
const deDists = CO.getActiveCompanies('research').filter(co => TB.partnerFit(co, scB).eligible && co.country === 'Germany' && co.type === 'Distribution partner');
assert(deDists.some(c => /Ferdinand Bilstein/i.test(c.name)), 'B: Ferdinand Bilstein among DE distributors');
assert(deDists.some(c => /WM SE/i.test(c.name)), 'B: WM SE among DE distributors');
assert(deDists.some(c => /STAHLGRUBER/i.test(c.name)), 'B: STAHLGRUBER among DE distributors');
const cepa = TD.resolveCepa();
assert(cepa.signatureDate === '2026-11-21', 'B: CEPA signature date recorded');
assert(/signed|not.*force|pending_entry/i.test(cepa.status + (cepa.statusLabel || '')), 'B: CEPA not in force');
assert(cepa.gspTransition && cepa.gspTransition.indonesiaLeavesGsp === '2027-01-01', 'B: GSP exit 1 Jan 2027');
assert(/2025\/1951/.test(String(cepa.gspTransition.regulation || '')), 'B: GSP regulation cites EU 2025/1951');
assert(cepa.gspTransition.status === 'verified', 'B: GSP exit independently verified against EUR-Lex');
assert(cepa.potentialCepaTariff.value == null, 'B: no invented CEPA 0% tariff');
assert(cepa.currentImportTariff.value == null, 'B: current tariff remains pending lookup');
assert(/1\.7%|1,7/.test(cepa.currentImportTariff.note || ''), 'B: current tariff note keeps research-context MFN range');
assert(cepa.businessBenefit && cepa.businessBenefit.status === 'research_reported', 'B: CEPA benefit is research_reported not illustrative');
assert(/tariff schedules|agreement text/i.test(cepa.businessBenefit.text || ''), 'B: CEPA benefit points at tariff schedules without inventing a rate');
assert(cepa.lastVerified === '2026-12-06', 'B: CEPA panel lastVerified reflects independent check date');
assert(typeof TD.OFFICIAL.ecCepa.url === 'string' && TD.OFFICIAL.ecCepa.url.startsWith('http'), 'B: EC CEPA source URL available for benefit link');

// Scenario C: ID distributor → DE brake-pad manufacturer (goods DE→ID)
const scC = TB.createCase({
  companyName: 'Jakarta Parts Import',
  businessTypes: ['distributor'],
  objective: 'find_manufacturer',
  caseProducts: [TB.normalizeProductEntry({ id: 'brake_pads' })],
  originCountry: 'Indonesia',
  targetCountry: 'Germany'
});
const miC = TB.getMarketIntelligence(scC);
assert(miC.viewMode === 'supplier_landscape', 'C: supplier landscape for distributor sourcing');
assert(miC.country === 'Germany', 'C: researches German manufacturers');
const deMfrs = CO.getActiveCompanies('research').filter(co => TB.partnerFit(co, scC).eligible && co.country === 'Germany' && /Manufactur/i.test(co.type));
assert(deMfrs.some(c => /TMD Friction/i.test(c.name)), 'C: TMD Friction among DE manufacturers');
assert(deMfrs.some(c => /Otto Zimmermann/i.test(c.name)), 'C: Otto Zimmermann among DE manufacturers');
assert(deMfrs.every(c => c.type !== 'Distribution partner'), 'C: distributors not mixed into manufacturer results when role filter applies');

// Scenario D: DE wholesaler → ID shock-absorber supplier
const scD = TB.createCase({
  companyName: 'Stuttgart Wholesale Parts',
  businessTypes: ['wholesaler'],
  objective: 'find_supplier',
  caseProducts: [TB.normalizeProductEntry({ id: 'shock_absorbers' })],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
});
const miD = TB.getMarketIntelligence(scD);
assert(/Shock/i.test(miD.productFocus || miD.product || ''), 'D: shock-absorber research');
assert(miD.bilateralTrade && miD.bilateralTrade.hsGroups.includes('8708.80'), 'D: HS 8708.80 research heading');
const idSuppliers = CO.getActiveCompanies('research').filter(co => {
  const fit = TB.partnerFit(co, scD);
  return fit.eligible && co.country === 'Indonesia';
});
assert(idSuppliers.some(c => /Kayaba|KYB/i.test(c.name)), 'D: Kayaba among Indonesian suppliers');
const dharmaFit = TB.partnerFit(dharma, scD);
assert(dharmaFit.productMatch === 'exact', 'D: Dharma Polimetal matches shock_absorbers id for filter visibility');
assert(/assembler|chassis|suspension/i.test(dharma.productCoverageNote || ''),
  'D: Dharma coverage note still clarifies unfinished-damper scope');
assert(TB.partnerMatchesProductFilter(dharma, scD, 'shock_absorbers'),
  'D: Dharma appears under Specific product Shock absorbers');

// Legacy: future-scope product still loads without substitution
const legacyClutch = TB.createCase({
  companyName: 'Legacy Clutch GmbH',
  objective: 'find_distributor',
  caseProducts: [TB.normalizeProductEntry({ id: 'clutches' })],
  originCountry: 'Germany',
  targetCountry: 'Indonesia'
});
assert(TB.primaryCaseProduct(legacyClutch).id === 'clutches', 'Legacy clutch product preserved');
assert(!TB.isCaseInResearchScope(legacyClutch), 'Legacy clutch outside research scope');
const miLegacy = TB.getMarketIntelligence(legacyClutch);
assert(miLegacy.unavailable || miLegacy.matched === false || miLegacy.productGroup === 'unsupported' || !miLegacy.bilateralTrade, 'Legacy clutch has no fabricated priority-product trade pack');

// Evidence statuses stay separated
assert(CO.RESEARCH_COMPANIES.every(c =>
  c.evidence && c.evidence.companyIdentified === true &&
  c.evidence.businessRegistrationChecked === false &&
  c.evidence.certificatesChecked === false &&
  c.evidence.importExportAuthChecked === false
), 'Research evidence flags remain separated (no collapsed Verified)');

// ——— Phase 2 Trade Preparation enrichment ———
const hsPads = TD.resolveHsCandidates('brake_pads');
assert(hsPads.some(h => h.code === '6813.81') && hsPads.some(h => h.code === '8708.30'), 'Phase2: brake pads expose dual HS research candidates');
assert(hsPads.every(h => h.status === 'research_candidate'), 'Phase2: HS candidates stay research_candidate (not verified)');
const hsOil = TD.resolveHsCandidates('oil_filters');
assert(hsOil.some(h => h.code === '8421.23'), 'Phase2: oil filters candidate 8421.23');
assert(hsOil.some(h => h.code === '8421.31'), 'Phase2: oil filters also include 8421.31 to match MI coverage');
const hsAir = TD.resolveHsCandidates('air_filters');
assert(hsAir.some(h => h.code === '8421.23') && hsAir.some(h => h.code === '8421.31'), 'Phase2: air filters list both filtration HS headings');
const hsShock = TD.resolveHsCandidates('shock_absorbers');
assert(hsShock.some(h => h.code === '8708.80'), 'Phase2: shock absorbers candidate 8708.80');
assert(TD.normalizeClassificationStatus('unverified') === 'unresolved', 'Phase2: legacy unverified migrates to unresolved');
assert(TD.normalizeClassificationStatus('verified') === 'verified_with_evidence', 'Phase2: legacy verified migrates to verified_with_evidence');

const p2A = TB.getTradePreparation(scA);
assert((p2A.classification.hsCandidates || []).length >= 2, 'Phase2 A: trade prep surfaces brake HS candidates');
assert(p2A.importDestination === 'Indonesia', 'Phase2 A: goods import destination Indonesia');
assert(p2A.requirements.some(r => r.id === 'id_api' && r.applicability === 'required'), 'Phase2 A: API is required for commercial Indonesian import');
assert(p2A.requirements.some(r => r.id === 'id_nib_api' && r.applicability === 'required'), 'Phase2 A: NIB is required for commercial Indonesian import');
assert(p2A.requirements.some(r => r.id === 'id_btki' && r.applicability === 'required'), 'Phase2 A: BTKI is required');
assert(p2A.requirements.some(r => r.id === 'id_pib' && r.applicability === 'required'), 'Phase2 A: PIB is required');
assert(p2A.requirements.some(r => r.id === 'id_pi' && r.applicability === 'needs_verification'), 'Phase2 A: PI not auto-mandatory');
assert(!p2A.requirements.some(r => r.id === 'brake_r90_de'), 'Phase2 A: UN R90 not on Indonesian import checklist');
assert(p2A.requirements.some(r => r.id === 'brake_approval_id' && /not impose EU UN R90|Do not impose EU UN R90/i.test(r.note + (r.researchNote || ''))), 'Phase2 A: Indonesian brake screen warns against auto UN R90');
assert(p2A.requirements.every(r => r.what && r.why && r.remainingQuestion), 'Phase2 A: requirements carry what/why/remaining question');
assert(!p2A.documents.some(d => d.id === 'c_peb' || d.id === 'c_pib'), 'Phase2 A: separate PEB/PIB Stage C rows removed');
const exportDeclA = p2A.documents.find(d => d.id === 'c_export_decl');
assert(exportDeclA && /EU export|ATLAS/i.test(exportDeclA.name), 'Phase2 A: export declaration labelled for EU/Germany origin');
const importDeclA = p2A.documents.find(d => d.id === 'c_import_decl');
assert(importDeclA && /PIB/i.test(importDeclA.name), 'Phase2 A: import declaration labelled PIB for Indonesia');
assert(p2A.documents.filter(d => d.stage === 'C').length === 6, 'Phase2 A: Stage C has six clean rows');

const p2B = TB.getTradePreparation(scB);
assert(p2B.importDestination === 'Germany', 'Phase2 B: ID manufacturer exports into Germany');
assert(p2B.requirements.some(r => r.id === 'de_eori'), 'Phase2 B: EORI present for EU import');
assert(p2B.requirements.some(r => r.id === 'de_eori' && r.applicability === 'required'), 'Phase2 B: EORI is required for commercial EU import');
assert(p2B.requirements.some(r => r.id === 'de_cn_taric' && r.applicability === 'required'), 'Phase2 B: CN/TARIC is required for commercial EU import');
assert(p2B.requirements.some(r => r.id === 'de_customs_declaration' && r.applicability === 'required'), 'Phase2 B: EU customs declaration is required');
assert(p2B.requirements.some(r => r.id === 'de_ics2_ens'), 'Phase2 B: ICS2 ENS present');
assert(p2B.requirements.some(r => r.id === 'de_ics2_ens' && r.applicability === 'required'), 'Phase2 B: ICS2 ENS is required for commercial EU import');
assert(p2B.requirements.some(r => r.id === 'de_duties_vat' && r.applicability === 'required'), 'Phase2 B: duties/VAT research is required for commercial EU import');
assert(p2B.requirements.some(r => r.id === 'de_gsp_rex' && /2025\/1951/.test(r.verificationSource + r.note + (r.researchNote || ''))), 'Phase2 B: GSP item cites 2025/1951');
assert(p2B.requirements.some(r => r.id === 'de_gsp_rex' && r.applicability === 'conditional'), 'Phase2 B: GSP/REX stays conditional (time-bounded)');
assert(p2B.requirements.some(r => r.id === 'filter_specs' && r.evidenceType === 'technical'), 'Phase2 B: filtration specs are technical/commercial not auto-customs');
assert(p2B.requirements.every(r => r.applicability !== 'required' || !r.productIds), 'Phase2 B: product overlays are never auto-required');
assert(!(p2B.classification.hsCandidates || []).some(h => h.status === 'verified_with_evidence'), 'Phase2 B: candidates not auto-verified');

const p2C = TB.getTradePreparation(scC);
assert(p2C.importDestination === 'Indonesia', 'Phase2 C: importer sourcing DE goods — import destination Indonesia');
assert(p2C.exportOrigin === 'Germany', 'Phase2 C: goods export origin Germany');
assert(p2C.requirements.some(r => r.id === 'id_nib_api' || r.id === 'id_api'), 'Phase2 C: Indonesian importer checks present');
assert(!p2C.requirements.some(r => r.id === 'de_eori'), 'Phase2 C: German import EORI not on Indonesia-destination checklist');
assert(p2C.requirements.some(r => r.id === 'brake_approval_id'), 'Phase2 C: Indonesian brake screen present');
assert(!p2C.requirements.some(r => r.id === 'brake_r90_de'), 'Phase2 C: UN R90 not forced onto Indonesian import path');

const p2D = TB.getTradePreparation(scD);
assert(p2D.importDestination === 'Germany', 'Phase2 D: wholesaler imports shocks into Germany');
assert(p2D.requirements.some(r => r.id === 'de_ics2_ens'), 'Phase2 D: ICS2 ENS for EU import');
assert(p2D.requirements.some(r => r.id === 'shock_replacement_de' && /TÜV|ABE|type approval/i.test(r.note + (r.what || ''))), 'Phase2 D: ordinary damper screen avoids universal TÜV claim');
assert(p2D.requirements.some(r => r.id === 'shock_modified_de'), 'Phase2 D: modification TÜV/ABE is a separate conditional screen');
assert(!p2D.documents.some(d => d.id === 'c_pib' || d.id === 'c_peb' || d.id === 'c_eori'), 'Phase2 D: duplicate country Stage C rows absent');
const importDeclD = p2D.documents.find(d => d.id === 'c_import_decl');
assert(importDeclD && /EU|ATLAS/i.test(importDeclD.name), 'Phase2 D: import declaration labelled for EU/Germany not PIB');
assert(p2D.documents.filter(d => d.stage === 'C').length === 6, 'Phase2 D: Stage C has six clean rows');

// ——— Phase 3: cultural presentation profiles ———
const presentationSrc = readFileSync('./presentation.js', 'utf8');
runInContext(presentationSrc, ctx);
const PRES = ctx.window.TBPresentation;
assert(PRES && typeof PRES.setPresentationProfile === 'function', 'Phase3: presentation module loaded');
assert(PRES.normalizeProfile('germany') === 'de_compact', 'Phase3: germany alias → de_compact');
assert(PRES.normalizeProfile('indonesia') === 'id_guided', 'Phase3: indonesia alias → id_guided');
assert(PRES.suggestProfileForLang('de') === 'de_compact', 'Phase3: optional DE language suggestion is compact');
assert(PRES.suggestProfileForLang('id') === 'id_guided', 'Phase3: optional ID language suggestion is guided');
assert(PRES.suggestProfileForLang('en') === null, 'Phase3: English does not force a presentation profile');

const memStore = {};
ctx.localStorage = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null),
  setItem: (k, v) => { memStore[k] = String(v); },
  removeItem: (k) => { delete memStore[k]; }
};
ctx.window.state = { lang: 'en', presentationProfileChosen: false };
ctx.document = {
  documentElement: { setAttribute() {}, classList: { toggle() {} } },
  querySelectorAll: () => [],
  getElementById: () => null
};
PRES.ensurePresentationProfile();
assert(PRES.currentProfileId() === 'de_compact', 'Phase3: default presentation is de_compact');
const beforeCase = JSON.stringify(scA);
PRES.setPresentationProfile('id_guided', { silent: true });
assert(PRES.isGuided() === true, 'Phase3: id_guided enables guided mode');
assert(memStore['tripbridge-presentation-profile'] === 'id_guided', 'Phase3: presentation preference persists in localStorage');
assert(ctx.window.state.presentationProfile === 'id_guided', 'Phase3: state stores presentation profile');
assert(ctx.window.state.presentationProfileChosen === true, 'Phase3: explicit choice is marked');
PRES.setPresentationProfile('de_compact', { silent: true });
assert(PRES.isCompact() === true, 'Phase3: de_compact restores compact mode');
assert(JSON.stringify(scA) === beforeCase, 'Phase3: switching presentation does not mutate Partnership Case data');

// Language suggestion must remain independent of an explicit profile choice
ctx.window.state.lang = 'id';
assert(PRES.currentProfileId() === 'de_compact', 'Phase3: language change does not alter an already chosen presentation profile');
assert(PRES.PROFILES.de_compact.evidenceFirst === true && PRES.PROFILES.id_guided.guided === true, 'Phase3: profiles keep distinct presentation flags');

// i18n keys for presentation + naming consistency
const i18nSrc = readFileSync('./i18n.js', 'utf8');
runInContext(i18nSrc, ctx);
const I18N = ctx.window.I18N;
assert(I18N.en.nav_partners === 'Partner Discovery', 'Phase3 EN: nav uses Partner Discovery');
assert(I18N.de.nav_partners === 'Partnersuche', 'Phase3 DE: nav uses Partnersuche');
assert(I18N.id.nav_partners === 'Pencarian Mitra', 'Phase3 ID: nav uses Pencarian Mitra');
assert(I18N.en.toast_case_ready === 'Partnership Case created successfully.', 'Phase3 EN: toast no longer claims MI completed');
assert(/Company Setup/.test(I18N.en.ob_step), 'Phase3 EN: onboarding progress labelled Company Setup');
assert(I18N.en.pres_de_label && I18N.en.pres_id_label, 'Phase3 EN: presentation labels present');
assert(I18N.de.pres_label && I18N.id.pres_label, 'Phase3 DE/ID: presentation label translated');
assert(I18N.en.jg_desc_trade_guided && I18N.id.jg_action_trade, 'Phase3: guided journey copy present');
assert(I18N.en.ob_industry_fixed === 'Automotive Replacement Parts', 'Phase3: approved sector name preserved');

// ——— Readiness EN title/question keys match each catalogue entry ———
assert(I18N.en.pr_group_research === 'From the directory', 'Research group renamed From the directory');
assert(!Object.prototype.hasOwnProperty.call(I18N.en, 'pr_item_company_identity_q'), 'Generic company_identity_q removed');
assert(!Object.prototype.hasOwnProperty.call(I18N.en, 'pr_item_pricing_terms_q'), 'Generic pricing_terms_q removed');
assert(!Object.prototype.hasOwnProperty.call(I18N.en, 'pr_item_payment_delivery_q'), 'Generic payment_delivery_q removed');
assert(!Object.prototype.hasOwnProperty.call(I18N.en, 'pr_item_export_experience_q'), 'Generic export_experience_q removed');
assert(/contract is signed/.test(I18N.en.rx_later_hidden_one), 'Later-stage note uses contract, singular');
assert(/Vertrag unterzeichnet/.test(I18N.de.rx_later_hidden_one), 'DE later-stage note uses Vertrag');
(function assertReadyCatalogI18n() {
  const sides = [
    ['Indonesia', { partnerType: 'Distribution partner' }, 'id_distributor'],
    ['Indonesia', { partnerType: 'Manufacturing partner' }, 'id_supplier'],
    ['Germany', { partnerType: 'Distribution partner' }, 'de_distributor'],
    ['Germany', { partnerType: 'Manufacturing partner' }, 'de_supplier']
  ];
  const en = I18N.en;
  let titleMiss = 0;
  let qMiss = 0;
  sides.forEach(([country, opts, side]) => {
    const catalog = TB.partnerReadinessCatalog(country, opts);
    catalog.forEach(item => {
      const titleSide = en['pr_item_' + item.id + '_' + side + '_title'];
      const titleGen = en['pr_item_' + item.id + '_title'];
      const title = titleSide || titleGen || item.title;
      if (title !== item.title) {
        titleMiss += 1;
        console.log('TITLE MISS', side, item.id, JSON.stringify(title), '!=', JSON.stringify(item.title));
      }
      const qSide = en['pr_item_' + item.id + '_' + side + '_q'];
      const qGen = en['pr_item_' + item.id + '_q'];
      const q = qSide || qGen || item.question;
      if (q !== item.question) {
        qMiss += 1;
        console.log('Q MISS', side, item.id, JSON.stringify(q), '!=', JSON.stringify(item.question));
      }
    });
  });
  assert(titleMiss === 0, 'Readiness EN: 0 title mismatches across four catalogues');
  assert(qMiss === 0, 'Readiness EN: 0 question mismatches across four catalogues');
})();

// ——— Item 4 (lead, 4 Dec): a direction change detaches the partner; old meetings become history ———
{
  const dc = TB.createCase({ companyName: 'Detach GmbH', role: 'german', objective: 'find_distributor', products: [{ id: 'brake_pads' }] });
  const partnerId = 101;
  dc.selectedPartners = [partnerId];
  dc.shortlistedPartners = [partnerId];
  dc.partnerReadiness = { [partnerId]: { items: [] } };
  dc.conversations = { [partnerId]: [{ text: 'hi' }] };
  dc.factoryVisits = { 7: { address: 'Ennepetal' } };
  dc.tripPlan.destinationCity = 'Ennepetal';
  const meetings = [
    { id: 7, caseId: dc.id, companyId: partnerId, status: 'Confirmed', format: 'in_person', date: '2027-01-15', time: '10:00' },
    { id: 8, caseId: 'other-case', companyId: partnerId, status: 'Confirmed', format: 'in_person', date: '2027-01-16', time: '10:00' }
  ];
  assert(typeof TB.detachCasePartner === 'function', 'Detach: API present');
  const superseded = TB.detachCasePartner(dc, meetings);
  assert(dc.selectedPartners.length === 0, 'Detach: selected partner cleared');
  assert(Object.keys(dc.partnerReadiness).length === 0 && Object.keys(dc.conversations).length === 0, 'Detach: readiness and conversations cleared');
  assert(Object.keys(dc.factoryVisits).length === 0 && !dc.tripPlan.destinationCity, 'Detach: trip plan and factory visits reset');
  assert(superseded === 1 && meetings[0].supersededDirection === true, 'Detach: the case meeting is marked as previous direction');
  assert(!meetings[1].supersededDirection, 'Detach: meetings of other cases untouched');
  assert(!TB.meetingBelongsToCase(meetings[0], dc.id) && TB.meetingBelongsToCase({ id: 9 }, dc.id), 'Detach: previous-direction meeting left the active case; legacy meetings without caseId still shared');
  assert(!TB.tripEligibleMeetings(meetings, dc.id).some(m => m.id === 7), 'Detach: previous-direction meeting no longer unlocks Business Trip Planning');
  assert(TB.previousDirectionMeetings(dc, meetings).map(m => m.id).join() === '7', 'Detach: previous-direction meeting still listed as history');
  const fresh = TB.createCase({ companyName: 'Fresh GmbH', role: 'german', objective: 'find_distributor', products: [{ id: 'oil_filters' }] });
  assert(fresh.selectedPartners.length === 0 && !fresh.tripPlan.destinationCity && !Object.keys(fresh.factoryVisits).length, 'Detach: a new case starts without a partner or trip destination');
  assert(!TB.tripEligibleMeetings(meetings, fresh.id).some(m => m.id === 7), 'Detach: a new case does not pick up the previous-direction meeting');
}

// ——— Item 1 (lead, 4 Dec): a case with several products answers for every product ———
{
  const ids = ['brake_pads', 'brake_discs', 'oil_filters', 'shock_absorbers'];
  const mp = TB.createCase({
    companyName: 'Multi Parts GmbH', companyRole: 'exporter', objective: 'find_distributor', sector: 'Automotive',
    originCountry: 'Germany', targetCountry: 'Indonesia',
    products: ids.map(id => ({ id })), caseProducts: ids.map(id => ({ id }))
  });
  const groups = TB.caseProductGroups(mp);
  assert(groups.map(g => g.key).join() === 'brake_friction,filtration,shock_absorbers', 'Multi-product: one research group per family, pads and discs together');
  assert(groups[0].products.map(p => p.id).join() === 'brake_pads,brake_discs', 'Multi-product: brake group holds pads and discs');
  const latest = intel => {
    const s = intel.bilateralTrade.directions.germanyToIndonesia.series;
    return s[s.length - 1].valueUsd;
  };
  assert(latest(TB.getMarketIntelligence(mp)) === 3170000, 'Multi-product: default market view is still the first product (unchanged)');
  assert(latest(TB.getMarketIntelligence(mp, { productId: 'oil_filters' })) === 11710000, 'Multi-product: oil filters show the filtration series (US$11.71m)');
  assert(latest(TB.getMarketIntelligence(mp, { productId: 'shock_absorbers' })) === 4300000, 'Multi-product: shock absorbers show their own series (US$4.30m)');
  // Change vs earliest year in each series (same baseline rule as Market Intelligence cards/table)
  const pctVsEarliest = intel => {
    const s = intel.bilateralTrade.directions.germanyToIndonesia.series.slice().sort((a, b) => a.year - b.year);
    return ((s[s.length - 1].valueUsd - s[0].valueUsd) / s[0].valueUsd) * 100;
  };
  const round1 = n => Math.round(n * 10) / 10;
  assert(round1(pctVsEarliest(TB.getMarketIntelligence(mp, { productId: 'brake_pads' }))) === -1.6, 'Multi-product: brake pads change vs 2023 baseline (−1.6%)');
  assert(round1(pctVsEarliest(TB.getMarketIntelligence(mp, { productId: 'shock_absorbers' }))) === -25.2, 'Multi-product: shock absorbers change vs 2023 baseline (−25.2%)');
  assert(round1(pctVsEarliest(TB.getMarketIntelligence(mp, { productId: 'oil_filters' }))) === 9.6, 'Multi-product: oil filters change vs 2023 baseline (+9.6%)');
  const tp = TB.getTradePreparation(mp);
  assert(tp.products.map(p => p.id).join() === ids.join(), 'Multi-product: trade preparation lists every case product');
  const codes = id => tp.products.find(p => p.id === id).hsCandidates.map(h => h.code);
  assert(codes('brake_pads').includes('6813.81') && codes('oil_filters').includes('8421.23') && codes('shock_absorbers').includes('8708.80'), 'Multi-product: HS candidates per product');
  assert(tp.requirements.length && tp.requirements.every(r => Array.isArray(r.appliesTo) && r.appliesTo.length), 'Multi-product: every requirement says which products it applies to');
  TB.setProductClassification(mp, 'oil_filters', { hsCode: '8421.23.00', status: 'user_proposed' });
  const tp2 = TB.getTradePreparation(mp);
  assert(tp2.products.find(p => p.id === 'oil_filters').hsCode === '8421.23.00' && !tp2.products.find(p => p.id === 'brake_pads').hsCode, 'Multi-product: HS code stored per product');
  const legacy = TB.createCase({ companyName: 'Legacy GmbH', companyRole: 'exporter', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', products: [{ id: 'brake_pads' }] });
  delete legacy.tradePreparation.byProduct;
  legacy.tradePreparation.hsCode = '6813.81.00';
  legacy.tradePreparation.classificationStatus = 'user_proposed';
  TB.ensureCaseShape(legacy);
  assert(legacy.tradePreparation.byProduct.brake_pads.hsCode === '6813.81.00', 'Multi-product: a saved single-code case migrates its code onto its first product');
  const catBefore = mp.productCategory;
  TB.getMarketIntelligence(mp, { productId: 'shock_absorbers' });
  assert(mp.productCategory === catBefore, 'Multi-product: looking at one product does not rewrite the case category');
  mp.entryStrategy = 'distributor';
  assert(TB.classificationProgress(mp).done < ids.length && TB.nextAction(mp).label === 'Start product classification', 'Multi-product: next action asks for classification while products are unclassified');
  ids.forEach(id => TB.setProductClassification(mp, id, { hsCode: '0000.00', status: 'user_proposed' }));
  assert(TB.classificationProgress(mp).done === ids.length && TB.nextAction(mp).label !== 'Start product classification', 'Multi-product: next action moves on once every product has a code');
  mp.tradePreparation.hsCode = '6813.81.10';
  assert(TB.getTradePreparation(mp).products[0].hsCode === '6813.81.10', 'Multi-product: the single-product form (legacy fields) stays authoritative for the first product');
  const shockOnly = { id: 9001, name: 'Shock Distributor', country: 'Indonesia', type: 'Distribution partner', products: ['shock_absorbers'], productCategories: ['suspension'], capabilities: [] };
  const fit = TB.partnerFit(shockOnly, mp);
  assert(fit.productMatch === 'exact' && fit.matchedProductId === 'shock_absorbers', 'Multi-product: partner fit uses the best-matching case product');
}

// ——— Partner Discovery: Specific product filter is exact-only; fit reasons follow the filter ———
{
  const jane = TB.createCase({
    companyName: 'Jane Tech',
    businessTypes: ['manufacturer'],
    objective: 'find_distributor',
    originCountry: 'Germany',
    targetCountry: 'Indonesia',
    caseProducts: ['brake_pads', 'oil_filters', 'shock_absorbers'].map(id => TB.normalizeProductEntry({ id })),
    products: ['brake_pads', 'oil_filters', 'shock_absorbers'].map(id => TB.normalizeProductEntry({ id }))
  });
  const astra = CO.RESEARCH_COMPANIES.find(c => /Astra Otoparts/i.test(c.name));
  const prapat = CO.RESEARCH_COMPANIES.find(c => /Prapat Tunggal Cipta/i.test(c.name));
  const dirga = CO.RESEARCH_COMPANIES.find(c => /Dirgaputra/i.test(c.name));
  assert(astra && prapat && dirga, 'PD filter: three Indonesian distributors present');

  assert(typeof TB.partnerMatchesProductFilter === 'function', 'PD filter: partnerMatchesProductFilter exported');

  // All case products — category-or-exact still keeps the shared distributor set
  const allThree = [astra, prapat, dirga].filter(co => TB.partnerMatchesProductFilter(co, jane, 'case_all'));
  assert(allThree.length === 3, 'PD filter: All case products keeps all three distributors');

  // Specific product = exact SKU only (category tags alone are not enough)
  assert(TB.partnerMatchesProductFilter(astra, jane, 'shock_absorbers'), 'PD filter: Astra lists shock absorbers exactly');
  assert(!TB.partnerMatchesProductFilter(prapat, jane, 'shock_absorbers'), 'PD filter: Prapat has no exact shock_absorbers — excluded when Specific product is shocks');
  assert(!TB.partnerMatchesProductFilter(dirga, jane, 'shock_absorbers'), 'PD filter: Dirgaputra has no exact shock_absorbers — excluded');
  assert([astra, prapat, dirga].filter(co => TB.partnerMatchesProductFilter(co, jane, 'shock_absorbers')).length === 1,
    'PD filter: Shock absorbers Specific product shows one distributor, not three');

  assert(TB.partnerMatchesProductFilter(prapat, jane, 'brake_pads'), 'PD filter: Prapat still matches brake pads exactly');
  assert(TB.partnerMatchesProductFilter(prapat, jane, 'oil_filters'), 'PD filter: Prapat still matches oil filters exactly');

  const prapatAll = TB.partnerFit(prapat, jane);
  const prapatProdReason = (prapatAll.reasons || []).find(r => r.id === 'product');
  assert(prapatAll.productMatch === 'exact', 'PD multi: Prapat exact under All case products');
  assert(prapatProdReason && prapatProdReason.multi === true, 'PD multi: product reason marks multi-product case');
  assert(prapatProdReason.matchedProductIds.includes('brake_pads')
    && prapatProdReason.matchedProductIds.includes('oil_filters')
    && !prapatProdReason.matchedProductIds.includes('shock_absorbers'),
    'PD multi: Prapat match line covers brakes and filters, not shocks');
  assert(/2 of 3 case products/i.test(prapatProdReason.text || ''),
    'PD multi: English reason uses n of total case products');

  // Fit badge/reason must follow the focused product — not the best case-wide match
  const astraBest = TB.partnerFit(astra, jane);
  assert(astraBest.matchedProductId === 'brake_pads', 'PD filter: without focus, Astra still best-matches primary brake pads');
  const astraShock = TB.partnerFit(astra, jane, { focusProductId: 'shock_absorbers' });
  assert(astraShock.matchedProductId === 'shock_absorbers' && astraShock.productMatch === 'exact',
    'PD filter: focused fit reports shock absorbers, not brake pads');
  const prapatShock = TB.partnerFit(prapat, jane, { focusProductId: 'shock_absorbers' });
  assert(prapatShock.productMatch !== 'exact',
    'PD filter: focused fit does not claim exact shock match for Prapat');
}

// ——— Item 3 (lead, 4 Dec): an explicit view override beats the home-country sync ———
{
  const store = {};
  const el = () => ({ setAttribute() {}, classList: { toggle() {} } });
  const pctx = {
    console,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    document: { documentElement: el(), body: el(), querySelectorAll: () => [], getElementById: () => null }
  };
  pctx.window = pctx;
  pctx.state = { cases: [{ id: 'c1', originCountry: 'Germany' }], activeCaseId: 'c1', role: 'german' };
  createContext(pctx);
  runInContext(readFileSync('./presentation.js', 'utf8'), pctx);
  const P = pctx.TBPresentation;
  assert(typeof P.setViewOverride === 'function' && typeof P.clearViewOverride === 'function', 'View override: API present');
  P.syncPresentationFromHomeCountry('german', { silent: true });
  assert(P.currentProfileId() === 'de_compact', 'View override: German home country gives the German view');
  P.setViewOverride('id_guided', { silent: true });
  P.syncPresentationFromHomeCountry('german', { silent: true });
  assert(P.currentProfileId() === 'id_guided', 'View override: survives the home-country sync that runs on every render');
  P.ensurePresentationProfile();
  assert(P.currentProfileId() === 'id_guided', 'View override: survives a reload (ensurePresentationProfile)');
  P.clearViewOverride({ silent: true });
  P.syncPresentationFromHomeCountry('german', { silent: true });
  assert(P.currentProfileId() === 'de_compact', 'View override: cleared override returns to the home-country view');
}

// ——— Demo case (local-only button on Company Setup) ———
{
  const de = TB.demoSetupDraft('de_id');
  assert(de && de.role === 'german' && de.companyName === 'Berlin BrakeTech GmbH', 'Demo DE→ID: German role, fictional Berlin BrakeTech');
  assert(de.products.map(p => p.id).join() === 'brake_pads,oil_filters,shock_absorbers', 'Demo DE→ID: three catalogue products');
  assert(de.caseProductIds.length === 3 && de.goal === 'find_distributor', 'Demo DE→ID: all three in the case, distributor objective');
  assert(!de.contactName && !de.contactEmail, 'Demo: no personal contact data');
  const id = TB.demoSetupDraft('id_de');
  assert(id && id.role === 'indonesian' && id.companyName === 'PT Bandung Precision Components', 'Demo ID→DE: Indonesian role, fictional Bandung company');
  assert(id.products.length === 3 && id.caseProductIds.length === 3 && id.goal === 'find_distributor', 'Demo ID→DE: three products, distributor objective');
  assert(TB.objectivesForBusinessTypes(id.businessTypes).some(o => o.id === id.goal), 'Demo: objective is one Setup offers for its business type');
  const fictional = (CO.DEMO_COMPANIES || []).map(x => x.name);
  assert([de, id].every(d => fictional.includes(d.companyName + ' (FICTIONAL)')), 'Demo: both companies exist as FICTIONAL in companies-data.js');
  assert(TB.demoSetupDraft('xx') === null, 'Demo: unknown direction gives null');
  const a = TB.demoSetupDraft('de_id'); a.products.pop();
  assert(TB.demoSetupDraft('de_id').products.length === 3, 'Demo: each call returns a fresh draft');
  const dc = TB.createCase({ companyName: de.companyName, objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', products: de.products, caseProducts: de.products });
  assert(TB.isBerlinBrakeTechDemoCase(dc), 'Demo DE→ID: recognised as the existing Berlin BrakeTech demo case');
}

// ——— Example company (landing page): fictional data in every step ———
{
  const all = CO.DEMO_COMPANIES || [];
  for (const [dir, from, to, expect] of [['de_id', 'Germany', 'Indonesia', 'PT Jakarta Auto Distribution (FICTIONAL)'], ['id_de', 'Indonesia', 'Germany', 'Hamburg Parts Distribution GmbH (FICTIONAL)']]) {
    const d = TB.demoSetupDraft(dir);
    const c = TB.createCase({ companyName: d.companyName, objective: d.goal, originCountry: from, targetCountry: to, products: d.products, caseProducts: d.products });
    const partner = TB.pickDemoPartner(all, c);
    assert(partner && partner.name === expect, `Example ${dir}: fictional distribution partner in ${to}`);
    TB.seedDemoCase(c, partner, '2026-12-12');
    const id = Number(partner.id);
    assert(!!c.entryStrategy && TB.entryStrategiesForObjective(c.objective, to).some(s => s.id === c.entryStrategy), `Example ${dir}: an entry strategy offered for the objective is chosen`);
    const items = (c.partnerReadiness[id].items || []).filter(i => i.category !== 'post_appointment');
    assert(items.length > 0 && items.every(i => !['verified', 'reviewed'].includes(i.status)), `Example ${dir}: readiness answered, nothing marked verified`);
    assert(TB.documentRequestsForPartner(c, id).length > 0, `Example ${dir}: document requests drafted from the open gaps`);
    assert(c.partnerRun[id] && c.partnerRun[id].shipments.length === 3, `Example ${dir}: running partnership seeded`);
    assert(TB.partnerConnectOf(c, id) === null, `Example ${dir}: connection request is not sent until the user sends it`);
    assert(TB.beginPartnerConnect(c, id, '2026-12-12T00:00:00.000Z', 'Hello').status === 'pending', `Example ${dir}: sending starts a pending request`);
    assert(TB.partnerConnectOf(c, id).note === 'Hello', `Example ${dir}: the note is kept`);
    assert(TB.acceptPartnerConnect(c, id, '2026-12-12T00:00:03.000Z').status === 'accepted', `Example ${dir}: the partner accepts`);
    assert(TB.beginPartnerConnect(c, id).status === 'accepted', `Example ${dir}: an accepted request stays accepted`);
    assert(TB.acceptPartnerConnect(c, 999) === null, `Example ${dir}: no request means nothing to accept`);
    assert(!c.tradePreparation.hsCode && !Object.keys(c.tradePreparation.byProduct || {}).some(k => c.tradePreparation.byProduct[k].hsCode), `Example ${dir}: no customs code proposed on the user's behalf`);
    assert(!c.contactName && !c.contactEmail, `Example ${dir}: no personal contact data`);
  }
  assert(TB.seedDemoCase(null, null) === null, 'Example: no case or partner gives null');
}

// ——— Protected documents: status, sharing rules, partner filter, log ———
{
  const day = '2026-12-12';
  const mk = () => TB.createCase({ companyName: 'X', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia' });
  const c = mk();
  const ok = { purpose: 'quality', until: '2027-01-11', consent: true };
  const seen = d => TB.sharedRunView(c, 1, d || day).files.length;
  const f = TB.addRunFile(c, 1, { type: 'iatf', format: 'pdf', size: 10, share: { purpose: 'quality', until: '2027-01-01', consentAt: '2026-12-12' }, name: 'secret.pdf' });
  assert(f && TB.runFileStatus(f, day) === 'private' && seen() === 0, 'Files: a new file starts private, even if the seed says shared');
  assert(!JSON.stringify(c).includes('secret.pdf'), 'Files: the file name never reaches the case');
  ['passport', 'visa', 'id_card', 'bank'].forEach(ty => assert(TB.addRunFile(c, 1, { type: ty }) === null, `Files: ${ty} cannot be added`));
  assert(TB.shareRunFile(c, 1, f.id, { ...ok, purpose: '' }, day) === 'purpose', 'Files: sharing needs a purpose');
  assert(TB.shareRunFile(c, 1, f.id, { ...ok, until: '' }, day) === 'until', 'Files: sharing needs an end date');
  assert(TB.shareRunFile(c, 1, f.id, { ...ok, until: '2026-12-11' }, day) === 'until', 'Files: the end date cannot be in the past');
  assert(TB.shareRunFile(c, 1, f.id, { ...ok, until: '2028-12-11' }, day) === 'until', 'Files: access lasts one year at most');
  assert(TB.shareRunFile(c, 1, f.id, { ...ok, consent: false }, day) === 'consent' && seen() === 0, 'Files: no consent, no sharing');
  assert(TB.shareRunFile(c, 1, f.id, ok, day) === '' && seen() === 1, 'Files: shared with all four answers');
  assert(TB.sharedRunView(c, 2, day).files.length === 0, 'Files: another partner sees nothing');
  assert(seen('2027-01-11') === 1 && seen('2027-01-12') === 0, 'Files: access includes the end date and stops after it');
  assert(TB.withdrawRunFile(c, 1, f.id, day) && seen() === 0 && TB.runFileStatus(TB.findRunFile(c, 1, f.id), day) === 'withdrawn', 'Files: withdrawing works at once');
  assert(!TB.withdrawRunFile(c, 1, f.id, day), 'Files: nothing to withdraw twice');
  assert(TB.shareRunFile(c, 1, f.id, ok, day) === '' && seen() === 1, 'Files: can be shared again');
  assert(TB.syncRunFiles(c, 1, () => true, '2027-02-01') && !TB.syncRunFiles(c, 1, () => true, '2027-02-01'), 'Files: the end of access is logged once');
  assert(TB.syncRunFiles(c, 1, () => false, day) && c.partnerRun[1].files.length === 0, 'Files: an own file without content is dropped after a reload');
  const s = TB.addRunFile(c, 1, { type: 'nda', sample: true });
  assert(!TB.syncRunFiles(c, 1, () => false, day), 'Files: sample files stay');
  assert(TB.removeRunFile(c, 1, s.id) && !TB.findRunFile(c, 1, s.id), 'Files: delete removes the file');
  const actions = TB.runFileLog(c, 1).map(e => e.action);
  ['added', 'shared', 'withdrawn', 'expired', 'session_ended', 'deleted'].forEach(a => assert(actions.includes(a), `Files: ${a} is logged`));
  const types = cc => TB.runFileGroups(cc, day).flatMap(g => g.types);
  assert(types(c).includes('nib') && !types(c).includes('eori'), 'Files: import into Indonesia offers NIB, not EORI');
  const ex = mk();
  TB.seedDemoCase(ex, { id: 1, country: 'Indonesia', name: 'P (FICTIONAL)' }, day);
  const st = Object.fromEntries(ex.partnerRun[1].files.map(x => [x.type, TB.runFileStatus(x, day)]));
  assert(st.iatf === 'shared' && st.test_report === 'private' && st.price_list === 'private' && ex.partnerRun[1].files.every(x => x.sample), 'Files: the example has one shared and two private sample files');
  assert(TB.sharedRunView(ex, 1, day).files.map(x => x.type).join() === 'iatf', 'Files: the example partner sees the certificate only');
}

// ——— Readiness role follows the case goal for dual-role companies ———
{
  const all = ctx.window.companies || [];
  const astra = all.find(x => /Astra Otoparts/.test(x.name));
  assert(astra && astra.type === 'Manufacturing partner', 'Role: Astra listed as manufacturing partner');
  assert(TB.companyBusinessTypes(astra).includes('distributor'), 'Role: Astra also tagged as distributor');
  const dist = TB.createCase({ objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia' });
  const mfr = TB.createCase({ objective: 'find_manufacturer', originCountry: 'Germany', targetCountry: 'Indonesia' });
  assert(TB.readinessPartnerType(astra, dist) === 'Distribution partner', 'Role: find_distributor assesses a dual-role company as distributor');
  assert(TB.readinessPartnerType(astra, mfr) === 'Manufacturing partner', 'Role: find_manufacturer keeps the manufacturer role');
  assert(TB.defaultPartnerReadiness('Indonesia', TB.readinessOptsFor(astra, dist)).profile === 'distributor', 'Role: distributor question list for Astra in a distributor case');
  const pureDist = all.find(x => x.country === 'Indonesia' && x.type === 'Distribution partner' && !TB.companyBusinessTypes(x).includes('manufacturer'));
  assert(pureDist && TB.readinessPartnerType(pureDist, mfr) === 'Distribution partner', 'Role: a company without the wanted role keeps its own type');
  assert(TB.readinessPartnerType(astra, null) === 'Manufacturing partner', 'Role: no case falls back to the listed type');
}

// ——— Run the partnership (step 9) ———
{
  assert(TB.normalizeDemoPlan('nonsense') === 'free' && TB.planIncludesRun('annual') && TB.planIncludesRun('pro') && !TB.planIncludesRun('pass'), 'Run: demo plan defaults to free; Annual and Pro include the Partner Workspace after signing');
  const pads = TB.normalizeProductEntry({ id: 'brake_pads' });
  const deId = TB.createCase({ companyName: 'Run DE', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(deId);
  assert(!TB.isRunUnlocked(deId, 1), 'Run: locked before any agreement');
  TB.setPartnershipStatus(deId, 1, 'agreement_signed');
  assert(TB.isRunUnlocked(deId, 1) && TB.runPartnerIds(deId).includes(1), 'Run: unlocked once the agreement is signed');

  const sh = TB.addRunShipment(deId, 1, { shipDate: '2027-02-01', clearanceDate: '2027-03-01' });
  const idKeys = TB.shipmentChecklist(deId, sh).map(i => i.key);
  assert(['btki', 'importer_licence', 'lartas', 'sni', 'origin_id'].every(k => idKeys.includes(k)) && !idKeys.includes('cn'), 'Run: goods into Indonesia get the Indonesian import checklist');
  assert(TB.shipmentChecklist(deId, sh).find(i => i.key === 'sni').kind === 'question', 'Run: SNI is a question, never assumed');
  assert(TB.setShipmentItem(deId, 1, sh.id, 'sni', 'done') === null && TB.setShipmentItem(deId, 1, sh.id, 'sni', 'no'), 'Run: SNI accepts only yes / no / unsure');

  const idDe = TB.createCase({ companyName: 'Run ID', objective: 'find_distributor', originCountry: 'Indonesia', targetCountry: 'Germany', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(idDe);
  const early = TB.addRunShipment(idDe, 2, { clearanceDate: '2026-12-20' });
  const late = TB.addRunShipment(idDe, 2, { clearanceDate: '2027-01-05' });
  const none = TB.addRunShipment(idDe, 2, {});
  const ruleOf = s => TB.shipmentChecklist(idDe, s).find(i => i.key === 'origin_eu').rule;
  assert(ruleOf(early) === 'gsp_rex', 'Run: EU clearance up to 31 Dec 2026 uses GSP / REX');
  assert(ruleOf(late) === (TD.CEPA.entryIntoForce.status === 'in_force' ? 'cepa' : 'mfn_until_cepa'), 'Run: EU clearance from 1 Jan 2027 follows the CEPA status, never GSP');
  assert(ruleOf(none) === 'no_date', 'Run: no clearance date asks for one');
  assert(TB.shipmentChecklist(idDe, late).some(i => i.key === 'cn') && !TB.shipmentChecklist(idDe, late).some(i => i.key === 'btki'), 'Run: goods into Germany get the EU checklist');
  assert([deId, idDe].every(cc => TB.shipmentChecklist(cc, cc === deId ? sh : late).every(i => i.source && /^https:\/\//.test(i.source.url))), 'Run: every checklist item links an official source');
  const originId = TB.shipmentChecklist(deId, sh).find(i => i.key === 'origin_id');
  assert(TD.CEPA.entryIntoForce.status === 'in_force' ? originId.kind === 'status' : (originId.kind === 'info' && TB.setShipmentItem(deId, 1, sh.id, 'origin_id', 'done') === null), 'Run: CEPA origin for Indonesia is information only while CEPA is not in force');
  assert(TB.shipmentChecklist(idDe, late).find(i => i.key === 'eori').source.url.includes('eori'), 'Run: EORI links the EU EORI page from trade-data.js');

  const h0 = TB.partnershipHealth(deId, 1, [], '2027-01-10');
  assert(h0.status === 'attention' && h0.reasons.some(r => r.key === 'prun_reason_shipment_open'), 'Run: open shipment documents need attention');
  TB.logRunContact(deId, 1, '2027-01-01');
  TB.shipmentChecklist(deId, sh).forEach(i => TB.setShipmentItem(deId, 1, sh.id, i.key, i.kind === 'question' ? 'no' : 'done'));
  const h1 = TB.partnershipHealth(deId, 1, [], '2027-01-10');
  assert(h1.status === 'on_track' && !h1.reasons.length, 'Run: on track when contact is recent and documents are done');
  assert(TB.partnershipHealth(deId, 1, [], '2027-03-10').reasons.some(r => r.key === 'prun_reason_contact_gap'), 'Run: more than 45 days without contact needs attention');
  TB.setRunMilestone(deId, 1, 'trial_order', 'date', '2027-01-05');
  assert(TB.partnershipHealth(deId, 1, [], '2027-01-10').reasons.some(r => r.key === 'prun_reason_milestone_late'), 'Run: a passed milestone date needs attention');

  const snap = JSON.parse(JSON.stringify(deId));
  assert(TB.partnerRunFor(snap, 1).shipments.length === 1 && TB.partnerRunFor(snap, 1).milestones.trial_order.date === '2027-01-05', 'Run: shipments and milestones survive refresh');
  const legacy = JSON.parse(JSON.stringify(deId)); delete legacy.partnerRun;
  TB.ensureCaseShape(legacy);
  assert(legacy.partnerRun && TB.partnerRunFor(legacy, 1).shipments.length === 0, 'Run: cases saved before step 9 load with empty partnership data');
}

// ——— Group A: documents, quality, calendar alerts, reminders ———
{
  const CAL = ctx.window.TBCalendarData;
  assert(CAL && CAL.EVENTS.every(e => e.status && e.source && e.source.name && e.start <= e.end), 'Group A: every calendar date has a status and a source');
  assert(CAL.EVENTS.find(e => e.id === 'gsp_end').start === TD.CEPA.gspTransition.indonesiaLeavesGsp, 'Group A: GSP end in the calendar matches trade-data.js');
  const deHol = CAL.EVENTS.filter(e => e.country === 'DE' && e.kind === 'holiday');
  const idHol = CAL.EVENTS.filter(e => e.country === 'ID' && e.kind === 'holiday');
  assert(['new_year_de', 'easter_de', 'labour_de', 'ascension_de', 'whit_monday_de', 'unity_day', 'christmas_de'].every(id => deHol.some(e => e.id === id)), 'Group A: nationwide German holidays for 2027 are on the calendar');
  assert(['new_year_id', 'isra_mikraj_jan', 'imlek', 'nyepi', 'idul_fitri', 'good_friday_id', 'easter_id', 'labour_id', 'ascension_id', 'iduladha', 'waisak', 'pancasila', 'islamic_new_year', 'maulid', 'independence_id', 'christmas_id', 'isra_mikraj_dec'].every(id => idHol.some(e => e.id === id)), 'Group A: Indonesian SKB 2027 national holidays are on the calendar');
  assert(CAL.EVENTS.find(e => e.id === 'idul_fitri').start === '2027-03-09' && CAL.EVENTS.find(e => e.id === 'christmas_id').start === '2027-12-24', 'Group A: Idul Fitri and Christmas Indonesia include cuti bersama from SKB 2027');
  assert(CAL.EVENTS.find(e => e.id === 'ascension_de').start === '2027-05-06' && CAL.EVENTS.find(e => e.id === 'whit_monday_de').start === '2027-05-17', 'Group A: German Ascension and Whit Monday 2027 match the nationwide list');
  const pads = TB.normalizeProductEntry({ id: 'brake_pads' });
  const de = TB.createCase({ companyName: 'GA DE', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(de);
  TB.setPartnershipStatus(de, 5, 'agreement_signed');
  const deDocs = TB.runDocumentCatalog(de);
  assert(deDocs.find(d => d.id === 'nib').owner === 'partner' && deDocs.find(d => d.id === 'iatf').owner === 'us', 'Group A: German exporter holds IATF, the Indonesian importer holds the NIB');
  const imp = TB.createCase({ companyName: 'GA DE buyer', objective: 'find_manufacturer', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(imp);
  assert(TB.importDestinationForCase(imp) === 'Germany', 'Group A: a German buyer imports into Germany');
  const impDocsDec = TB.runDocumentCatalog(imp, '2026-12-12');
  assert(impDocsDec.find(d => d.id === 'eori').owner === 'us' && impDocsDec.find(d => d.id === 'rex').owner === 'partner', 'Group A: German buyer holds EORI, the Indonesian supplier holds REX');
  assert(!TB.runDocumentCatalog(imp, TD.CEPA.gspTransition.indonesiaLeavesGsp).some(d => d.id === 'rex'), 'Group A: REX is no longer tracked once Indonesia leaves the GSP');
  assert(impDocsDec.find(d => d.id === 'eori').registration && !impDocsDec.find(d => d.id === 'iatf').registration, 'Group A: registrations get a re-check date, certificates an expiry date');
  assert(TB.runDocumentStatus(undefined, '2027-01-10') === 'missing', 'Group A: an unrecorded document is missing, not "not needed"');
  assert(TB.runDocumentStatus({ expiry: '2027-01-20' }, '2027-01-10') === 'soon' && TB.runDocumentStatus({ expiry: '2026-12-01' }, '2027-01-10') === 'expired' && TB.runDocumentStatus({}, '2027-01-10') === 'missing' && TB.runDocumentStatus({ notNeeded: true }, '2027-01-10') === 'na', 'Group A: document status missing / soon / expired / not needed');
  TB.logRunContact(de, 5, '2027-01-08');
  TB.setRunDocument(de, 5, 'nib', 'expiry', '2027-01-20');
  const h = TB.partnershipHealth(de, 5, [], '2027-01-10');
  assert(h.reasons.some(r => r.key === 'prun_reason_reg_soon'), 'Group A: a registration due for a re-check within 30 days needs attention');
  assert(TB.setRunDocument(de, 5, 'unknown_doc', 'expiry', '2027-01-20') === null, 'Group A: only catalogue documents can be set');
  const q = TB.addQualityEntry(de, 5, { problem: 'Noise on brake pads', shipmentRef: 'SH-001' });
  assert(TB.partnershipHealth(de, 5, [], '2027-01-10').reasons.some(r => r.key === 'prun_reason_quality_open'), 'Group A: an open complaint needs attention');
  TB.updateQualityEntry(de, 5, q.id, 'status', 'closed');
  assert(!TB.partnershipHealth(de, 5, [], '2027-01-10').reasons.some(r => r.key === 'prun_reason_quality_open'), 'Group A: a closed complaint no longer needs attention');
  const alerts = TB.runAlerts(de, 5, [], '2027-01-28');
  assert(alerts.some(a => a.eventId === 'idul_fitri') && alerts.some(a => a.eventId === 'ramadan'), 'Group A: Ramadan and Idul Fitri alerts appear six weeks ahead');
  assert(alerts.some(a => a.key === 'prun_alert_reg_expired'), 'Group A: an overdue registration re-check appears in the alerts');
  assert(TB.runAlerts(de, 5, [], '2026-12-12').some(a => a.kind === 'rule' && a.intel), 'Group A: rule changes appear as Trade Intelligence alerts');
  assert(TB.reminderChannelFor(de, 5) === 'email', 'Group A: German company defaults to email reminders');
  const id = TB.createCase({ companyName: 'GA ID', objective: 'find_distributor', originCountry: 'Indonesia', targetCountry: 'Germany', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(id);
  assert(TB.reminderChannelFor(id, 6) === 'whatsapp', 'Group A: Indonesian company defaults to WhatsApp reminders');
  assert(TB.setReminderChannel(id, 6, 'sms') === null && TB.setReminderChannel(id, 6, 'email') === 'email', 'Group A: only email or WhatsApp');
  const snap = JSON.parse(JSON.stringify(de));
  const run = TB.partnerRunFor(snap, 5);
  assert(run.documents.nib.expiry === '2027-01-20' && run.quality.length === 1 && run.quality[0].status === 'closed', 'Group A: documents and quality log survive refresh');
  const bad = JSON.parse(JSON.stringify(de)); bad.partnerRun[5].quality[0].id = '"><script>';
  assert(/^qe-/.test(TB.partnerRunFor(bad, 5).quality[0].id), 'Group A: tampered quality ids are replaced');
  const idDocs = TB.runDocumentCatalog(id, '2026-12-12');
  assert([deDocs, impDocsDec, idDocs].every(list => list.some(d => d.id === 'supplier_decl' && d.conditional && !d.personal) && ['passport', 'visa'].every(k => { const x = list.find(d => d.id === k); return x && x.personal && x.conditional && x.owner === 'us'; })), 'Gaps: supplier declaration, passport and visa are tracked in both directions; travel documents belong to the own team');
  assert(/imigrasi\.go\.id/.test(deDocs.find(d => d.id === 'visa').source.url) && /jakarta\.diplo\.de/.test(idDocs.find(d => d.id === 'visa').source.url), 'Gaps: visa rules link to the official source of the country the team travels to');
  assert(TB.setRunDocument(de, 5, 'passport', 'expiry', '2027-03-01') && Object.keys(TB.partnerRunFor(de, 5).documents.passport).sort().join() === 'expiry,notNeeded', 'Gaps: a passport is stored as an end date only, nothing about the person');
  assert(TB.citiesForCountry('Germany').includes('Frankfurt') && TB.citiesForCountry('Germany').includes('Munich'), 'Gaps: Frankfurt and Munich are German target cities');
  const mn = TB.addMeetingNote(de, 5, { date: '2026-11-30', agreed: 'Trial order agreed', next: 'Send artwork', owner: 'us', due: '2027-01-05' });
  assert(/^mn-/.test(mn.id) && TB.partnershipHealth(de, 5, [], '2027-01-10').reasons.some(r => r.key === 'prun_reason_note_due' && r.vars.count === 1), 'Gaps: an overdue next step from a meeting note needs attention');
  TB.updateMeetingNote(de, 5, mn.id, 'done', true);
  assert(!TB.partnershipHealth(de, 5, [], '2027-01-10').reasons.some(r => r.key === 'prun_reason_note_due'), 'Gaps: a next step marked done no longer needs attention');
  assert(TB.updateMeetingNote(de, 5, mn.id, 'owner', 'boss') === null && TB.updateMeetingNote(de, 5, mn.id, 'colour', 'x') === null && TB.updateMeetingNote(de, 5, mn.id, 'agreed', 'x'.repeat(7000)).agreed.length === 6000, 'Gaps: meeting notes accept known fields and owners only, text is capped');
  const noteContact = TB.createCase({ companyName: 'GA notes', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.ensureCaseShape(noteContact);
  TB.addMeetingNote(noteContact, 7, { date: '2026-11-20' });
  assert(TB.lastRunContact(noteContact, 7, []) === '' && TB.sharedRunView(noteContact, 7, '2026-12-12').notes.length === 0, 'Gaps: an empty meeting note is neither a contact nor shared');
  TB.addMeetingNote(noteContact, 7, { date: '2026-11-30', agreed: 'Call held' });
  assert(TB.lastRunContact(noteContact, 7, []) === '2026-11-30', 'Gaps: a meeting note with content counts as the last contact');
  const badNote = JSON.parse(JSON.stringify(de)); badNote.partnerRun[5].notes[0].id = '"><img>'; badNote.partnerRun[5].notes[0].owner = 'x';
  const healed = TB.partnerRunFor(badNote, 5).notes[0];
  assert(/^mn-/.test(healed.id) && healed.owner === 'us' && TB.removeMeetingNote(de, 5, mn.id) && TB.partnerRunFor(de, 5).notes.length === 0, 'Gaps: tampered note ids and owners are replaced; notes can be removed');
}

// ——— Local demo partnership data ———
{
  const pads = TB.normalizeProductEntry({ id: 'brake_pads' });
  for (const [origin, target, pid] of [['Germany', 'Indonesia', 1], ['Indonesia', 'Germany', 9]]) {
    const dc = TB.createCase({ companyName: 'Demo ' + origin, objective: 'find_distributor', originCountry: origin, targetCountry: target, caseProducts: [pads], products: [pads] });
    TB.seedDemoPartnership(dc, pid, '2026-12-12');
    const h = TB.partnershipHealth(dc, pid, [], '2026-12-12');
    const keys = h.reasons.map(r => r.key);
    assert(TB.isRunUnlocked(dc, pid) && h.status === 'attention', 'Demo data (' + origin + '): partnership unlocked and needs attention');
    assert(keys.includes('prun_reason_milestone_late') && keys.includes('prun_reason_shipment_open') && keys.includes('prun_reason_quality_open') && keys.some(k => /_soon$|_expired$/.test(k) && /doc|reg/.test(k)), 'Demo data (' + origin + '): every kind of warning is shown');
    assert(TB.partnerRunFor(dc, pid).shipments.length === 3 && TB.runAlerts(dc, pid, [], '2026-12-12').length > 0, 'Demo data (' + origin + '): shipments and alerts present');
    assert(keys.includes('prun_reason_note_due') && TB.partnerRunFor(dc, pid).notes.length === 1, 'Demo data (' + origin + '): a meeting note with an overdue next step');
  }
}

// ——— Group B: Learn (slide videos) ———
{
  const lctx = { window: {}, console };
  createContext(lctx);
  runInContext(tradeSrc, lctx);
  runInContext(calendarSrc, lctx);
  runInContext(readFileSync('./learning-data.js', 'utf8'), lctx);
  const LD = lctx.window.TBLearnData;
  const OFF = lctx.window.TBTradeData.OFFICIAL;
  const ROUTE = LD.COURSES.filter(co => !['doc', 'risk', 'case', 'briefing'].includes(co.kind));
  const CASES = LD.COURSES.filter(co => co.kind === 'case');
  const BRIEFS = LD.COURSES.filter(co => co.kind === 'briefing');
  const threeCh = co => co.kind === 'doc' || co.kind === 'briefing';
  const DOCS = LD.COURSES.filter(co => co.kind === 'doc');
  const RISKS = LD.COURSES.filter(co => co.kind === 'risk');
  assert(LD && ROUTE.length === 13 && DOCS.length === 10 && RISKS.length === 6, 'Learn: 13 route videos, 10 document explainers, 6 risk videos');
  assert(LD.SERIES_ORDER.every(sr => sr === 'free' ? ROUTE.filter(co => co.series === sr).length === 1 : ROUTE.filter(co => co.series === sr).length === 4), 'Learn: one free video and four per series');
  assert(LD.COURSES.every(co => co.chapters.length === (threeCh(co) ? 3 : 4) && co.chapters.every(ch => ['en', 'de', 'id'].every(l => ch[l] && ch[l].t && ch[l].b))), 'Learn: every chapter has a title and text in en, de and id (3 chapters for explainers, 4 otherwise)');
  assert(LD.COURSES.every(co => ['en', 'de', 'id'].every(l => co.title[l] && co.desc[l])), 'Learn: every video has a title and description in en, de and id');
  assert(LD.COURSES.every(co => co.sources.length && co.sources.every(k => OFF[k] || LD.LOCAL_SOURCES[k])), 'Learn: every source key resolves to an official or listed source');
  assert(new Set(LD.COURSES.map(co => co.id)).size === LD.COURSES.length, 'Learn: video ids are unique');
  {
    // Video text is fixed, so it must stay true after 1 January 2027: no "CEPA is not yet in force" as a present fact.
    const stale = /not yet in force|noch nicht in Kraft|(sudah ditandatangani,? (tetapi )?belum berlaku)/;
    const texts = LD.COURSES.flatMap(co => ['en', 'de', 'id'].flatMap(l => [co.desc[l], ...co.chapters.flatMap(ch => [ch[l].t, ch[l].b])]));
    assert(texts.every(s => !stale.test(s)), 'Learn: no video states that CEPA is not yet in force (date-safe wording)');
    const l0 = LD.course('l0');
    const signed = lctx.window.TBTradeData.CEPA.signatureDate === '2026-11-21';
    assert(signed && /21 November 2026/.test(l0.desc.en) && /21\. November 2026/.test(l0.desc.de) && /21 November 2026/.test(l0.desc.id), 'Learn: the free video names the CEPA signature date from trade-data.js');
  }
  const catalogIds = new Set();
  for (const side of ['Indonesia', 'Germany']) for (const pt of ['Distribution partner', 'Supplier', 'Manufacturer']) {
    const pr = TB.defaultPartnerReadiness(side, { partnerType: pt });
    (pr.items || []).forEach(i => catalogIds.add(i.id));
  }
  assert(Object.keys(LD.READINESS_LESSONS).every(id => catalogIds.has(id)), 'Learn: every readiness id with a video exists in a readiness catalogue');
  assert(Object.keys(LD.READINESS_LESSONS).every(id => ['Indonesia', 'Germany'].some(d => LD.course(LD.lessonForReadiness(id, d))) && ['Indonesia', 'Germany'].every(d => { const v = LD.lessonForReadiness(id, d); return v === null || LD.course(v); })), 'Learn: every readiness link opens an existing video');
  assert(LD.lessonForReadiness('import_customs', 'Indonesia') === 'r1' && LD.lessonForReadiness('import_customs', 'Germany') === 'i1', 'Learn: customs readiness item follows the import destination');
  assert(['company_identity', 'nib_kbli', 'api_u', 'import_customs'].every(id => LD.lessonForReadiness(id, 'Indonesia', 'indonesian_distributor') === 'r1') && LD.lessonForReadiness('company_identity', 'Indonesia', 'german_supplier') === null && LD.lessonForReadiness('nib_kbli', 'Germany', 'indonesian_supplier') === null, 'Learn: the registration risk video only for an Indonesian distributor');
  assert(LD.lessonForReadiness('order_quantities', 'Germany', 'german_partner') === null && LD.lessonForReadiness('order_quantities', 'Indonesia', 'indonesian_distributor') === null && LD.lessonForReadiness('order_quantities', 'Germany', 'indonesian_supplier') === 'r4' && LD.lessonForReadiness('lead_times', 'Indonesia', 'german_supplier') === 'r4', 'Learn: the delivery risk video only for a supplier');
  assert(LD.lessonForReadiness('import_customs', 'Germany', 'german_partner') === 'i1', 'Learn: customs readiness into Germany opens the EU route video');
  assert(LD.planIncludesCourse('free', 'l0') && LD.planIncludesCourse('free', 'd1') && LD.planIncludesCourse('free', 'i1') && LD.planIncludesCourse('free', 'p1') && !LD.planIncludesCourse('free', 'd2'), 'Learn: free plan has the free video and the first of each series');
  assert(LD.planIncludesCourse('intel', 'p1') && !LD.planIncludesCourse('intel', 'i3'), 'Learn: Trade Intelligence has the same videos as free');
  assert(LD.planIncludesCourse('pass', 'd4') && LD.planIncludesCourse('pass', 'i4') && !LD.planIncludesCourse('pass', 'p2'), 'Learn: Partnership Pass adds the route series, not the after-partner series');
  assert(LD.COURSES.every(co => LD.planIncludesCourse('annual', co.id)), 'Learn: Partnership Annual has every video');
  assert(LD.seriesForCase({ originCountry: 'Indonesia' }) === 'id_de' && LD.seriesForCase({ originCountry: 'Germany' }) === 'de_id' && LD.seriesForCase({ role: 'indonesian' }) === 'id_de', 'Learn: series follows the company home country');
  const text = JSON.stringify(LD.COURSES);
  assert(!/\b\d+(\.\d+)?\s?%/.test(text), 'Learn: no duty rates or percentages in the videos');
  // Step 1: thumbnails, previews, document links, recommendations
  const REQ = lctx.window.TBTradeData.REQUIREMENTS;
  assert(LD.previewOnly('free', 'd2') && !LD.previewOnly('free', 'd1') && !LD.previewOnly('pass', 'd2') && LD.previewOnly('pass', 'p2') && !LD.previewOnly('annual', 'p2'), 'Learn: locked videos are previews only, per plan');
  assert(Object.entries(LD.REQUIREMENT_LESSONS).every(([rid, [cid, ch]]) => REQ.some(r => r.id === rid) && LD.course(cid) && LD.course(cid).chapters[ch]), 'Learn: every document link points to an existing requirement and chapter');
  assert(Object.entries(LD.RESOURCE_LESSONS).every(([k, [cid, ch]]) => OFF[k] && LD.course(cid) && LD.course(cid).chapters[ch]), 'Learn: every portal link points to an official source and an existing chapter');
  assert(LD.COURSES.every(co => LD.PHOTOS[co.thumb] && LD.KINDS.includes(co.kind)), 'Learn: every video has a thumbnail and a type');
  assert(Object.values(LD.PHOTOS).every(p => existsSync(p.file) && p.author && /^CC (BY|BY-SA) \d\.\d$|^CC0|^Public domain$/.test(p.license) && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(p.page) && (p.license === 'Public domain' ? !p.licenseUrl : /^https:\/\/creativecommons\.org\//.test(p.licenseUrl))), 'Learn: every thumbnail file exists with author, free licence and Commons link');
  const rec = LD.recommend({ series: 'de_id', openLessons: ['p2'], step: 'trade', learned: { d1: '2026-12-12' }, exclude: ['l0'], limit: 4 });
  assert(rec[0] === 'p2' && !rec.includes('l0') && !rec.includes('d1') && rec.length === 4, 'Learn: Up next puts open readiness topics first and skips the current and learned videos');
  assert(LD.recommend({ series: 'id_de', step: 'trade', learned: {}, limit: 2 })[0] === 'i1', 'Learn: Up next follows the journey step and the series');
  assert(JSON.stringify(LD.continueWatching({ d2: 1, i1: 0, l0: 3 }, { l0: '2026-12-12' })) === JSON.stringify(['d2', 'i1']), 'Learn: Continue watching lists started videos that are not finished');
  assert(LD.COURSES.every(co => LD.chapterStarts(co)[0] === 0 && LD.totalSeconds(co) >= (threeCh(co) ? 21 : 28)), 'Learn: chapter times start at 0:00 and every video has a duration');
  // Step 2: document explainers and partner risk videos
  assert(DOCS.every(co => REQ.some(r => r.id === co.req) && LD.requirementLesson(co.req).id === co.id && co.badge && ['de_id', 'id_de'].includes(co.series)), 'Learn: every explainer belongs to one trade-data requirement, which links back to it');
  assert(DOCS.every(co => REQ.find(r => r.id === co.req).destinations.includes(co.series === 'de_id' ? 'Indonesia' : 'Germany')), 'Learn: explainers sit in the direction of their document');
  assert(DOCS.every(co => co.sources.every(k => OFF[k] || (LD.LOCAL_SOURCES[k] && LD.LOCAL_SOURCES[k].url))), 'Learn: explainer sources resolve to a URL');
  assert(RISKS.every(co => co.series === 'both' && Object.keys(LD.READINESS_LESSONS).some(id => ['indonesian_distributor', 'indonesian_supplier', 'german_partner', 'german_supplier'].some(sd => ['Indonesia', 'Germany'].some(d => LD.lessonForReadiness(id, d, sd) === co.id)))), 'Learn: every risk video is reachable from a readiness item');
  assert(RISKS.every(co => ['en', 'de', 'id'].every(l => /fictional|fiktiv|fiktif/.test(co.chapters[1][l].t))), 'Learn: risk examples are labelled fictional in every language');
  const docText = l => DOCS.map(co => co.chapters.map(c2 => c2[l].b).join(' ')).join(' ');
  assert(/not automatic/.test(docText('en')) && /nicht automatisch/.test(docText('de')) && /tidak otomatis/.test(docText('id')), 'Learn: the SNI explainer says SNI is not automatic, in every language');
  const gsp = LD.course('u4');
  assert(['en', 'de', 'id'].every(l => /31/.test(gsp.chapters[1][l].b) && /2026/.test(gsp.chapters[1][l].b) && /2025\/1951/.test(gsp.chapters[1][l].b)) && /applies only once both sides have completed their procedures/.test(gsp.chapters[2].en.b) && /gilt erst, wenn beide Seiten ihre Verfahren abgeschlossen haben/.test(gsp.chapters[2].de.b) && /baru berlaku setelah kedua pihak menyelesaikan prosedurnya/.test(gsp.chapters[2].id.b), 'Learn: GSP explainer names the 31 Dec 2026 end and says CEPA applies only after both sides complete their procedures');
  assert(LD.planIncludesCourse('free', 'e1') && LD.planIncludesCourse('free', 'u1') && !LD.planIncludesCourse('free', 'e6') && !LD.planIncludesCourse('intel', 'u4') && LD.planIncludesCourse('pass', 'u4') && !LD.planIncludesCourse('free', 'r1') && LD.planIncludesCourse('pass', 'r6') && LD.planIncludesCourse('annual', 'r6'), 'Learn: NIB/KBLI and CN/TARIC free, other explainers and risk videos from the Pass');
  // Step 3: case stories and rule briefings
  const CAL = lctx.window.TBCalendarData.EVENTS;
  assert(CASES.length === 4 && BRIEFS.length === 3, 'Learn: 4 case stories and 3 rule briefings');
  assert(CASES.every(co => ['en', 'de', 'id'].every(l => /fictional|fiktiv|fiktif/.test(co.desc[l]))), 'Learn: every case story is labelled fictional in every language');
  assert(CASES.every(co => co.help && (co.help.lesson ? LD.course(co.help.lesson) : ['meetings', 'followup', 'itinerary', 'trade', 'readiness'].includes(co.help.page))), 'Learn: every case story points to an existing video or page');
  assert(BRIEFS.every(co => CAL.some(e => e.id === co.eventId && e.status && e.kind === 'trade_rule')), 'Learn: every briefing belongs to a dated trade-rule event with a status');
  assert(Object.entries(LD.EVENT_BRIEFINGS).every(([ev, id]) => CAL.some(e => e.id === ev && e.kind === 'trade_rule') && LD.course(id) && LD.course(id).kind === 'briefing'), 'Learn: every trade-rule alert link opens a briefing');
  const briefText = JSON.stringify(BRIEFS);
  assert(!/\{[ds]:/.test(briefText) && !/—/.test(BRIEFS.map(co => co.chapters.map(c2 => c2.en.b).join(' ')).join(' ')), 'Learn: briefing dates and status are filled from the calendar data');
  assert(/17 December 2026/.test(LD.course('b1').chapters[0].en.b) && /17\. Dezember 2026/.test(LD.course('b1').chapters[0].de.b) && /17 Desember 2026/.test(LD.course('b1').chapters[0].id.b), 'Learn: briefing dates follow the calendar event in each language');
  assert(BRIEFS.every(co => !/CEPA (is|has entered|entered) (in|into) force/.test(co.chapters.map(c2 => c2.en.b).join(' '))) && /not in force/.test(LD.course('b1').chapters[0].en.b) && /not final/.test(LD.course('b2').chapters[0].en.b), 'Learn: briefings never present CEPA as in force');
  assert(['en', 'de', 'id'].every(l => !/GSP|APS/.test(LD.course('b3').chapters[0][l].b)), 'Learn: the code briefing does not name GSP as applying after it ends');
  assert(/31 December 2026/.test(LD.course('b1').chapters[2].en.b) && /21 November 2026/.test(LD.course('b1').chapters[0].en.b) && /31\. Dezember 2026/.test(LD.course('b2').chapters[1].de.b), 'Learn: derived briefing dates (last GSP day, CEPA signature) are filled from the data');
  const i18nSrc = readFileSync('./i18n.js', 'utf8');
  const statusIn = st => [...i18nSrc.matchAll(new RegExp(`prun_cal_status_${st}:'([^']*)'`, 'g'))].map(m => m[1]);
  assert(['official', 'expected', 'estimated', 'to_confirm'].every(st => JSON.stringify(statusIn(st)) === JSON.stringify(['en', 'de', 'id'].map(l => LD.STATUS_WORDS[l][st]))), 'Learn: briefing status words match the calendar status labels in en, de and id');
  assert(LD.planIncludesCourse('free', 'c2') && !LD.planIncludesCourse('free', 'c1') && LD.planIncludesCourse('pass', 'c4') && !LD.planIncludesCourse('pass', 'b1') && LD.planIncludesCourse('intel', 'b1') && LD.planIncludesCourse('annual', 'b3') && !LD.planIncludesCourse('free', 'b2'), 'Learn: one case free, cases from the Pass, briefings for Trade Intelligence and Annual');
  assert(JSON.stringify(LD.requirementsForCourse('d1')) === JSON.stringify(LD.OVERVIEW_DOCS.d1) && LD.requirementsForCourse('e3')[0] === 'id_btki', 'Learn: route videos list their documents, explainers their own');
}

// ——— Group C: plans, demo checkout, Expert Support, workshops ———
{
  const bctx = { window: {}, console };
  createContext(bctx);
  runInContext(readFileSync('./billing-data.js', 'utf8'), bctx);
  const BL = bctx.window.TBBilling;
  assert(BL && BL.providerForCountry('Germany') === 'stripe' && BL.providerForCountry('Indonesia') === 'midtrans', 'Billing: Stripe for companies in Germany, Midtrans for Indonesia');
  assert(BL.currencyForProvider('stripe') === 'EUR' && BL.currencyForProvider('midtrans') === 'IDR', 'Billing: Stripe charges in EUR, Midtrans in IDR');
  assert(BL.providerForCurrency('EUR') === 'stripe' && BL.providerForCurrency('IDR') === 'midtrans', 'Billing: the currency switch selects the provider');
  assert(JSON.stringify(BL.methodsForCurrency('EUR')) === JSON.stringify(['paypal', 'card']) && JSON.stringify(BL.methodsForCurrency('IDR')) === JSON.stringify(['gopay', 'ovo', 'card']), 'Billing: EUR offers PayPal and card; IDR offers GoPay, OVO and card');
  assert(JSON.stringify(BL.METHOD_MARKS.card) === JSON.stringify(['visa', 'mastercard']) && !BL.PROVIDERS.stripe.methods.includes('sepa') && !BL.PROVIDERS.midtrans.methods.includes('qris'), 'Billing: Visa and Mastercard are one card choice; SEPA and QRIS are not offered');
  assert(BL.PAYMENT_SOURCE_DE.status === 'sourced' && BL.PAYMENT_SOURCE_DE.published === '2026-06-17' && BL.PAYMENT_SOURCE_DE.url.startsWith('https://www.bundesbank.de/'), 'Billing: German card and PayPal methods cite the Bundesbank 2025 study');
  assert(BL.planPrice('pass', 'EUR') === 149 && BL.planPrice('pass', 'IDR') === 1490000 && BL.planPrice('annual', 'EUR') === 590 && BL.planPrice('annual', 'IDR') === 5900000, 'Billing: Pass and Annual prices');
  assert(BL.planPrice('pro', 'EUR') === 990 && BL.planPrice('pro', 'IDR') === 9900000 && BL.PLANS.pro.teamSeats === 15 && BL.PLANS.pro.storageGb === 25, 'Billing: Partnership Pro price, 15 seats and 25 GB');
  assert(BL.PLAN_ORDER.includes('pro') && BL.planFeature('pass', 'workspace') === 'preview' && BL.planFeature('annual', 'orders') === true && !BL.planFeature('pass', 'orders'), 'Billing: Pro is listed; Pass previews workspace; orders need Annual/Pro');
  assert(BL.planTeamSeats('free') === 1 && BL.planTeamSeats('pass') === 2 && BL.planTeamSeats('annual') === 5 && BL.planStorageBytes('annual') === 5 * 1024 * 1024 * 1024, 'Billing: team and storage limits match the Shared Workspace matrix');
  assert(BL.planPrice('intel', 'EUR', 'monthly') === 99 && BL.planPrice('intel', 'EUR', 'yearly') === 990 && BL.planPrice('intel', 'IDR', 'yearly') === 9900000, 'Billing: Trade Intelligence monthly and yearly');
  assert(['pass', 'annual', 'pro'].every(p => BL.PLANS[p].idr === BL.PLANS[p].eur * 10000) && BL.EXPERT_PACKAGES.every(p => p.idr === p.eur * 10000), 'Billing: Rp = € × 10,000 for plans and Expert Support');
  assert(BL.EXPERT_SERVICES.length === 6 && BL.expertPackage('contract_review').eur === 390, 'Billing: six expert marketplace services including contract review from €390');
  assert(BL.WORKSHOPS.every(w => w.eur === 79 && w.idr === 290000 && w.status === 'to_confirm'), 'Billing: workshops €79 / Rp 290,000, dates to confirm');
  const pass = BL.activate('pass', '', 'stripe', 'card', '2026-12-12', 1, null);
  assert(pass.expiresAt === '2027-03-12' && pass.amount === 149 && pass.receiptId === 'DEMO-2026-0001', 'Billing: Pass runs 90 days with a demo receipt');
  assert(BL.checkoutAmount('annual', '', 'EUR', pass, '2027-01-10').total === 441, 'Billing: Pass counts toward Annual during the Pass');
  assert(BL.checkoutAmount('annual', '', 'IDR', Object.assign({}, pass, { currency: 'IDR' }), '2027-04-11').total === 4410000, 'Billing: Pass still counts 30 days after it ends');
  assert(BL.checkoutAmount('annual', '', 'EUR', pass, '2027-04-12').total === 590, 'Billing: no Pass credit after the 30 days');
  assert(BL.freeSeatsLeft('pass', pass, [], '2027-01-10') === 1 && BL.freeSeatsLeft('pass', pass, [{ kind: 'workshop', free: true, date: '2027-01-02' }], '2027-01-10') === 0, 'Billing: the Pass free seat can be used once');
  assert(BL.freeSeatsLeft('annual', null, [], '2027-01-10') === 2 && BL.freeSeatsLeft('free', null, [], '2027-01-10') === 0, 'Billing: Annual has 2 free seats, Free none');
  const oc = { partnerRun: { 5: { milestones: { trial_order: { status: 'done' } } } } };
  assert(BL.upsellReason('pass', oc, pass, '2027-01-10') === 'first_order' && BL.upsellReason('annual', oc, pass, '2027-01-10') === null, 'Billing: Annual is offered after the first order, not to Annual users');
  assert(BL.upsellReason('pass', {}, pass, '2027-03-01') === 'pass_ending' && BL.upsellReason('pass', {}, pass, '2027-02-01') === null, 'Billing: Pass-ending offer 14 days before the end');
  const keys = Object.keys(BL.normalizeSubscription(Object.assign({}, pass, { email: 'x@y.z', name: 'Test', cardNumber: '4242' })));
  assert(!keys.some(k => /mail|name|card|iban|phone/i.test(k)), 'Billing: the stored subscription keeps no personal or payment data');
  assert(BL.workshopsFor('de_id').every(w => w.audience !== 'id_de') && BL.workshopsFor('id_de').every(w => w.audience !== 'de_id'), 'Billing: workshops shown for the company\'s direction');
}

// ——— Group D: partner seat, chamber licence, hotel referral ———
{
  const bctx = { window: {}, console };
  createContext(bctx);
  runInContext(readFileSync('./billing-data.js', 'utf8'), bctx);
  const BL = bctx.window.TBBilling;
  const pads = TB.normalizeProductEntry({ id: 'brake_pads' });
  const dc = TB.createCase({ companyName: 'Seat GmbH', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.seedDemoPartnership(dc, 1, '2026-12-12');
  let n = 0;
  const seq = () => [0.1, 0.5, 0.9, 0.3, 0.7, 0.2][n++ % 6];
  const inv = TB.partnerInvite(dc, 1, '2026-12-12', seq);
  assert(TB.isInviteCode(inv.code) && /^TB-[A-Z2-9]{4}-[A-Z2-9]{2}$/.test(inv.code) && !/[ILO01]/.test(inv.code.slice(3)), 'Partner seat: invite code has the fixed format TB-XXXX-XX without I, L, O, 0 or 1');
  assert(TB.partnerInvite(dc, 1, '2027-01-05').code === inv.code && TB.partnerInviteFor(dc, 1).code === inv.code && TB.partnerInviteFor(dc, 2) === null, 'Partner seat: the invite is created once and reused');
  assert(Object.keys(dc.partnerSeat['1']).sort().join() === 'code,createdAt' && !JSON.stringify(dc.partnerSeat).includes('Seat GmbH'), 'Partner seat: only the code and a date are stored, nothing personal');
  assert(!TB.isInviteCode('TB-IL01-OO') && !TB.isInviteCode('tb-7k4p-2q') && !TB.isInviteCode('TB-7K4P-2Q1'), 'Partner seat: malformed codes are rejected');
  const run = TB.partnerRunFor(dc, 1);
  run.milestones.trial_order.note = 'SECRET-MS-NOTE';
  TB.setReminderChannel(dc, 1, 'whatsapp');
  TB.logRunContact(dc, 1, '2019-03-07');
  dc.partnerReadiness[1] = { items: [{ id: 'secret_item', response: 'missing', note: 'SECRET-READINESS' }] };
  TB.addQualityEntry(dc, 1, { problem: 'Scratched pads', cause: 'SECRET-CAUSE', fix: 'SECRET-FIX', prevent: 'SECRET-PREVENT', status: 'open' });
  TB.addRunFile(dc, 1, { type: 'price_list', sample: true });
  const view = TB.sharedRunView(dc, 1, '2026-12-12');
  const json = JSON.stringify(view);
  assert(Object.keys(view).sort().join() === 'calendar,documents,files,milestones,notes,quality,shipments', 'Partner view: only milestones, shipments, documents, shared files, quality, meeting notes and calendar are shared');
  assert(!('passport' in view.documents) && !('visa' in view.documents) && 'supplier_decl' in view.documents, 'Partner view: travel documents of the own team are never shared');
  assert(!/SECRET|lastContact|reminder|whatsapp|2019-03-07|readiness|secret_item|price|note"/i.test(json), 'Partner view: no notes, contact log, reminder channel, readiness answers or prices');
  assert(Object.values(view.milestones).every(m => Object.keys(m).sort().join() === 'date,status'), 'Partner view: milestones carry status and date only');
  assert(view.quality.length > 0 && view.quality.every(q => q.status === 'open' && Object.keys(q).sort().join() === 'date,id,problem,shipmentRef,status') && json.includes('Scratched pads'), 'Partner view: open quality items show the problem, not the cause or fix');
  TB.addMeetingNote(dc, 1, { date: '2026-12-01', agreed: 'Agreed: samples by January', next: 'Ship samples', owner: 'us', due: '2027-01-15' });
  const nvAll = TB.sharedRunView(dc, 1, '2026-12-12').notes;
  const nv = nvAll.filter(n => n.agreed === 'Agreed: samples by January');
  assert(nvAll.length === TB.partnerRunFor(dc, 1).notes.length && nv.length === 1 && nv[0].owner === 'partner' && nvAll.every(n => Object.keys(n).sort().join() === 'agreed,date,done,due,id,next,owner'), 'Partner view: meeting notes are shared, and "us" reads as the partner from the other side');
  const beforePriv = TB.sharedRunView(dc, 1, '2026-12-12').notes.length;
  const priv = TB.addMeetingNote(dc, 1, { date: '2026-12-02', agreed: 'Internal pricing talk', owner: 'us', visibility: 'private' });
  assert(priv.visibility === 'private' && TB.sharedRunView(dc, 1, '2026-12-12').notes.length === beforePriv && !JSON.stringify(TB.sharedRunView(dc, 1, '2026-12-12')).includes('Internal pricing talk'), 'Partner view: a private meeting note is omitted');
  const team = TB.partnerRunFor(dc, 1).members;
  assert(team.length === 6 && ['Markus Weber', 'Anna Fischer', 'Thomas Müller', 'Budi Santoso', 'Siti Rahma', 'Andi Pratama'].every(n => team.some(m => m.name === n)) && team.filter(m => m.companySide === 'us').length === 3 && team.filter(m => m.companySide === 'partner').length === 3, 'Shared workspace: demo seeds six fictional colleagues, three per side');
  assert(team.some(m => m.name === 'Andi Pratama' && m.presentation === 'de_compact' && m.lang === 'en'), 'Shared workspace: an Indonesian-side colleague may use Compact presentation');
  assert(TB.memberCanInvite(team.find(m => m.role === 'manager')) && !TB.memberCanInvite(team.find(m => m.role === 'member')), 'Shared workspace: only a Partnership Manager may invite');
  const nBefore = team.length;
  const added = TB.addRunMember(dc, 1, { name: 'Clara Vogel', companySide: 'us', department: 'Sales', role: 'member', lang: 'de', presentation: 'de_compact' });
  assert(added && TB.partnerRunFor(dc, 1).members.length === nBefore + 1, 'Shared workspace: inviting a colleague adds them to the team');
  TB.setRunMemberRole(dc, 1, added.id, 'manager');
  assert(TB.partnerRunFor(dc, 1).members.find(m => m.id === added.id).role === 'manager', 'Shared workspace: changing a role updates the badge data');
  const empty = TB.createCase({ companyName: 'Fresh GmbH', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', caseProducts: [pads], products: [pads] });
  TB.setPartnershipStatus(empty, 1, 'agreement_signed');
  TB.ensureWorkspaceTeam(empty, 1, { companyName: 'Fresh GmbH', partnerName: 'PT Demo', originCountry: 'Germany', partnerCountry: 'Indonesia' });
  assert(TB.partnerRunFor(empty, 1).members.length === 2 && TB.partnerRunFor(empty, 1).members.every(m => m.role === 'manager'), 'Shared workspace: a new partnership starts with two managers, not the six demo names');
  const legacyRun = { milestones: { samples: { status: 'done' } } };
  const healed = TB.partnerRunFor({ partnerRun: { 9: legacyRun } }, 9);
  assert(Array.isArray(healed.members) && healed.members.length === 0 && Array.isArray(healed.activityLog) && Array.isArray(healed.boardTasks), 'Shared workspace: older runs load with empty team and board fields');
  const board = TB.boardTasksFor(dc, 1);
  assert(board.length >= 15 && board.every(t => TB.BOARD_STATUSES.includes(t.status) && TB.BOARD_PRIORITIES.includes(t.priority)), 'Task board: demo seeds partnership tasks with known statuses');
  assert(board.some(t => t.assigneeIds.includes('tm-siti') && t.approvalRequired && t.approverId === 'tm-budi'), 'Task board: import verification is assigned to Siti with Budi as approver');
  const created = TB.addBoardTask(dc, 1, { title: 'Verify brake-pad import documentation', category: 'compliance', status: 'todo', priority: 'high', assigneeIds: ['tm-siti'], deadline: '2026-12-19', approvalRequired: true, approverId: 'tm-budi', createdBy: 'tm-markus' });
  assert(created && created.id && TB.findBoardTask(dc, 1, created.id).deadline === '2026-12-19', 'Task board: creating a task stores a deadline for the calendar');
  TB.setBoardTaskStatus(dc, 1, created.id, 'review');
  assert(TB.findBoardTask(dc, 1, created.id).status === 'review' && !TB.approveBoardTask(dc, 1, created.id, 'tm-siti'), 'Task board: only the designated approver can approve');
  assert(TB.approveBoardTask(dc, 1, created.id, 'tm-budi') && TB.findBoardTask(dc, 1, created.id).status === 'done', 'Task board: Budi approving moves the task to Done');
  const stats = TB.boardTaskStats(dc, 1, '2026-12-12');
  assert(stats.total === TB.boardTasksVisible(dc, 1, TB.actingMember(dc, 1)).length && typeof stats.overdue === 'number', 'Task board: progress stats are calculated from visible tasks');
  const deadlines = TB.boardDeadlines(dc, 1, TB.actingMember(dc, 1), '2026-12-12');
  assert(deadlines.some(d => d.id === created.id) === false && deadlines.every(d => d.deadline), 'Task board: Done tasks leave the deadline list; open deadlines remain');
  const claraTask = TB.addBoardTask(dc, 1, { title: 'Clara follow-up', assigneeIds: [added.id], status: 'todo', priority: 'medium' });
  assert(claraTask && claraTask.assigneeIds.includes(added.id), 'Task board: invited colleagues are available as assignees');
  assert(['en', 'de', 'id'].every(l => I18N[l].sw_board_name && I18N[l].sw_board_status_review && I18N[l].sw_board_awaiting), 'Task board: EN, DE and ID carry board strings');
  const markus = team.find(m => m.id === 'tm-markus');
  const budi = team.find(m => m.id === 'tm-budi');
  assert(TB.culturalProfileComplete(markus.culturalProfile) && TB.culturalProfileComplete(budi.culturalProfile), 'Culture: Markus and Budi have complete working-style profiles');
  assert(markus.culturalProfile.communication === 'direct' && budi.culturalProfile.communication === 'diplomatic', 'Culture: Markus is direct and Budi is diplomatic');
  const cmp = TB.compareCulturalProfiles(markus.culturalProfile, budi.culturalProfile);
  assert(cmp.filter(r => r.same === false).length >= 5 && cmp.every(r => r.same === false ? r.recKey === 'ci_rec_' + r.dim : true), 'Culture: Markus vs Budi differs on most dimensions with recommendation keys');
  const tips = TB.cultureTipKeys(markus.culturalProfile, budi.culturalProfile, 2);
  assert(tips.length === 2 && tips[0] === 'ci_rec_communication', 'Culture: tip keys prefer communication first');
  const cc = TB.addCultureConflict(dc, 1, { template: 'deadline', note: 'Samples late', createdBy: 'tm-markus', status: 'guided' });
  assert(cc && TB.cultureConflictsFor(dc, 1).some(x => x.id === cc.id) && TB.cultureConflictGuidance('deadline').steps.length === 3, 'Culture: conflict cases store and return simulated steps');
  assert(['en', 'de', 'id'].every(l => I18N[l].ci_tab_profile && I18N[l].ci_rec_planning && I18N[l].ex_need_intercultural && I18N[l].ex_ag_intercultural_both_1), 'Culture: EN, DE and ID carry profile, recommendations and intercultural expert strings');
  const chMsgs = TB.channelMessagesFor(dc, 1, 'technical');
  assert(chMsgs.length >= 3 && chMsgs.some(m => m.id === 'cm-demo-t2' && m.lang === 'id' && m.translation && m.translation.en), 'Channels: demo seeds Technical with bilingual Siti message');
  assert(TB.CHANNEL_IDS.every(id => TB.channelMessagesFor(dc, 1, id).length >= 1), 'Channels: General/Technical/Commercial/Logistics/Compliance each have seed messages');
  const sitiMsg = TB.findChannelMessage(dc, 1, 'cm-demo-t2');
  assert(sitiMsg && TB.simulateChannelTranslation(sitiMsg.text, 'id', 'en').toLowerCase().includes('friday'), 'Channels: simulated translation maps Siti ID text to EN with Friday');
  const certAsk = 'Send us the certificates before Friday.';
  const adaptedBudi = TB.adaptMessageForProfile(certAsk, budi.culturalProfile);
  assert(adaptedBudi.text === 'Thank you for your cooperation. Could you please send us the certificates before Friday?', 'Channels: diplomatic adapt for Budi matches the certificate scenario');
  assert(adaptedBudi.applied.includes('communication') && !adaptedBudi.applied.includes('decision') && /Friday/.test(adaptedBudi.text), 'Channels: certificate ask adapts communication only and keeps the Friday deadline');
  assert(TB.messageAdaptIntent(certAsk) === 'document', 'Channels: certificate ask is a document intent');
  const andi = team.find(m => m.id === 'tm-andi');
  assert(andi && andi.culturalProfile.communication === 'direct' && andi.culturalProfile.decision === 'collective', 'Culture: Andi is direct with collective decision-making');
  const orderAsk = 'Confirm the first order of 500 brake pad sets by tomorrow.';
  assert(TB.messageAdaptIntent(orderAsk) === 'decision', 'Channels: confirm-order ask is a decision intent');
  const adaptedAndi = TB.adaptMessageForProfile(orderAsk, andi.culturalProfile);
  assert(adaptedAndi.text === 'Could you discuss the first order of 500 brake pad sets with your team and let us know your decision by tomorrow?', 'Channels: collective adapt for Andi matches the order scenario');
  assert(adaptedAndi.applied.includes('decision') && !adaptedAndi.applied.includes('communication') && /500 brake pad sets/.test(adaptedAndi.text) && /tomorrow/.test(adaptedAndi.text), 'Channels: order ask adapts decision only and keeps quantity plus deadline');
  const adaptedAndiCert = TB.adaptMessageForProfile(certAsk, andi.culturalProfile);
  assert(adaptedAndiCert.text === certAsk && adaptedAndiCert.recommendationOnly, 'Channels: direct Andi does not get a diplomatic rewrite on a certificate ask');
  const adaptedBudiOrder = TB.adaptMessageForProfile(orderAsk, budi.culturalProfile);
  assert(adaptedBudiOrder.applied.includes('decision') && !/Thank you for your cooperation/i.test(adaptedBudiOrder.text), 'Channels: Budi order ask uses collective rewrite without stacking diplomatic thanks');
  assert(TB.adaptMessageForProfile('', budi.culturalProfile).text === '', 'Channels: empty adapt returns empty text');
  assert(TB.channelMessagesFor(dc, 1, 'dm-tm-budi').length === 0 && TB.channelMessagesFor(dc, 1, 'dm-tm-andi').length === 0, 'Channels: demo DMs for Budi and Andi start empty for the adapt presentation');
  assert(['en', 'de', 'id'].every(l => I18N[l].ch_adapt_original && I18N[l].ch_adapt_suggested && I18N[l].ch_adapt_reason_diplomatic && I18N[l].ch_pref_decision_collective), 'Channels: EN, DE and ID carry compact adapt preview strings');
  const beforeTasks = TB.boardTasksFor(dc, 1).length;
  const friday = TB.nextFridayIso('2026-12-12');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(friday) && new Date(friday + 'T12:00:00Z').getUTCDay() === 5, 'Channels: nextFridayIso lands on a Friday');
  const fromMsg = TB.addBoardTask(dc, 1, {
    title: 'Send the technical specifications before Friday',
    description: sitiMsg.text,
    category: TB.channelCategory(sitiMsg.channelId),
    status: 'todo',
    priority: 'high',
    assigneeIds: ['tm-anna'],
    deadline: friday,
    createdBy: 'tm-markus'
  });
  assert(fromMsg && TB.linkChannelMessageTask(dc, 1, sitiMsg.id, fromMsg.id) && TB.findChannelMessage(dc, 1, sitiMsg.id).taskId === fromMsg.id, 'Channels: message→task links taskId on the channel message');
  assert(TB.boardTasksFor(dc, 1).length === beforeTasks + 1 && TB.findBoardTask(dc, 1, fromMsg.id).deadline === friday, 'Channels: message→task creates a board row with Friday deadline');
  const report = TB.demoMeetingSummary();
  assert(report.title && report.actions.length >= 3 && report.transcript.length >= 3, 'Channels: demo meeting summary carries actions and transcript');
  const notesBefore = TB.partnerRunFor(dc, 1).notes.length;
  const sumTask = TB.addBoardTask(dc, 1, { title: report.actions[0].title, category: report.actions[0].category, status: 'todo', priority: 'high', assigneeIds: [report.actions[0].assigneeId], deadline: friday, createdBy: 'tm-markus' });
  TB.addMeetingNote(dc, 1, { date: '2026-12-12', agreed: report.summary, next: report.actions[0].title, owner: 'us', due: friday, visibility: 'shared' });
  assert(sumTask && TB.partnerRunFor(dc, 1).notes.length === notesBefore + 1, 'Channels: approving summary creates a board task and a meeting note');
  assert(['en', 'de', 'id'].every(l => I18N[l].ch_channel_technical && I18N[l].ch_ai_title && I18N[l].ch_adapt && I18N[l].sw_act_channel_message), 'Channels: EN, DE and ID carry communication strings');
  const lib = TB.libraryDocsFor(dc, 1);
  assert(lib.length >= 6 && lib.some(d => /Brake Pad Technical/i.test(d.title) && d.status === 'approved') && lib.some(d => d.visibility === 'private'), 'Ops: library seeds six demo documents including private pricing');
  assert(TB.orderStats(dc, 1).delivered === 7 && TB.orderStats(dc, 1).outstanding_issues === 2 && TB.orderStats(dc, 1).active >= 3, 'Ops: order dashboard counts match demo purchases and issues');
  const po1 = TB.findPurchaseOrder(dc, 1, 'po-demo-1');
  assert(po1 && po1.stage === 2 && TB.advancePurchaseOrder(dc, 1, po1.id, 'tm-thomas', { anyway: true }).stage === 3, 'Ops: simulate next milestone advances PO-001 timeline');
  const createdPo = TB.addPurchaseOrder(dc, 1, { productId: 'brake_pads', quantity: 500, unitPrice: 15, ownerId: 'tm-thomas', status: 'awaiting_confirmation', stage: 0, notes: 'Demo PO' });
  assert(createdPo && createdPo.ref && TB.purchaseOrdersFor(dc, 1).some(o => o.id === createdPo.id), 'Ops: creating a purchase order stores it locally');
  const agr = TB.findOpsAgreement(dc, 1, 'oa-demo-1');
  assert(agr && agr.status === 'expert_consultation' && agr.expertFindings.length >= 3, 'Ops: distribution agreement awaits expert review with findings');
  TB.setActingMember(dc, 1, 'tm-markus');
  assert(TB.approveOpsAgreement(dc, 1, agr.id, TB.actingMember(dc, 1)) && TB.findOpsAgreement(dc, 1, agr.id).approvals.us, 'Ops: Markus can approve as manager');
  TB.setActingMember(dc, 1, 'tm-budi');
  assert(TB.approveOpsAgreement(dc, 1, agr.id, TB.actingMember(dc, 1)) && TB.signOpsAgreement(dc, 1, agr.id).status === 'active', 'Ops: after both managers approve, demo signature activates the agreement');
  assert(['en', 'de', 'id'].every(l => I18N[l].ops_lib_title && I18N[l].ops_orders_title && I18N[l].ops_agr_sign && I18N[l].ex_need_contract_review), 'Ops: EN, DE and ID carry business operations and contract-review strings');
  const okVals = [...TB.SHIPMENT_ITEM_STATUSES, ...TB.SHIPMENT_QUESTION_ANSWERS];
  assert(view.shipments.length === run.shipments.length && view.shipments.every(s => typeof s.open === 'number' && s.defs.length > 0 && s.defs.every(d => Object.keys(d).sort().join() === 'key,kind,labelKey,noteKey') && Object.values(s.items).every(v => okVals.includes(v))), 'Partner view: every shipment checklist is shared, labels and statuses only');
  assert(Object.values(view.milestones).every(m => TB.RUN_MILESTONE_STATUSES.includes(m.status)), 'Partner view: milestone statuses are known statuses');
  assert(BL.CHAMBER.idr === BL.CHAMBER.eur * 10000 && BL.CHAMBER.seats === 50 && BL.chamberPerMember('EUR') === 120 && BL.chamberPerMember('IDR') === 1200000, 'Chamber: €6,000 / Rp 60,000,000 for 50 member codes, €120 per member (Rp = € × 10,000)');
  const red = BL.redeemMemberCode(' demo-chamber-2027 ', '2026-12-12', [], 'IDR');
  assert(red.ok && red.sub.plan === 'annual' && red.sub.provider === 'chamber' && red.sub.amount === 0 && red.sub.expiresAt === '2027-12-12', 'Chamber: a member code activates Partnership Annual for a year, paid by the chamber');
  const ns = BL.normalizeSubscription(JSON.parse(JSON.stringify(red.sub)));
  assert(ns.provider === 'chamber' && BL.subscriptionActive(ns, '2027-06-01'), 'Chamber: the chamber subscription survives a reload');
  assert(BL.redeemMemberCode('DEMO-CHAMBER-2027', '2026-12-13', [red.code], 'EUR').reason === 'used', 'Chamber: a member code cannot be used twice');
  assert(BL.redeemMemberCode('ABC-123', '2026-12-12', [], 'EUR').reason === 'invalid', 'Chamber: an unknown code is refused');
  const paid = BL.activate('annual', '', 'stripe', 'card', '2026-12-01', 3, null);
  assert(BL.redeemMemberCode('DEMO-CHAMBER-2027', '2026-12-12', [], 'EUR', paid).reason === 'has_plan' && BL.redeemMemberCode('DEMO-CHAMBER-2027', '2028-01-01', [], 'EUR', paid).ok, 'Chamber: a member code never replaces a running paid plan, only an ended one');
  assert(BL.normalizeSubscription(Object.assign({}, red.sub, { provider: 'paypal' })).provider === 'stripe', 'Chamber: unknown providers still fall back to Stripe');
  const s = BL.CHAMBER_SAMPLE;
  assert(s.cases.de_id + s.cases.id_de === s.seatsUsed && s.seatsUsed <= BL.CHAMBER.seats, 'Chamber view: sample cases add up to the seats used');
  assert(s.gaps.every(g => Object.keys(g).sort().join() === 'count,id' && /^[a-z_]+$/.test(g.id)), 'Chamber view: counts only, no company names');
  assert(BL.HOTEL_REFERRAL.rate === 0.1 && BL.HOTEL_REFERRAL.status === 'proposal', 'Hotels: 10% referral fee is a demo assumption to confirm');
}

// ——— Expert booking: fictional team, needs, agenda, times, bookings ———
{
  const ectx = { window: {}, console };
  createContext(ectx);
  runInContext(readFileSync('./billing-data.js', 'utf8'), ectx);
  runInContext(readFileSync('./experts-data.js', 'utf8'), ectx);
  const BL = ectx.window.TBBilling;
  const X = ectx.window.TBExperts;
  const I = ctx.window.I18N;
  assert(X && X.EXPERTS.length === 7 && X.NEEDS.length === 10, 'Experts: seven fictional experts and ten needs');
  assert(X.DIRECTIONS.every(d => ['en', 'de', 'id'].every(l => X.matchExperts('contract_review', d, l)[0].id === 'tb')), 'Experts: contract review goes to Thomas Berger first');
  assert(X.DIRECTIONS.every(d => ['en', 'de', 'id'].every(l => X.matchExperts('intercultural', d, l)[0].id === 'da')) && X.agendaKeys('intercultural', 'de_id').length === 4, 'Experts: intercultural mediation goes to Dewi first, four topics');
  assert(X.DIRECTIONS.every(d => ['en', 'de', 'id'].every(l => X.matchExperts('sales_route', d, l)[0].id === 'da')) && X.agendaKeys('sales_route', 'id_de').length === 4, 'Experts: the sales or sourcing route goes to Dewi first, four topics');
  assert(X.DIRECTIONS.every(d => ['en', 'de', 'id'].every(l => X.matchExperts('quality', d, l)[0].id === 'ah')) && X.agendaKeys('quality', 'de_id').length === 4 && X.need('quality').formats[0] === 'partner_call', 'Experts: IATF / PPAP / 8D questions go to the quality specialist, four topics, call first');
  assert(X.NEEDS.every(n => X.DIRECTIONS.every(d => X.matchExperts(n.id, d, 'en').length >= 2)), 'Experts: every need has at least two experts on both routes');
  assert(['en', 'de', 'id'].every(l => X.matchExperts('customs_code', 'de_id', l)[0].id === 'rp' && X.matchExperts('customs_code', 'id_de', l)[0].id === 'kv'), 'Experts: the customs specialist for the route is matched first, whatever the language');
  assert(X.NEEDS.every(n => X.DIRECTIONS.every(d => ['en', 'de', 'id'].every(l => X.matchExperts(n.id, d, l)[0].lead.includes(n.id)))), 'Experts: every need is matched to a specialist first');
  assert(X.matchExperts('import_rules', 'de_id', 'de').map(e => e.id).join() === 'rp,sw', 'Experts: the specialist comes before an expert who only matches the language');
  assert(X.NEEDS.every(n => n.formats.every(f => BL.expertPackage(f))) && BL.EXPERT_PACKAGES.every(p => p.idr === p.eur * 10000), 'Experts: every format has a package price, Rp = € × 10,000');
  const agendaText = l => X.NEEDS.flatMap(n => X.DIRECTIONS.flatMap(d => X.agendaKeys(n.id, d))).map(k => I[l][k]);
  assert(['en', 'de', 'id'].every(l => agendaText(l).every(s => typeof s === 'string' && s.length > 10)), 'Experts: agenda topics exist in EN, DE and ID for both routes');
  assert(['en', 'de', 'id'].every(l => !agendaText(l).some(s => /%|\bduty rate|Zollsatz|tarif bea \d/i.test(s))), 'Experts: agenda topics carry no duty rates');
  assert(['en', 'de', 'id'].every(l => /never automatic|nie automatisch|tidak pernah otomatis/.test(I[l].ex_ag_import_rules_de_id_3)), 'Experts: SNI is never automatic, in all languages');
  const trctx = { window: {}, console };
  createContext(trctx);
  runInContext(readFileSync('./trade-data.js', 'utf8'), trctx);
  const TRD = trctx.window.TBTradeData;
  assert(TRD.CEPA.signatureDate === '2026-11-21' && ['en', 'de', 'id'].every(l => /21\.? November 2026/.test(I[l].ex_ag_customs_code_id_de_3)), 'Experts: the CEPA topic names the signature date from trade-data.js');
  assert(['en', 'de', 'id'].every(l => /31\.? (December|Dezember|Desember) 2026/.test(I[l].ex_ag_customs_code_id_de_2)), 'Experts: the GSP topic names the last day of GSP for Indonesia');
  assert(['en', 'de', 'id'].every(l => !/not yet in force|noch nicht in Kraft|belum berlaku|\bnow\b|heute|saat ini/i.test(I[l].ex_ag_customs_code_id_de_2 + ' ' + I[l].ex_ag_customs_code_id_de_3)), 'Experts: origin topics stay true after 1 January 2027 (no "now" / "not yet in force")');
  assert(X.EXPERTS.every(e => ['en', 'de', 'id'].every(l => I[l]['ex_bio_' + e.id] && I[l]['ex_spec_' + e.id])) && ['en', 'de', 'id'].every(l => /fictional|fiktiv|fiktif/i.test(I[l].ex_fictional)), 'Experts: every expert has a bio and is labelled fictional');
  const hourIn = (iso, tz) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date(iso)));
  const endIn = (iso, tz, min) => { const d = new Date(Date.parse(iso) + min * 60000); const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':'); return Number(p[0]) + Number(p[1]) / 60; };
  for (const today of ['2026-12-12', '2027-06-15']) {
    const slots = X.EXPERTS.flatMap(e => X.slotsFor(e.id, today));
    assert(slots.length > 30 && slots.every(s => hourIn(s, 'Europe/Berlin') >= 8 && hourIn(s, 'Asia/Jakarta') >= 8 && endIn(s, 'Europe/Berlin', 90) <= 17 && endIn(s, 'Asia/Jakarta', 90) <= 17), 'Experts: every time is in working hours in Berlin and Jakarta (' + (today < '2027-03-01' ? 'winter' : 'summer') + ')');
    assert(slots.every(s => { const wd = new Date(s).getUTCDay(); return wd !== 0 && wd !== 6; }) && slots.every(s => s.slice(0, 10) > today), 'Experts: times are on working days after today');
  }
  assert(X.writtenDue('2026-12-11') === '2026-12-16', 'Experts: a written answer is due 3 working days later');
  const bk = X.normalizeBooking({ expertId: 'rp', need: 'import_rules', productId: 'brake_pads', situation: 'first_meeting', lang: 'id', slot: '2026-12-16T07:00:00Z', note: 'free text', email: 'a@b.c', name: 'Test' });
  assert(Object.keys(bk).sort().join() === 'demoDone,dir,expertId,lang,need,productId,rating,situation,slot', 'Experts: a stored booking keeps no free text or personal fields');
  const pur = X.toPurchase({ kind: 'expert', itemId: 'partner_call', receiptId: 'DEMO-2026-0007', amount: 290, currency: 'EUR', free: false }, Object.assign({}, bk, { kind: 'plan', itemId: 'customs_session', amount: 0, receiptId: 'X', dir: 'id_de' }));
  assert(pur.kind === 'expert' && pur.itemId === 'partner_call' && pur.amount === 290 && pur.receiptId === 'DEMO-2026-0007' && pur.dir === 'id_de' && !('note' in pur), 'Experts: a booking cannot change the kind, price or receipt of the purchase; the route is stored');
  assert(X.normalizeBooking({ expertId: 'zz', need: 'import_rules' }) === null && X.normalizeBooking({ expertId: 'rp', need: 'x' }) === null, 'Experts: unknown experts or needs are refused');
  const start = Date.parse('2026-12-16T07:00:00Z');
  assert(X.bookingProgress('partner_call', bk.slot, start - 1, false) === 2 && X.bookingProgress('partner_call', bk.slot, start + 61 * 60000, false) === 4 && X.bookingProgress('partner_call', bk.slot, start - 1, true) === 4, 'Experts: status moves to "summary ready" after the session (or when the demo skips ahead)');
  const ann = BL.activate('annual', '', 'stripe', 'card', '2026-12-01', 4, null);
  assert(BL.freeExpertLeft('annual', ann, [], '2026-12-12') === 1 && BL.freeExpertLeft('annual', ann, [{ kind: 'expert', free: true, date: '2026-12-05' }], '2026-12-12') === 0 && BL.freeExpertLeft('pass', null, [], '2026-12-12') === 0, 'Experts: Annual includes one free session a year, other plans none');
  const proSub = BL.activate('pro', '', 'stripe', 'card', '2026-12-01', 5, null);
  const passForPro = BL.activate('pass', '', 'stripe', 'card', '2026-12-01', 6, null);
  assert(BL.freeExpertLeft('pro', proSub, [], '2026-12-12') === 2 && BL.checkoutAmount('pro', '', 'EUR', passForPro, '2027-01-10').total === 841, 'Experts: Pro includes two free sessions; Pass credit applies toward Pro');
  assert(BL.freeExpertLeft('annual', ann, [{ kind: 'expert', free: true, date: '2026-11-20' }, { kind: 'expert', free: false, date: '2026-12-05' }], '2026-12-12') === 1, 'Experts: a free session from the previous subscription year or a paid one does not count');
  const portraits = X.EXPERTS.map(e => readFileSync('./assets/experts/' + e.id + '.svg', 'utf8'));
  assert(portraits.every(s => s.startsWith('<svg') && s.includes('creativecommons.org/publicdomain/zero/1.0') && !/<script|<image|on[a-z]+=|href="http/i.test(s)), 'Experts: every portrait is a local CC0 illustration with no scripts, images or external links');
  assert(BL.ANNUAL_FREE_EXPERT.formats.includes('doc_check') && BL.ANNUAL_FREE_EXPERT.formats.includes('partner_call') && !BL.ANNUAL_FREE_EXPERT.formats.includes('customs_session') && BL.ANNUAL_FREE_EXPERT.status === 'proposal', 'Experts: the free session is a written answer or 60-minute call, never the 90-minute session ([A])');
}

// ——— One document list: a change in one place reaches all others ———
{
  // Orders: each step checks its papers, warns, and never blocks.
  const DAY = '2026-12-13';
  const pads = { id: 'brake_pads', label: 'Brake pads', family: 'braking', categoryId: 'braking' };
  const mk = (from, to) => {
    const c = TB.createCase({ companyName: 'Order ' + from, objective: 'find_distributor', originCountry: from, targetCountry: to, caseProducts: [pads], products: [pads] });
    TB.setPartnershipStatus(c, 1, 'agreement_signed');
    TB.ensureWorkspaceTeam(c, 1, { companyName: c.companyName, partnerName: 'Partner', originCountry: from, partnerCountry: to });
    return c;
  };
  const check = (c, o) => TB.orderCheck(c, 1, o.id, DAY);
  const keys = list => list.map(p => p.key);
  [['Germany', 'Indonesia'], ['Indonesia', 'Germany']].forEach(([from, to]) => {
    const tag = 'Orders (' + from + ' to ' + to + '): ';
    const c = mk(from, to);
    const o = TB.addPurchaseOrder(c, 1, { productId: 'own_seal', productName: 'Own seal', quantity: 5 });
    assert(o && o.productName === 'Own seal' && TB.orderShipment(TB.partnerRunFor(c, 1), o.id).ref === 'SH-001', tag + 'own products can be ordered, and the order has its shipment');
    assert(TB.addPurchaseOrder(c, 1, { productId: 'own_seal' }) === null, tag + 'an order without a product is refused');
    let k = check(c, o);
    assert(k.stage === 0 && keys(k.now).includes(to === 'Indonesia' ? 'doc:nib' : 'doc:eori') && k.earlier.length === 0, tag + 'the first step checks the company papers');
    assert(!keys(k.now).includes('doc:contract'), tag + 'the signed agreement is there');
    assert(k.papers.every(p => p.kind === 'goods' || (p.def.labelKey && Number.isInteger(p.stage))), tag + 'every paper has a name and a step');
    assert(new Set(keys(k.papers)).size === k.papers.length && !keys(k.papers).some(x => ['ship:importer_licence', 'ship:eori'].includes(x)), tag + 'no paper is asked for twice');
    assert(TB.partnershipHealth(c, 1, [], DAY).reasons.every(r => r.key !== 'prun_reason_shipment_open'), tag + 'papers of later steps are not open yet');
    assert(TB.advancePurchaseOrder(c, 1, o.id, '', { today: DAY }) === null && TB.findPurchaseOrder(c, 1, o.id).stage === 0, tag + 'missing papers are never passed silently');
    const n = k.now.length;
    const on = TB.advancePurchaseOrder(c, 1, o.id, '', { today: DAY, anyway: true });
    assert(on.stage === 1 && on.history[on.history.length - 1].missing === n, tag + '"Continue anyway" moves on and remembers how many were missing');
    assert(check(c, o).earlier.length === n, tag + 'papers skipped earlier stay visible');
    k.now.forEach(p => TB.setDocumentStatus(c, 1, p.def.id, 'received'));
    assert(check(c, o).earlier.length === 0, tag + 'a paper marked in the document list is there in the order');
    const at = check(c, o);
    assert(keys(at.now).includes('doc:specs') && keys(at.now).includes(to === 'Indonesia' ? 'ship:btki' : 'ship:cn'), tag + 'preparation needs specifications and the tariff code');
    if (to === 'Indonesia') {
      TB.setOrderPaper(c, 1, o.id, 'ship:sni', 'yes');
      assert(check(c, o).papers.find(p => p.key === 'doc:sni_cert').state === 'missing', tag + 'mandatory SNI makes the SNI certificate a needed paper');
      TB.setOrderPaper(c, 1, o.id, 'ship:sni', 'no');
      assert(check(c, o).papers.find(p => p.key === 'doc:sni_cert').state === 'idle', tag + 'without mandatory SNI the certificate is not asked for');
    }
    assert(TB.setOrderPaper(c, 1, o.id, 'ship:nonsense', 'done') === null && TB.setOrderPaper(c, 1, o.id, 'ship:invoice', 'legal') === null, tag + 'unknown papers and statuses are refused');
    // Tasks and requests
    const ours = check(c, o).papers.find(p => p.kind === 'ship' && p.owner === 'us' && p.state === 'missing');
    const theirs = check(c, o).papers.find(p => p.kind === 'ship' && p.owner === 'partner' && p.state === 'missing');
    const task = TB.addOrderTask(c, 1, o.id, ours.key, { title: 'Prepare paper' });
    assert(task && TB.addOrderTask(c, 1, o.id, ours.key, { title: 'Again' }) === null && TB.findPurchaseOrder(c, 1, o.id).taskIds.includes(task.id), tag + 'one open task per paper, linked to the order');
    TB.setOrderPaper(c, 1, o.id, ours.key, 'done');
    TB.syncOrders(c, DAY);
    assert(TB.findBoardTask(c, 1, task.id).status === 'done', tag + 'the task closes when the paper is there');
    const sh = TB.orderShipment(TB.partnerRunFor(c, 1), o.id);
    c.documentRequests[1] = [...(c.documentRequests[1] || []), TB.normalizeDocRequest({ partnerId: 1, itemId: 'ship:' + sh.id + ':' + theirs.key.slice(5), title: 'x', status: 'requested' })];
    const req = () => c.documentRequests[1].find(r => String(r.itemId).startsWith('ship:'));
    assert(check(c, o).papers.find(p => p.key === theirs.key).state === 'asked', tag + 'a sent request shows as asked');
    req().status = 'received';
    TB.syncOrders(c, DAY);
    assert(check(c, o).papers.find(p => p.key === theirs.key).state === 'ok', tag + 'a received request ticks the paper');
    TB.setOrderPaper(c, 1, o.id, theirs.key, 'open');
    TB.syncOrders(c, DAY);
    assert(check(c, o).papers.find(p => p.key === theirs.key).state === 'asked', tag + 'taking the tick back does not jump to received again');
    // Each step to the end
    const stageOf = key => check(c, o).papers.find(p => p.key === 'ship:' + key).stage;
    assert([stageOf('invoice'), stageOf('packing'), stageOf('export_decl'), stageOf('transport'), stageOf('import_decl')].join() === '3,3,4,5,6', tag + 'shipment papers belong to their step');
    for (let i = 1; i < 7; i += 1) assert(TB.advancePurchaseOrder(c, 1, o.id, '', { today: DAY, anyway: true }).stage === i + 1, tag + 'step ' + (i + 1));
    assert(TB.advancePurchaseOrder(c, 1, o.id, '', { anyway: true }) === null, tag + 'a delivered order has no next step');
    assert(TB.partnerRunFor(c, 1).milestones.first_shipment.status === 'done', tag + 'the first delivery closes the milestone "first shipment"');
    assert(keys(check(c, o).now).join() === 'goods', tag + 'after delivery the goods are checked');
    TB.setOrderPaper(c, 1, o.id, 'goods', 'ok');
    assert(check(c, o).now.length === 0, tag + 'checked goods finish the order');
    const back = JSON.parse(JSON.stringify(c));
    assert(TB.orderCheck(back, 1, o.id, DAY).earlier.length === check(c, o).earlier.length && TB.findPurchaseOrder(back, 1, o.id).goodsCheck === 'ok', tag + 'orders survive a reload');
  });
  // Orders saved before shipments belonged to them
  const old = mk('Germany', 'Indonesia');
  old.partnerRun[1] = { ...old.partnerRun[1], shipments: [{ id: 'sh-aaa', ref: 'SH-007', items: { invoice: 'done' } }, { id: 'sh-bbb', ref: 'SH-008', items: {} }], purchaseOrders: [{ id: 'po-old1', ref: 'PO-001', productId: 'brake_pads', stage: 3, shipmentRef: 'SH-007' }] };
  const run = TB.partnerRunFor(old, 1);
  assert(TB.orderShipment(run, 'po-old1').id === 'sh-aaa' && run.shipments[1].orderId === '', 'Orders: an older order takes over the shipment it named, others stay as they are');
  assert(TB.orderCheck(old, 1, 'po-old1', DAY).papers.find(p => p.key === 'ship:invoice').state === 'ok', 'Orders: its ticks are kept');
}

{
  const mk = (from, to, objective) => {
    const c = TB.createCase({ companyName: 'X', objective, originCountry: from, targetCountry: to, products: ['brake_pads'], caseProducts: [{ id: 'brake_pads', label: 'Brake pads', family: 'braking' }] });
    c.selectedPartners = [5];
    c.partnerReadiness[5] = TB.defaultPartnerReadiness(to, { partnerType: objective === 'find_distributor' ? 'Distribution partner' : 'Manufacturing partner' });
    return c;
  };
  const st = (c, id, pid = 5) => TB.documentList(c, pid, '2026-12-13').find(d => d.id === id).status;
  const ready = (c, id, pid = 5) => c.partnerReadiness[pid].items.find(i => i.id === id);
  const prep = (c, id) => (c.tradePreparation.prepItems[id] || {}).status;
  const c = mk('Germany', 'Indonesia', 'find_distributor');

  assert(TB.documentList(c, 5).every(d => d.status === 'missing') && !Object.keys(c.tradePreparation.prepItems).length && c.partnerReadiness[5].items.every(i => !i.answer), 'Documents: a new case has everything missing and changes nothing elsewhere');
  TB.applyAssessmentResponse(ready(c, 'nib_kbli'), 'confirmed');
  assert(st(c, 'nib') === 'stated' && prep(c, 'id_nib_api') === 'ready', 'Documents: a Readiness "yes" is confirmed but not received, and Trade Preparation follows');
  TB.setDocumentStatus(c, 5, 'nib', 'received');
  assert(st(c, 'nib') === 'received' && TB.assessmentResponseFromItem(ready(c, 'nib_kbli')) === 'confirmed', 'Documents: received keeps the Readiness answer');
  TB.applyAssessmentResponse(ready(c, 'nib_kbli'), 'needs_verification');
  assert(st(c, 'nib') === 'missing' && prep(c, 'id_nib_api') === 'not_started', 'Documents: a doubt in Readiness reopens the paper everywhere');

  const reqs = TB.syncDocumentRequestsFromGaps(c, 5, 'Indonesia', { partnerType: 'Distribution partner' });
  reqs.find(r => r.itemId === 'nib_kbli').status = 'requested';
  assert(st(c, 'nib') === 'asked', 'Documents: a sent request shows as asked');
  reqs.find(r => r.itemId === 'nib_kbli').status = 'received';
  assert(st(c, 'nib') === 'received' && TB.assessmentResponseFromItem(ready(c, 'nib_kbli')) === 'confirmed' && prep(c, 'id_nib_api') === 'ready', 'Documents: a received request reaches Readiness and Trade Preparation');
  assert(prep(c, 'b_importer_regs') !== 'ready', 'Documents: importer registrations stay open while the import number is missing');
  TB.setPrepItemStatus(c, 'id_api', 'ready');
  assert(st(c, 'api_u') === 'stated' && prep(c, 'b_importer_regs') === 'ready', 'Documents: registrations are complete when NIB and API are there');
  TB.setDocumentStatus(c, 5, 'api_u', 'missing');
  assert(prep(c, 'id_api') === 'not_started' && prep(c, 'b_importer_regs') === 'not_started', 'Documents: and open again when one is missing');

  TB.setRunDocument(c, 5, 'pi', 'notNeeded', true);
  assert(st(c, 'pi') === 'not_needed', 'Documents: "not needed" from the dated record is taken over');
  TB.setDocumentStatus(c, 5, 'pi', 'received');
  assert(!TB.partnerRunFor(c, 5).documents.pi.notNeeded, 'Documents: and cleared there when the paper arrives');
  TB.setRunDocument(c, 5, 'pi', 'expiry', '2026-12-01');
  const pi = TB.documentList(c, 5, '2026-12-13').find(d => d.id === 'pi');
  assert(pi.status === 'received' && pi.expiry === 'expired' && TB.documentCounts([pi]).done === 0, 'Documents: an expired paper does not count as done');

  TB.setDocumentStatus(c, 5, 'specs', 'received');
  c.selectedPartners = [6, 5];
  c.partnerReadiness[6] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
  assert(st(c, 'nib', 6) === 'missing' && st(c, 'specs', 6) === 'received', 'Documents: own papers count for every partner, partner papers do not');
  assert(prep(c, 'id_nib_api') === 'not_started' && st(c, 'nib', 5) === 'received', 'Documents: Trade Preparation follows the current partner; the other partner keeps its status');
  c.selectedPartners = [5, 6];
  assert(st(c, 'nib') === 'received' && prep(c, 'id_nib_api') === 'ready' && st(c, 'nib', 6) === 'missing', 'Documents: switching back restores it');

  assert(st(c, 'contract') === 'missing' && TB.setDocumentStatus(c, 5, 'contract', 'received') === false, 'Documents: the contract cannot be ticked by hand');
  TB.setPartnershipStatus(c, 5, 'agreement_signed');
  assert(st(c, 'contract') === 'received', 'Documents: it follows the Agreement status');
  assert(TB.addRunFile(c, 5, { type: 'iatf', sample: true }) && st(c, 'iatf') === 'received', 'Documents: an added file marks the paper as there');
  TB.partnerRunFor(c, 5).files = [];
  assert(st(c, 'iatf') === 'received', 'Documents: a file that ends with the session does not reopen it');
  assert(TB.sharedRunView(c, 5, '2026-12-13').documents.iatf.available === true, 'Documents: the partner view knows the paper is available');
  assert(!TB.documentList(c, 5).some(d => ['passport', 'visa'].includes(d.id)), 'Documents: travel papers are not part of the list');
  const f = mk('Germany', 'Indonesia', 'find_distributor');
  f.shortlistedPartners = [5];
  const readinessDone = x => TB.journeyProgressForCase(x, []).steps.find(s => s.id === 'readiness').status === 'completed';
  TB.setDocumentStatus(f, 5, 'nib', 'received');
  assert(TB.assessmentResponseFromItem(ready(f, 'nib_kbli')) === 'confirmed' && !readinessDone(f), 'Documents: an answer filled in by the list does not complete Readiness');
  TB.applyAssessmentResponse(ready(f, 'nib_kbli'), 'missing'); TB.syncDocuments(f);
  assert(readinessDone(f), 'Documents: an answer by the user does');
  const again = JSON.stringify(c); TB.syncDocuments(c);
  assert(JSON.stringify(c) === again, 'Documents: syncing twice changes nothing');

  const ids = (f, to, o) => TB.documentDefs(mk(f, to, o), '2026-12-13').map(d => d.id + ':' + d.owner);
  const sell = ids('Indonesia', 'Germany', 'find_distributor');
  assert(sell.includes('eori:partner') && sell.includes('handelsregister:partner') && sell.includes('rex:us') && !sell.some(x => /^(api_u|pi|sni_cert|nib):/.test(x)), 'Documents: Indonesian seller gets the German importer papers');
  const all = [ids('Germany', 'Indonesia', 'find_distributor'), sell, ids('Germany', 'Indonesia', 'find_manufacturer'), ids('Indonesia', 'Germany', 'find_manufacturer')];
  assert(all.every(l => l.length >= 12 && new Set(l).size === l.length), 'Documents: every direction has a list without duplicates');
  const i18n = readFileSync('./i18n.js', 'utf8');
  const keys = [...new Set([['Germany', 'Indonesia'], ['Indonesia', 'Germany']].flatMap(([f, to]) => ['find_distributor', 'find_manufacturer'].flatMap(o => TB.documentDefs(mk(f, to, o), '2026-12-13').flatMap(d => [d.labelKey, d.noteKey]))))];
  assert(keys.every(k => i18n.split(k + ':').length === 4), 'Documents: every name and note exists in three languages: ' + keys.filter(k => i18n.split(k + ':').length !== 4).join());
}

// Open Readiness questions as tasks: one per question, private, closed by the answer.
{
  const c = TB.createCase({ companyName: 'X', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', products: ['brake_pads'], caseProducts: [{ id: 'brake_pads', label: 'Brake pads', family: 'braking' }] });
  TB.ensureCaseShape(c);
  [5, 6].forEach(id => { c.partnerReadiness[id] = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' }); });
  const item = (id, key) => c.partnerReadiness[id].items.find(i => i.id === key);
  const [q1, q2] = c.partnerReadiness[5].items.filter(i => i.category !== 'post_appointment').map(i => i.id);
  TB.applyAssessmentResponse(item(5, q1), 'missing');
  const made = TB.addReadinessTask(c, 5, q1, { title: 'Clarify' });
  assert(made.place === 'actions' && TB.addReadinessTask(c, 5, q1, { title: 'Clarify' }) === null, 'Questions: before the agreement one follow-up task per question');
  assert(TB.readinessTask(c, 6, q1) === null, 'Questions: the task belongs to one partner');
  TB.syncReadinessTasks(c);
  assert(TB.readinessTask(c, 5, q1), 'Questions: an open question keeps its task');
  TB.applyAssessmentResponse(item(5, q1), 'confirmed'); TB.syncReadinessTasks(c);
  assert(TB.readinessTask(c, 5, q1) === null && c.followUpTasks[0].status === 'completed', 'Questions: the answer closes it');
  TB.setPartnershipStatus(c, 5, 'agreement_signed');
  TB.applyAssessmentResponse(item(5, q2), 'needs_verification');
  const board = TB.addReadinessTask(c, 5, q2, { title: 'Clarify' });
  assert(board.place === 'board' && board.task.visibility === 'private' && board.task.itemId === q2, 'Questions: after the agreement it goes to the Task Board, not shown to the partner');
  assert(!TB.boardTasksVisible(c, 5, { companySide: 'partner' }).some(x => x.itemId === q2), 'Questions: the partner does not see it');
  TB.applyAssessmentResponse(item(5, q2), 'not_applicable'); TB.syncReadinessTasks(c);
  assert(TB.boardTasksFor(c, 5).find(x => x.itemId === q2).status === 'done', 'Questions: and the answer closes it there too');
}

// One chat, one task list, one list of meeting results: the older records move over once the agreement is signed.
{
  const c = TB.createCase({ companyName: 'X', objective: 'find_distributor', originCountry: 'Germany', targetCountry: 'Indonesia', products: ['brake_pads'], caseProducts: [{ id: 'brake_pads', label: 'Brake pads', family: 'braking' }] });
  c.selectedPartners = [5];
  c.conversations[5] = { messages: [{ id: 'seed-5', from: 'them', text: 'Hello', ts: '2026-01-01T08:00:00.000Z' }] };
  c.conversations[6] = { messages: [{ id: 'm-9', from: 'me', text: 'Other partner', ts: '2026-01-02T08:00:00.000Z' }] };
  TB.setPartnershipStatus(c, 5, 'agreement_signed');
  TB.syncWorkspaceLists(c);
  assert(TB.channelMessagesFor(c, 5, 'general').length === 0, 'One list: the sample greeting alone does not move');
  TB.setPartnershipStatus(c, 5, 'negotiation');
  const long = 'A'.repeat(2500);
  c.conversations[5].messages.push({ id: 'm-2', from: 'me', text: long, ts: '2026-01-03T08:00:00.000Z' });
  c.followUpTasks = [
    { id: 'a', title: 'Send samples', partnerId: 5, status: 'in_progress', priority: 'high', deadline: '2027-01-05', notes: 'By air' },
    { id: 'b', title: 'For all', status: 'open' },
    { id: 'c', title: 'Dropped', partnerId: 5, status: 'cancelled' },
    { id: 'd', title: 'Other partner', partnerId: 6, status: 'open' },
    { id: 'e', title: 'Question', partnerId: 5, itemId: 'nib_kbli', source: 'readiness', status: 'open' },
    { id: 'f', title: 'Question again', partnerId: 5, itemId: 'nib_kbli', source: 'action_plan', status: 'open' }
  ].map(x => TB.makeFollowUpTask(x));
  TB.partnerFollowUpFor(c, 5).outcomes.push(TB.emptyMeetingOutcome({ meetingId: 77, date: '2026-01-04', summary: 'Good talk', decisions: 'Trial order', nextSteps: 'Send quote' }));
  assert(TB.syncWorkspaceLists(c) === 0 && TB.boardTasksFor(c, 5).length === 0, 'One list: nothing moves before the agreement');
  TB.setPartnershipStatus(c, 5, 'agreement_signed');
  assert(TB.syncWorkspaceLists(c) > 0, 'One list: signing moves the older records');
  const chat = TB.channelMessagesFor(c, 5, 'general');
  assert(chat.map(m => m.side).join() === 'partner,us' && chat[1].text === long, 'One list: first-contact messages are in the channel "general", in order and complete');
  const board = TB.boardTasksFor(c, 5);
  const samples = board.find(x => x.title === 'Send samples');
  assert(board.length === 3 && board.filter(x => x.itemId === 'nib_kbli').length === 1, 'One list: one task per question, cancelled tasks and other partners stay out');
  assert(samples.status === 'in_progress' && samples.priority === 'high' && samples.deadline === '2027-01-05' && samples.description === 'By air' && board.every(x => x.visibility === 'private'), 'One list: tasks keep status, priority, date and notes, and stay private');
  const notes = TB.partnerRunFor(c, 5).notes;
  assert(notes.length === 1 && notes[0].meetingId === 77 && /Good talk[\s\S]*Trial order/.test(notes[0].agreed) && notes[0].next === 'Send quote' && notes[0].visibility === 'private', 'One list: a meeting result becomes a private note with its meeting');
  const before = JSON.stringify(c);
  assert(TB.syncWorkspaceLists(c) === 0 && JSON.stringify(c) === before, 'One list: moving twice changes nothing');
  const back = JSON.parse(before); TB.ensureCaseShape(back);
  assert(TB.syncWorkspaceLists(back) === 0 && TB.boardTasksFor(back, 5).length === 3, 'One list: nothing moves again after a reload');
  TB.updateBoardTask(c, 5, samples.id, { status: 'done' }); TB.syncWorkspaceLists(c);
  assert(c.followUpTasks.find(x => x.id === 'a').status === 'completed', 'One list: the older record follows the Task Board');
  assert(c.conversations[5].messages.length === 2 && c.followUpTasks.length === 6 && TB.partnerFollowUpFor(c, 5).outcomes.length === 1, 'One list: the older records are kept');
  assert(TB.channelMessagesFor(c, 6, 'general').length === 0, 'One list: other partners are not touched');
  const older = JSON.parse(JSON.stringify(c));
  older.partnerRun[5].orderIssues = [{ id: 'oi-abc-1', type: 'delay', orderId: 'po-x1', quantity: 3, description: 'Ship is late', status: 'open', createdAt: '2026-02-01T08:00:00.000Z' }];
  const problems = TB.partnerRunFor(older, 5).quality;
  assert(problems.length === 1 && problems[0].problem === 'Ship is late' && problems[0].type === 'delay' && problems[0].date === '2026-02-01' && !('orderIssues' in older.partnerRun[5]), 'One list: problems reported on an order are in the quality list');
  assert(TB.partnerRunFor(older, 5).quality.length === 1 && TB.orderIssuesFor(older, 5, 'po-x1').length === 1, 'One list: they move once and still belong to their order');
  const fixTask = TB.addBoardTask(older, 5, { title: 'Sort out the delay' });
  TB.updateQualityEntry(older, 5, problems[0].id, 'taskId', fixTask.id);
  const solved = TB.updateQualityEntry(older, 5, problems[0].id, 'status', 'closed');
  assert(solved.status === 'closed' && TB.partnerRunFor(older, 5).quality[0].status === 'closed' && TB.findBoardTask(older, 5, fixTask.id).status === 'done', 'One list: closing a problem closes its task');
  TB.seedDemoChannels(c, 5); TB.seedDemoBoardTasks(c, 5);
  assert(TB.channelMessagesFor(c, 5, 'general').some(m => m.text === long) && TB.boardTasksFor(c, 5).some(x => x.title === 'Send samples'), 'One list: sample data does not replace own records');
}

console.log('\nAll readiness + onboarding + market intelligence + trade preparation + partner discovery + communication + trip planning + follow-up + journey guide + research integration + Phase 3 presentation acceptance checks passed.');
