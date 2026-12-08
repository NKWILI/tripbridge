/* TripBridge product-specific market research library.
 * Bilateral trade figures transcribed from TripBridge research (UN Comtrade as cited);
 * record-level verification still pending. Never invent market sizes beyond curated research.
 */
(function (global) {
 const STATUSES = ['verified', 'illustrative', 'pending_research', 'research_reported', 'team_assessment', 'unavailable'];

 const OFFICIAL = {
 a2m: { name: 'EU Access2Markets', url: 'https://trade.ec.europa.eu/access-to-markets/en/home', date: null, year: null, scope: 'HS / duty lookup portal', status: 'verified' },
 gtai: { name: 'GTAI', url: 'https://www.gtai.de/', date: null, year: null, scope: 'Germany trade & sector research portal', status: 'verified' },
 insw: { name: 'INSW / Indonesia National Single Window', url: 'https://www.insw.go.id/', date: null, year: null, scope: 'Indonesian BTKI / Lartas / trade repository', status: 'verified' },
 ecId: { name: 'European Commission — EU–Indonesia agreements', url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia/eu-indonesia-agreements_en', date: 'Reviewed 2026', year: 2026, scope: 'IEU–CEPA legal status (not product statistics)', status: 'verified' },
 destatis: { name: 'Destatis (German Federal Statistical Office)', url: 'https://www.destatis.de/', date: null, year: null, scope: 'German trade statistics portal', status: 'verified' },
 bps: { name: 'BPS Statistics Indonesia', url: 'https://www.bps.go.id/', date: null, year: null, scope: 'Indonesian official statistics portal', status: 'verified' },
 directory: {
 name: 'TripBridge company directory (public sources)',
 url: null,
 document: 'Compiled from public sources, not contacted, nothing independently verified.',
 date: 'Compiled 2026',
 year: 2026,
 scope: 'Named manufacturers listed from public directories; not share data.',
 status: 'research_reported'
 },
 comtradeResearch: {
 name: 'UN Comtrade (as cited in research report)',
 url: null,
 document: 'TripBridge – Product Scope, Companies and Compliance',
 date: 'Transcribed 2026',
 year: 2026,
 scope: 'Figures are importer-reported CIF values transcribed from TripBridge research pending record-level verification; 6-digit HS may blend OEM and aftermarket flows.',
 status: 'research_reported'
 }
 };

 function metric(value, status, note) {
 return { value: value == null ? null : value, status: status || 'pending_research', note: note || '' };
 }

 function channel(type, relevance, status, opts) {
 const out = { type, relevance, status: status || 'illustrative' };
 if (opts && opts.relevanceKey) out.relevanceKey = opts.relevanceKey;
 if (opts && opts.relevanceVars) out.relevanceVars = opts.relevanceVars;
 return out;
 }

 /** Indonesia destination: product lead, channel overrides, one opportunity and one challenge each. */
 function indonesiaDistributionExtras(group) {
 const pg = group.productGroup;
 const product = group.primaryProduct;
 const category = group.label;
 const leadByGroup = {
 brake_friction: {
 sourced: {
 textKey: 'mi_dist_lead_brake_src',
 text: 'Indonesian manufacturers in this category include Akebono Brake Astra, Chemco Harapan Nusantara and Indoprima Gemilang.',
 status: 'research_reported',
 source: OFFICIAL.directory
 },
 assessment: {
 textKey: 'mi_dist_lead_brake_assess',
 text: 'A safety-critical wear part: the purchase decision rests on documented performance, which makes technical documentation part of the sale.',
 status: 'team_assessment'
 }
 },
 filtration: {
 sourced: [
 {
 textKey: 'mi_dist_lead_filter_fleet',
 text: 'BPS 2024: 20.4 m passenger cars and 139.5 m motorcycles.',
 status: 'research_reported',
 source: OFFICIAL.bps
 },
 {
 textKey: 'mi_dist_lead_filter_makers',
 text: 'Selamat Sempurna (Sakura Filter), Duta Nichirindo and DENSO Indonesia manufacture locally.',
 status: 'research_reported',
 source: OFFICIAL.directory
 }
 ],
 assessment: {
 textKey: 'mi_dist_lead_filter_assess',
 text: 'High replacement frequency — every 10,000 to 15,000 km — makes this a volume business. The main competitor is not another importer but Indonesian production.',
 status: 'team_assessment'
 }
 },
 shock_absorbers: {
 sourced: [
 {
 textKey: 'mi_dist_lead_shock_makers',
 text: 'PT Kayaba Indonesia (KYB), Showa Indonesia and Dharma Polimetal manufacture locally.',
 status: 'research_reported',
 source: OFFICIAL.directory
 },
 {
 textKey: 'mi_dist_lead_shock_trade',
 text: 'Bilateral trade fell 25.2% since 2023, the weakest of the three.',
 status: 'research_reported',
 source: OFFICIAL.comtradeResearch
 }
 ],
 assessment: {
 textKey: 'mi_dist_lead_shock_assess',
 text: 'Bulky and heavy, so freight and warehousing take a larger share of landed cost than for the other two products.',
 status: 'team_assessment'
 }
 }
 };
 const oppByGroup = {
 brake_friction: {
 textKey: 'mi_opp_brake',
 text: 'Documented friction performance and test reports are a real differentiator in a category where quality varies widely.',
 status: 'team_assessment'
 },
 filtration: {
 textKey: 'mi_opp_filter',
 text: 'Target segments where local production is weakest — commercial vehicle and specialist filtration rather than standard passenger-car lines.',
 status: 'team_assessment'
 },
 shock_absorbers: {
 textKey: 'mi_opp_shock',
 text: 'A premium or specialist position — performance, commercial vehicle, heavier EV applications — rather than competing with KYB on volume.',
 status: 'team_assessment'
 }
 };
 const chalByGroup = {
 brake_friction: {
 textKey: 'mi_chal_brake',
 text: 'Confirm whether SNI certification applies to the exact BTKI code before quoting — brake friction is a plausible candidate and must be checked on INSW.',
 status: 'team_assessment'
 },
 filtration: {
 textKey: 'mi_chal_filter',
 text: 'You compete against domestic manufacture, not only against other imports. Unit price, not quality claims, decides most of this market.',
 status: 'team_assessment'
 },
 shock_absorbers: {
 textKey: 'mi_chal_shock',
 text: 'Freight and warehousing weigh on margin; a partner without regional stock cannot serve workshops at acceptable lead times.',
 status: 'team_assessment'
 }
 };
 const channelOverride = {
 brake_friction: {
 'Regional distributors': {
 relevanceKey: 'mi_ch_regional_brake_s',
 relevance: 'Distributors with technical support can carry a European brand against cheaper local friction material.'
 },
 'Repair workshops': {
 relevanceKey: 'mi_ch_workshops_brake_s',
 relevance: 'The installer carries responsibility for the fitted part, so brand and documentation weigh more here than for filters.'
 }
 },
 filtration: {
 Wholesalers: {
 relevanceKey: 'mi_ch_wholesalers_filter_s',
 relevance: 'Decisive for this product. Volume and unit price drive the business; a partner without bulk logistics cannot compete with local production.'
 },
 'Repair workshops': {
 relevanceKey: 'mi_ch_workshops_filter_s',
 relevance: 'The highest replacement frequency of the three products, so workshop demand is steady and predictable.'
 }
 },
 shock_absorbers: {
 'Regional distributors': {
 relevanceKey: 'mi_ch_regional_shock_s',
 relevance: 'Local stockholding matters more than for small parts — shipping single units is uneconomic at this weight.'
 },
 'Repair workshops': {
 relevanceKey: 'mi_ch_workshops_shock_s',
 relevance: 'Fitment data by vehicle model is the first thing a workshop asks for.'
 },
 Wholesalers: {
 relevanceKey: 'mi_ch_wholesalers_shock_s',
 relevance: 'Volume helps absorb the freight cost per unit.'
 }
 }
 };
 const defaults = [
 {
 type: 'Importers / API-U holders',
 relevanceKey: 'mi_ch_importers_id_s',
 relevance: `Relevant when foreign ${product.toLowerCase()} must be cleared and stocked before resale.`,
 relevanceVars: { product }
 },
 {
 type: 'Regional distributors',
 relevanceKey: 'mi_ch_regional_id_s',
 relevance: 'Cover Greater Jakarta and West Java and secondary cities; important for workshop replenishment.'
 },
 {
 type: 'Wholesalers',
 relevanceKey: 'mi_ch_wholesalers_id_s',
 relevance: `Bulk movers of fast-moving ${category.toLowerCase()} into dealer networks.`,
 relevanceVars: { category }
 },
 {
 type: 'Automotive parts retailers',
 relevanceKey: 'mi_ch_retailers_id_s',
 relevance: 'Counter sales and light commercial walk-in demand.'
 },
 {
 type: 'Repair workshops',
 relevanceKey: 'mi_ch_workshops_id_s',
 relevance: `End installers for ${product.toLowerCase()}; often buy via distributors rather than import directly.`,
 relevanceVars: { product }
 }
 ];
 const overrides = channelOverride[pg] || {};
 const channels = defaults.map(ch => {
 const o = overrides[ch.type];
 return channel(
 ch.type,
 (o && o.relevance) || ch.relevance,
 'team_assessment',
 {
 relevanceKey: (o && o.relevanceKey) || ch.relevanceKey,
 relevanceVars: ch.relevanceVars
 }
 );
 });
 return {
 distributionLead: leadByGroup[pg] || null,
 channels,
 opportunities: oppByGroup[pg] ? [oppByGroup[pg]] : [],
 risks: chalByGroup[pg] ? [chalByGroup[pg]] : []
 };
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

 /** Format USD trade values for compact metric display (e.g. US$11.71 million (2025)). */
 function formatUsdTradeDisplay(valueUsd, year) {
 if (valueUsd == null || !Number.isFinite(valueUsd)) return null;
 const millions = valueUsd / 1e6;
 const valueStr = millions >= 100
 ? millions.toFixed(0)
 : millions >= 10
 ? millions.toFixed(2)
 : millions >= 1
 ? millions.toFixed(2)
 : millions.toFixed(3);
 return year != null ? `US$${valueStr} million (${year})` : `US$${valueStr} million`;
 }

 function formatUsdCompact(valueUsd, locale) {
 if (valueUsd == null || !Number.isFinite(valueUsd)) return '—';
 const loc = locale || (typeof window !== 'undefined' && typeof window.uiLocale === 'function' ? window.uiLocale() : 'en');
 const millions = valueUsd / 1e6;
 const fmt = (n, digits) => Number(n).toLocaleString(loc, {
 minimumFractionDigits: digits,
 maximumFractionDigits: digits
 });
 if (millions >= 1000) return `US$${fmt(millions / 1000, 2)} billion`;
 if (millions >= 10) return `US$${fmt(millions, 2)}m`;
 if (millions >= 1) return `US$${fmt(millions, 2)}m`;
 if (millions >= 0.01) return `US$${fmt(millions, 3)}m`;
 return `US$${fmt(valueUsd / 1000, 1)}k`;
 }

 function formatGrowthDisplay(pct, locale) {
 if (pct == null || !Number.isFinite(pct)) return null;
 const loc = locale || (typeof window !== 'undefined' && typeof window.uiLocale === 'function' ? window.uiLocale() : 'en');
 const sign = pct > 0 ? '+' : '';
 return `${sign}${Number(pct).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
 }

 const BILATERAL_SCOPE_NOTE = OFFICIAL.comtradeResearch.scope;

 /** Curated bilateral trade series from TripBridge research (no invented years). */
 const RESEARCH_BILATERAL = {
 filtration: {
 hsGroups: ['8421.23', '8421.31'],
 deToId: {
 series: [
 { year: 2023, valueUsd: 10680000 },
 { year: 2025, valueUsd: 11710000 }
 ],
 growthPercent: 9.6
 },
 idToDe: {
 series: [
 { year: 2023, valueUsd: 3670000 },
 { year: 2025, valueUsd: 4610000 }
 ],
 growthPercent: 25.7
 },
 combined2025Usd: 16320000,
 combined2025Note: 'Sum of reported 2025 DE→ID and ID→DE flows (research-reported).'
 },
 brake_friction: {
 hsGroups: ['6813.81', '8708.30'],
 deToId: {
 series: [
 { year: 2023, valueUsd: 3220000 },
 { year: 2024, valueUsd: 4280000 },
 { year: 2025, valueUsd: 3170000 }
 ],
 growthPercent: null
 },
 idToDe: {
 series: [
 { year: 2023, valueUsd: 422000 },
 { year: 2025, valueUsd: 900500 }
 ],
 growthPercent: 113.4
 },
 combined2025Usd: 4070000,
 combined2025Note: 'Approximate sum of reported 2025 DE→ID and ID→DE flows (research-reported).'
 },
 shock_absorbers: {
 hsGroups: ['8708.80'],
 deToId: {
 series: [
 { year: 2023, valueUsd: 5750000 },
 { year: 2025, valueUsd: 4300000 }
 ],
 growthPercent: null
 },
 idToDe: {
 series: [
 { year: 2023, valueUsd: 6200 },
 { year: 2025, valueUsd: 19800 }
 ],
 growthPercent: null
 },
 combined2025Usd: 4320000,
 combined2025Note: 'Approximate sum of reported 2025 DE→ID and ID→DE flows (research-reported).'
 }
 };

 function latestInSeries(series) {
 if (!series || !series.length) return null;
 return series.reduce((a, b) => (b.year > a.year ? b : a), series[0]);
 }

 function buildBilateralTrade(productGroup, research) {
 return {
 productGroup,
 hsGroups: research.hsGroups.slice(),
 currency: 'USD',
 source: OFFICIAL.comtradeResearch,
 verificationStatus: 'research_reported',
 scopeNote: BILATERAL_SCOPE_NOTE,
 reporterNote: 'Importer-reported CIF is the primary reported basis in research transcription.',
 directions: {
 germanyToIndonesia: research.deToId,
 indonesiaToGermany: research.idToDe
 },
 combined2025: {
 valueUsd: research.combined2025Usd,
 note: research.combined2025Note,
 approximate: true
 }
 };
 }

 function tradeTrendsText(productGroup, research) {
 const de = research.deToId;
 const id = research.idToDe;
 const deYears = de.series.map(p => `${p.year}: ${formatUsdCompact(p.valueUsd)}`).join('; ');
 const idYears = id.series.map(p => `${p.year}: ${formatUsdCompact(p.valueUsd)}`).join('; ');
 const deGrowth = de.growthPercent != null ? ` Reported DE→ID change (research): ${formatGrowthDisplay(de.growthPercent)}.` : '';
 const idGrowth = id.growthPercent != null ? ` Reported ID→DE change (research): ${formatGrowthDisplay(id.growthPercent)}.` : '';
 return `Research-reported bilateral trade for ${productGroup} (USD, importer-reported CIF). DE→ID: ${deYears}.${deGrowth} ID→DE: ${idYears}.${idGrowth} Combined 2025 (research): ~${formatUsdCompact(research.combined2025Usd)}.`;
 }

 function researchCompetitors(group) {
 const src = OFFICIAL.comtradeResearch;
 const brandsByGroup = {
 filtration: [
 { name: 'MANN-FILTER', note: 'Named in research report; not verified market share.' },
 { name: 'MAHLE', note: 'Named in research report; not verified market share.' },
 { name: 'Sakura Filter', note: 'Named in research report; not verified market share.' },
 { name: 'Hengst', note: 'Optional mention in research; not verified market share.', optional: true }
 ],
 brake_friction: [
 { name: 'Textar (TMD Friction)', note: 'Named in research report; not verified market share.' },
 { name: 'Akebono', note: 'Named in research report; not verified market share.' }
 ],
 shock_absorbers: [
 { name: 'BILSTEIN', note: 'Named in research report; not verified market share.' },
 { name: 'KYB', note: 'Named in research report; not verified market share.' },
 { name: 'SACHS', note: 'Named in research report; not verified market share.' }
 ]
 };
 const list = brandsByGroup[group.productGroup] || [];
 return list
 .filter(b => !b.optional)
 .concat(list.filter(b => b.optional))
 .map(b => competitor({
 name: b.name,
 products: group.label,
 positioning: 'Research mention — positioning not verified',
 pricing: null,
 status: 'research_reported',
 source: src,
 note: b.note
 }));
 }

 function hsCodeForGroup(group) {
 const map = {
 filtration: '8421.23 / 8421.31 (research headings — not verified product customs code)',
 brake_friction: '6813.81 / 8708.30 (research headings — not verified product customs code)',
 shock_absorbers: '8708.80 (research heading — not verified product customs code)'
 };
 return map[group.productGroup] || null;
 }

 function marketContextNotes(group, country) {
 const isId = country === 'Indonesia';
 const notes = [];
 if (isId) {
 notes.push({
 textKey: 'mi_ctx_id_fleet',
 text: 'Indonesia’s growing vehicle fleet and workshop aftermarket channel create replenishment demand for filters, friction and suspension parts; fleet age and import-channel structure matter more than headline GDP for IAM uptake.',
 status: 'illustrative'
 });
 } else {
 notes.push({
 textKey: 'mi_ctx_de_mature',
 text: 'Germany’s mature aftermarket faces price pressure, authorised-distributor gates and high service expectations; bilateral filter and brake flows reflect both OEM supply chains and IAM replenishment.',
 status: 'illustrative'
 });
 }
 if (group.productGroup === 'filtration') {
 notes.push({
 textKey: 'mi_ctx_filtration_hs',
 text: 'Research HS 8421.23 / 8421.31 may aggregate oil and air filter trade beyond a single SKU — treat as corridor indicator, not SKU market size.',
 status: 'research_reported'
 });
 }
 return notes;
 }

 /** Destination pack with research bilateral trade and explicit limitations. */
 function researchedPack(group, country) {
 const research = RESEARCH_BILATERAL[group.productGroup];
 if (!research) return null;

 const product = group.primaryProduct;
 const isId = country === 'Indonesia';
 const cityHint = isId ? 'Greater Jakarta and West Java' : 'Baden-Württemberg, Bavaria and North Rhine-Westphalia';
 const latestDeToId = latestInSeries(research.deToId.series);
 const latestIdToDe = latestInSeries(research.idToDe.series);

 const demandText = isId
 ? `Aftermarket and workshop demand for ${group.label.toLowerCase()} in Indonesia should be read alongside research-reported Germany↔Indonesia trade and local fleet dynamics — bilateral trade is not total domestic market size.`
 : `German / EU aftermarket demand for ${group.label.toLowerCase()} should be read alongside research-reported bilateral trade; domestic consumption exceeds import corridors alone.`;

 const idDist = isId ? indonesiaDistributionExtras(group) : null;
 const channels = idDist
 ? idDist.channels
 : [
 channel('Importers / EORI holders', `Relevant when ${product.toLowerCase()} enter the EU customs territory.`, 'illustrative'),
 channel('Regional distributors', `DACH aftermarket stockists covering ${cityHint}.`, 'illustrative'),
 channel('Wholesalers', `Bulk IAM supply of ${group.label.toLowerCase()}.`, 'illustrative'),
 channel('Automotive parts retailers', 'Independent stores and franchise counters.', 'illustrative'),
 channel('Repair workshops', `Installers; usually supplied by distributors for ${product.toLowerCase()}.`, 'illustrative')
 ];

 const corridorGrowth = isId ? research.deToId.growthPercent : research.idToDe.growthPercent;
 const corridorGrowthNote = isId
 ? 'Research-reported growth for Germany → Indonesia import corridor (not total market growth).'
 : 'Research-reported growth for Indonesia → Germany import corridor (not total market growth).';

 const importsFromGermany = isId
 ? metric(
 formatUsdTradeDisplay(latestDeToId.valueUsd, latestDeToId.year),
 'research_reported',
 `Germany → Indonesia import value (research-reported CIF). ${BILATERAL_SCOPE_NOTE}`
 )
 : metric(null, 'pending_research', 'Not the primary corridor metric for Germany destination packs.');

 const importsFromIndonesia = !isId
 ? metric(
 formatUsdTradeDisplay(latestIdToDe.valueUsd, latestIdToDe.year),
 'research_reported',
 `Indonesia → Germany import value (research-reported CIF). ${BILATERAL_SCOPE_NOTE}`
 )
 : metric(null, 'pending_research', 'Not the primary corridor metric for Indonesia destination packs.');

 const growthRate = corridorGrowth != null
 ? metric(formatGrowthDisplay(corridorGrowth), 'research_reported', corridorGrowthNote)
 : metric(null, 'pending_research', 'No growth rate transcribed for this corridor in the research report.');

 // Indonesia: one product-specific opportunity / challenge. Shared caveats live in the case-level UI block.
 const opportunities = idDist
 ? idDist.opportunities
 : [
 {
 textKey: 'mi_opp_qualify',
 textVars: { category: group.productCategory, categoryId: group.family },
 text: `Qualify distributors who already stock adjacent ${group.productCategory.toLowerCase()} lines.`,
 status: 'illustrative'
 },
 {
 textKey: 'mi_opp_warehouse',
 textVars: { product, productId: (group.productIds && group.productIds[0]) || '' },
 text: `Prioritise partners with warehouse and technical support for ${product.toLowerCase()}.`,
 status: 'illustrative'
 },
 { textKey: 'mi_opp_cepa', text: 'Track IEU–CEPA signature / ratification / EIF separately before any preference claim.', status: 'verified', source: OFFICIAL.ecId }
 ];

 const risks = idDist
 ? idDist.risks
 : [
 { textKey: 'mi_risk_bilateral', text: 'Bilateral trade totals ≠ addressable market size; HS headings may blend OEM and aftermarket.', status: 'research_reported' },
 { textKey: 'mi_risk_competition', text: 'Competitive intensity is expected to be high; research-named brands are not verified share data.', status: 'research_reported' },
 {
 textKey: 'mi_risk_de_import',
 text: 'EU importer-of-record, EORI and product rules must be confirmed per HS code.',
 status: 'pending_research'
 },
 { textKey: 'mi_risk_logistics', text: 'Logistics / stock depth for critical SKUs can block workshop acceptance.', status: 'illustrative' }
 ];

 const questions = [
 `Where can we verify aftermarket demand for ${product} in ${country} beyond bilateral trade?`,
 `Which HS / ${isId ? 'BTKI' : 'CN'} code applies to ${product} at SKU level?`,
 `Who can act as importer of record for ${product}?`,
 `Which distributors already stock ${group.label.toLowerCase()} in ${cityHint}?`,
 'What documentation and warranty process do buyers expect before a first order?'
 ];

 const overview = isId
 ? `Research focus: ${group.label} in Indonesia. Bilateral trade with Germany is research-reported (${OFFICIAL.comtradeResearch.document}) and pending record-level verification. Market size remains unscoped — use trade as a corridor indicator only.`
 : `Research focus: ${group.label} in Germany. Bilateral trade with Indonesia is research-reported (${OFFICIAL.comtradeResearch.document}) and pending record-level verification. Market size remains unscoped — use trade as a corridor indicator only.`;

 const pack = {
 country,
 productCategory: group.productCategory,
 product,
 productIds: group.productIds.slice(),
 productGroup: group.productGroup,
 family: group.family,
 targetCustomer: isId ? 'Indonesian automotive distributors and importers' : 'German / EU automotive distributors and buyers',
 // Keep marketSize null on purpose — never invent TAM from bilateral HS trade
 marketSize: metric(null, 'pending_research', 'Total addressable market size is not inferred from bilateral trade; domestic consumption and parallel imports require separate research.'),
 // A change in one bilateral HS flow is not market growth — always defer to the series.
 growthRate: metric(null, 'pending_research', 'No market growth rate: bilateral HS trade is not the size of the aftermarket — see bilateral trade series.'),
 marketDemand: {
 text: demandText,
 status: 'research_reported',
 note: 'Qualitative demand framing; validate with official statistics and distributor interviews.'
 },
 importsFromGermany,
 importsFromIndonesia,
 exportsToGermany: isId
 ? metric(
 formatUsdTradeDisplay(latestIdToDe.valueUsd, latestIdToDe.year),
 'research_reported',
 'Indonesia → Germany export-side flow as reported in research (importer-reported CIF on partner side).'
 )
 : null,
 exportsToIndonesia: !isId
 ? metric(
 formatUsdTradeDisplay(latestDeToId.valueUsd, latestDeToId.year),
 'research_reported',
 'Germany → Indonesia export-side flow as reported in research (importer-reported CIF on partner side).'
 )
 : null,
 bilateralTrade: buildBilateralTrade(group.productGroup, research),
 hsClassification: {
 code: hsCodeForGroup(group),
 note: group.hsNote,
 status: 'research_reported',
 scope: 'product-specific — research HS headings; do not treat chapter totals as SKU market size'
 },
 tradeTrends: {
 text: tradeTrendsText(group.label, research),
 status: 'research_reported'
 },
 competitors: researchCompetitors(group),
 distributionLead: idDist ? idDist.distributionLead : null,
 distributionChannels: channels,
 opportunities,
 risks,
 marketContext: marketContextNotes(group, country),
 potentialDistributors: [],
 potentialPartnersHint: {
 partnerTypes: ['Distribution partner', 'Commercial agent', 'Service partner'],
 country,
 productFocus: group.family,
 productLabel: product
 },
 sources: [
 OFFICIAL.comtradeResearch,
 OFFICIAL.a2m,
 isId ? OFFICIAL.insw : OFFICIAL.destatis,
 OFFICIAL.gtai,
 OFFICIAL.ecId,
 isId ? OFFICIAL.bps : OFFICIAL.a2m
 ],
 questions,
 strategies: entryStrategies(country),
 supplierStrategies: supplierStrategies(isId ? 'Germany' : 'Indonesia'),
 overview,
 overviewStatus: 'research_reported',
 dataStatus: 'research_reported',
 missingInformation: [
 `Record-level UN Comtrade verification for ${group.label}`,
 `SKU-level HS / ${isId ? 'BTKI' : 'CN'} classification`,
 `Verified domestic market size (not bilateral trade proxy)`,
 `Confirmed competitor pricing and share`,
 `Confirmed importer / distributor shortlist with licences`
 ]
 };

 return pack;
 }

 const PRODUCT_GROUPS = [
 {
 productGroup: 'filtration',
 family: 'filtration',
 productCategory: 'Filtration Systems',
 productIds: ['oil_filters', 'air_filters'],
 hsHeadings: ['8421.23', '8421.31'],
 label: 'Oil filters and air filters',
 primaryProduct: 'Oil filters',
 hsNote: 'Research cites HS 8421.23 and 8421.31; confirm exact BTKI/CN for oil and air filter elements with a customs specialist. Headings may blend OEM and aftermarket.'
 },
 {
 productGroup: 'brake_friction',
 family: 'braking',
 productCategory: 'Braking Systems',
 productIds: ['brake_pads', 'brake_discs'],
 hsHeadings: ['6813.81', '8708.30'],
 label: 'Brake pads and brake discs',
 primaryProduct: 'Brake pads',
 hsNote: 'Research cites HS 6813.81 and 8708.30 for friction and brake parts; confirm exact codes for pads vs discs. Calipers are out of scope for this pack.'
 },
 {
 productGroup: 'shock_absorbers',
 family: 'suspension',
 productCategory: 'Suspension Systems',
 productIds: ['shock_absorbers'],
 hsHeadings: ['8708.80'],
 label: 'Shock absorbers',
 primaryProduct: 'Shock absorbers',
 hsNote: 'Research cites HS 8708.80 for shock absorbers / dampers; confirm separately from other chassis parts.'
 }
 ];

 /** Deferred product families — metadata only; no curated ENTRIES until researched. */
 const FUTURE_PRODUCT_GROUPS = [
 {
 productGroup: 'clutches',
 family: 'transmission',
 productCategory: 'Transmission & Drivetrain',
 productIds: ['clutches', 'gearboxes', 'drive_shafts'],
 label: 'Clutches',
 primaryProduct: 'Clutches',
 hsNote: 'Confirm HS/BTKI or CN for clutch assemblies / friction discs — not the entire transmission chapter.',
 deferred: true
 },
 {
 productGroup: 'rotating_electrical',
 family: 'electrical',
 productCategory: 'Electrical Components',
 productIds: ['starters', 'alternators', 'sensors'],
 label: 'Starters and alternators',
 primaryProduct: 'Starters',
 hsNote: 'Confirm HS/BTKI or CN for starter motors and alternators separately from sensors/ECUs.',
 deferred: true
 },
 {
 productGroup: 'radiators',
 family: 'cooling',
 productCategory: 'Cooling Systems',
 productIds: ['radiators', 'cooling_fans', 'thermostats'],
 label: 'Radiators',
 primaryProduct: 'Radiators',
 hsNote: 'Confirm HS/BTKI or CN for radiators / heat exchangers — not the whole cooling-system chapter.',
 deferred: true
 }
 ];

 const ENTRIES = [];
 PRODUCT_GROUPS.forEach(g => {
 ENTRIES.push(researchedPack(g, 'Indonesia'));
 ENTRIES.push(researchedPack(g, 'Germany'));
 });

 function matchGroup(productId, family, label) {
 const id = String(productId || '').toLowerCase();
 const fam = String(family || '').toLowerCase();
 const text = String(label || '').toLowerCase();

 const deferredHit = FUTURE_PRODUCT_GROUPS.find(g =>
 g.productIds.includes(id) ||
 (fam && g.family === fam) ||
 g.productIds.some(pid => text.includes(pid.replace(/_/g, ' ')))
 );
 if (deferredHit) return null;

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
 distributionLead: null,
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
 // Opportunity copy names the product the case asked for, not the group's default product.
 if (query.productId && Array.isArray(pack.opportunities)) {
 pack.opportunities.forEach(o => {
 if (o.textKey === 'mi_opp_warehouse') {
 o.textVars = Object.assign({}, o.textVars, { productId: query.productId, product: query.productLabel || o.textVars?.product });
 o.text = `Prioritise partners with warehouse and technical support for ${String(query.productLabel || o.textVars.product || '').toLowerCase()}.`;
 }
 });
 }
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
 const note = m.note || '';
 let label = 'Not published in current sources';
 if (status === 'unavailable') label = 'Data unavailable';
 else if (/not inferred|addressable market/i.test(note)) label = 'Not inferred from bilateral trade';
 else if (/no growth rate|see bilateral/i.test(note)) label = 'See bilateral trade series';
 else if (status === 'pending_research') label = 'Data pending research';
 else if (status === 'research_reported') label = 'Research reported — pending verification';
 else if (status === 'illustrative') label = 'Illustrative — not a real statistic';
 return { display: label, status, note };
 }
 const status = m.status || 'verified';
 if (status === 'research_reported') {
 return {
 display: `${String(m.value)} · research-reported (pending verification)`,
 status: 'research_reported',
 note: m.note || ''
 };
 }
 return { display: String(m.value), status, note: m.note || '' };
 }

 global.TBMarketData = {
 STATUSES,
 OFFICIAL,
 PRODUCT_GROUPS,
 FUTURE_PRODUCT_GROUPS,
 ENTRIES,
 resolve,
 findEntry,
 matchGroup,
 viewModeForObjective,
 listSupportedProducts,
 formatMetric,
 formatUsdCompact,
 pendingShell
 };
})(typeof window !== 'undefined' ? window : globalThis);