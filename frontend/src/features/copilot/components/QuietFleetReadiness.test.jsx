import React from 'react';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {createFleetReadinessRequest} from '../routeRequests';
import {createLocalCopilotProposal} from '../services/consoleCopilotProposalService';
import {QuietFleetReadiness,quietFleetFinding} from './QuietFleetReadiness';

jest.mock('./CopilotComposer',()=>({CopilotComposer:()=> <textarea aria-label="Ask Ivi"/>}));
global.IS_REACT_ACT_ENVIRONMENT=true;
const ready={ready:true,status_ready:true,staffed:true,responder_eligible:true,organization_ready:true,facility_ready:true,organization_match:true,located:true,telemetry_fresh:true,type_supported:true,no_conflicting_call:true};
const proposal=(changes={})=>createLocalCopilotProposal(createFleetReadinessRequest({unitLabel:'A01',readiness:{...ready,...changes}}));

test('compact findings require the full consistent projected flags and no actions',()=>{
 const p=proposal({ready:false,telemetry_fresh:false});
 expect(quietFleetFinding(p)).toEqual({title:'A01 is not ready.',reason:'Driver location is stale.',ready:false});
 expect(quietFleetFinding(proposal({ready:false,telemetry_fresh:false,located:false})).reason).toBe('2 checks did not pass.');
 expect(quietFleetFinding(proposal()).reason).toBe('A matching request is still required.');
 expect(quietFleetFinding(proposal({ready:false}))).toBeNull();
 expect(quietFleetFinding({...p,evidence:p.evidence.slice(0,-1)})).toBeNull();
 expect(quietFleetFinding({...p,evidence:p.evidence.map(e=>e.label==='Telemetry freshness'?{...e,status:'critical'}:e)})).toBeNull();
 expect(quietFleetFinding({...p,suggestedActions:[{id:'write'}]})).toBeNull();
 expect(quietFleetFinding({...p,actionId:'fleet.explain_unit'})).toBeNull();
});
test('one CTA at glance; explicit detail reveals every check and guardrail; return closes only',()=>{
 const p=proposal({ready:false,telemetry_fresh:false}),onClose=jest.fn(),onAsk=jest.fn();
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 act(()=>root.render(<QuietFleetReadiness proposal={p} finding={quietFleetFinding(p)} onClose={onClose} onAsk={onAsk}/>));
 const button=label=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(label));
 expect(host.querySelectorAll('[data-ivi-mark]')).toHaveLength(1);
 expect(host.querySelectorAll('button')).toHaveLength(1);
 expect(host.textContent).toContain('Driver location is stale.');
 expect(host.querySelector('dl')).toBeNull();
 act(()=>button('View details').click());
 expect(host.querySelectorAll('dt')).toHaveLength(11);
 expect(host.textContent).toContain(p.guardrail);
 expect(document.activeElement.tagName).toBe('H3');
 expect(onClose).not.toHaveBeenCalled();
 act(()=>button('Ask Ivi a question').click());
 expect(host.querySelector('textarea')).not.toBeNull();
 act(()=>button('Back').click());
 expect(document.activeElement).toBe(button('View details'));
 expect(host.querySelector('dl')).toBeNull();
 act(()=>button('View details').click());act(()=>button('Return to unit').click());
 expect(onClose).toHaveBeenCalledTimes(1);expect(onAsk).not.toHaveBeenCalled();
 act(()=>root.unmount());host.remove();
});

test('other quiet evidence preserves complete scalar details, original guardrail and neutral bloom',()=>{
 const p=createLocalCopilotProposal({actionId:'users.record.explain',context:{usersRecord:{heading:'User access',evidence:[{label:'Role',value:'Provider'},{label:'Identity verification',value:'Unverified'},{label:'Onboarding',value:'Complete'},{label:'Profile editing',value:'Read only'}]}}});
 const {quietReadOnlyFinding}=require('./quietReadOnlyFinding'),f=quietReadOnlyFinding(p),onClose=jest.fn();
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 act(()=>root.render(<QuietFleetReadiness proposal={p} finding={f} onClose={onClose}/>));
 const button=label=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(label));
 expect(host.querySelector('[data-ivi-quiet-bloom]').dataset.iviQuietBloom).toBe('evidence');
 expect(host.querySelectorAll('button')).toHaveLength(1);
 expect(host.querySelector('dl')).toBeNull();expect(host.textContent).not.toContain(p.summary);
 act(()=>button('View details').click());
 expect(host.querySelectorAll('dt')).toHaveLength(4);expect(host.textContent).toContain(p.summary);
 expect(host.textContent).toContain('Read only');expect(host.textContent).toContain(p.guardrail);
 expect(document.activeElement.tagName).toBe('H3');
 act(()=>button('Back').click());expect(document.activeElement).toBe(button('View details'));
 act(()=>button('View details').click());act(()=>button('Done').click());expect(onClose).toHaveBeenCalledTimes(1);
 act(()=>root.unmount());host.remove();
});


test('pricing precedence is kept verbatim on details without burdening the glance',()=>{
 const p=createLocalCopilotProposal({actionId:'pricing.explain_rule',context:{pricingRule:{heading:'Room example',evidence:[{label:'Recorded price',value:'$25.00 / night'},{label:'Price source',value:'Platform fallback'},{label:'Applies to',value:'All facilities'},{label:'Family',value:'Room rate'},{label:'Type',value:'Standard'}]}}});
 const {quietReadOnlyFinding}=require('./quietReadOnlyFinding');
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 act(()=>root.render(<QuietFleetReadiness proposal={p} finding={quietReadOnlyFinding(p)} onClose={()=>{}}/>));
 expect(host.textContent).not.toContain(p.summary);expect(p.summary).toContain('matching facility-specific rate takes precedence');
 act(()=>host.querySelector('button').click());
 expect(host.textContent).toContain(p.summary);expect(host.textContent).toContain(p.guardrail);
 expect(host.querySelectorAll('dt')).toHaveLength(5);
 act(()=>root.unmount());host.remove();
});
