import {createPricingStatisticsRequest,createPricingRuleRequest,createFleetStatisticsRequest,createFleetReadinessRequest,createFleetUnitRequest} from './routeRequests';
import {createLocalCopilotProposal} from './services/consoleCopilotProposalService';
import {validateCopilotRequest} from './model/copilotContracts';
const ready={ready:true,status_ready:true,staffed:true,responder_eligible:true,organization_ready:true,facility_ready:true,organization_match:true,located:true,telemetry_fresh:true,type_supported:true,no_conflicting_call:true};
test('pricing uses selected exact counts and never inherits unrelated scope or write commands',()=>{
 const req=createPricingStatisticsRequest({facet:'rooms',facetLabel:'Room rates',data:{counts:{all:20,rooms:3},scopeRows:[{label:'Facility price',value:1}],familyRows:[],showRecent:true,recent:null}});
 const proposal=createLocalCopilotProposal(req);expect(proposal.evidence).toEqual(expect.arrayContaining([{label:'Matching price rules',value:'3',status:'neutral'},{label:'Updated recently',value:'Not reported',status:'neutral'}]));expect(proposal.suggestedActions).toEqual([]);
 expect(createLocalCopilotProposal(createPricingStatisticsRequest({data:{unavailable:true}})).availability).toBe('unavailable');
 expect(()=>validateCopilotRequest({...req,context:{pricingStatistics:{...req.context.pricingStatistics,suggestedActions:[]}}})).toThrow();
});
test('selected rate only explains the scope and does not claim final quote',()=>{
 const p=createLocalCopilotProposal(createPricingRuleRequest({name:'Private room',amount:'₦50 / night',globalRule:true,scope:'Platform fallback',family:'Room rate',type:'private'}));
 expect(p.title).toBe('Private room');expect(p.summary).toMatch(/facility-specific rate takes precedence/);expect(p.guardrail).toMatch(/not a patient quote/);expect(p.suggestedActions).toEqual([]);
});
test('fleet counts never equate reported available with ready',()=>{
 const p=createLocalCopilotProposal(createFleetStatisticsRequest({values:{total:5,available:3,busy:2,onRoute:1}}));
 expect(p.summary).toMatch(/do not establish dispatch eligibility/);expect(p.evidence.find(e=>e.label==='Available').value).toBe('3');expect(p.suggestedActions).toEqual([]);
});
test('readiness uses only consistent current flags and no identifiers or direct dispatch capability',()=>{
 const p=createLocalCopilotProposal(createFleetReadinessRequest({unitLabel:'A01',readiness:{...ready,ready:false,telemetry_fresh:false,profile_id:'private-id'}}));
 expect(p.evidence.find(e=>e.label==='Telemetry freshness').status).toBe('attention');
 expect(JSON.stringify(p)).not.toContain('private-id');expect(p.suggestedActions).toEqual([]);
 expect(createLocalCopilotProposal(createFleetReadinessRequest({readiness:{...ready,ready:false}})).availability).toBe('unavailable');
});

test('unit context never derives Ready from available or staffed',()=>{
 const p=createLocalCopilotProposal(createFleetUnitRequest({name:'A03',status:'Available',staffed:true,readiness:'unknown',station:'Northside'}));
 expect(p.evidence.find(e=>e.label==='Dispatch readiness').value).toBe('Not confirmed');expect(p.suggestedActions).toEqual([]);
});
