/** Node-only readiness semantics checks (no browser). */
import { readFileSync } from 'fs';
import { pathToFileURL } from 'url';
import vm from 'vm';
import path from 'path';

const root = path.resolve('c:/Users/ngeuk/Desktop/GIWM/tripbridge');
const code = readFileSync(path.join(root, 'case-engine.js'), 'utf8');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const TB = sandbox.window.TBCase;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const pr = TB.defaultPartnerReadiness('Indonesia', { partnerType: 'Distribution partner' });
let progress = TB.assessmentProgress(pr);
assert(progress.assessed === 0, 'empty assessed');
assert(progress.gapsIdentified === 0, 'empty gaps');
assert(progress.needsVerification === 0, 'empty verify');
assert(progress.notAssessed === progress.applicable, 'all not assessed');

const c = TB.createCase({
  companyName: 'Berlin BrakeTech GmbH',
  objective: 'find_distributor',
  originCountry: 'Germany',
  targetCountry: 'Indonesia',
  caseProducts: [{ id: 'brake_pads', label: 'Brake pads', categoryId: 'braking', family: 'braking' }]
});
c.selectedPartners = [1];
c.partnerReadiness[1] = pr;

let gap = TB.buildGapAnalysis(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(gap.missing.length === 0, 'unanswered not gaps');
assert(gap.rows.every((r) => r.response || r.reportLabel === 'Not assessed' || r.reportLabel === 'Later-stage requirement'), 'labels');
let plan = TB.syncActionPlan(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(!plan.some((a) => a.kind === 'review' && !a.archived), 'no active assess actions from empty');

TB.applyAssessmentResponse(pr.items.find((i) => i.id === 'product_match'), 'missing');
pr.items.find((i) => i.id === 'product_match').notes = 'SKU unclear';
gap = TB.buildGapAnalysis(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
progress = TB.assessmentProgress(pr);
assert(progress.gapsIdentified === 1, 'one gap');
assert(gap.missing.some((m) => m.id === 'product_match'), 'product_match gap');
plan = TB.syncActionPlan(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(plan.filter((a) => a.itemId === 'product_match' && !a.archived).length === 1, 'one product action');

TB.applyAssessmentResponse(pr.items.find((i) => i.id === 'company_identity'), 'needs_verification');
progress = TB.assessmentProgress(pr);
assert(progress.needsVerification === 1, 'one verify');
gap = TB.buildGapAnalysis(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(gap.inReview.some((r) => r.id === 'company_identity'), 'identity in review');

TB.applyAssessmentResponse(pr.items.find((i) => i.id === 'product_certs'), 'not_applicable');
progress = TB.assessmentProgress(pr);
gap = TB.buildGapAnalysis(c, 1, 'Indonesia', { partnerType: 'Distribution partner' });
assert(progress.notApplicable === 1, 'na counted');
assert(!gap.missing.some((m) => m.id === 'product_certs'), 'na not gap');
assert(TB.assessmentStageForItem('product_match') === 'screening', 'screening stage');
assert(TB.assessmentStageForItem('api_u') === 'diligence', 'diligence stage');

const READY_ORDER = TB.READY_SECTIONS.map((s) => s.id);
assert(READY_ORDER[0] === 'product', 'product section first');

console.log('OK readiness-semantics-unit');
