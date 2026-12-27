import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {LiveRetirementRequestRow,LiveHospitalRetirementRequestFlow,LiveRetirementApprovalsEntry} from './HospitalRetirementLiveReview';
import {useAuth} from '../../../contexts/AuthContext';
import {supabase} from '../../../lib/supabase';
import {formatRelativeTime} from '../../../utils/activityUtils';
import {getCurrentUser} from '../../../services/authService';

jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{rpc:jest.fn()}}));
jest.mock('../../../services/authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('@tanstack/react-query',()=>({useQueryClient:()=>({invalidateQueries:jest.fn()})}));
jest.mock('../../../services/orgVerificationService',()=>jest.requireActual('../../../services/hospitals/retirementReview'));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
  WorkflowGroup:({children})=><div>{children}</div>,
  WorkflowHeading:({title,onBack})=><><h2>{title}</h2>{onBack&&<button onClick={onBack}>Back</button>}</>,
  WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}{detail?' '+detail:''}</button>:<div>{label} {detail}</div>,
  WorkflowTextarea:({id,label,focusOnEntry,...props})=><label htmlFor={id}>{label}<textarea id={id} {...props}/></label>,
  WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,
  WorkflowBack:({children='Back',...props})=><button {...props}>{children}</button>
}));
jest.mock('../../mobile/canon/GroupedList',()=>({
 OverviewGroup:({label,items,render,count})=><section><h2>{label} {count}</h2>{items.map(item=><div key={item.id}>{render(item)}</div>)}</section>,
 MobileListRow:({item,title,onOpen,orbMarker,trailing})=><div><button onClick={()=>onOpen(item)}>{title} {orbMarker.label==='Pending review'?'Pending':orbMarker.label}</button>{trailing}</div>,
 RowTrailingValue:({children})=><span data-row-trailing-value>{children}</span>,
 ROW_IDENTITY_TONES:{warning:'warning'},
}));
jest.mock('../../mobile/canon',()=>({MobileHeading:({title})=><h1>{title}</h1>,SearchRow:()=>null}));
jest.mock('../../mobile/MobilePageShell',()=>({MobilePageShell:({children})=><div>{children}</div>}));
jest.mock('../../console/WorkspaceStage',()=>({WorkspaceStage:({children})=><div>{children}</div>}));
jest.mock('../../console/SignalPanel',()=>({SignalPanel:({signal,children})=><><h1>{signal.headline}</h1>{children}</>,SignalEyebrow:()=>null}));
jest.mock('../../mobile/MobileVerification',()=>({MobileVerificationAtlasLayer:()=>null}));
jest.mock('../../mobile/MobileKPIStrip',()=>({MobileKPIStrip:()=>null}));
jest.mock('../../mobile/PullToRefresh',()=>({PullToRefresh:({children})=><div>{children}</div>}));
jest.mock('../../console/ActivitySheet',()=>({SheetToolbar:()=>null,ActivitySheet:({children})=><div>{children}</div>}));
jest.mock('../../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({isOpen,workflow,onClose})=>isOpen?<section><button onClick={onClose}>Close</button>{workflow}</section>:null}));
jest.mock('../../../services/hospitals/retirementReview',()=>{
  const prior=process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED;
  process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED='true';
  process.env.REACT_APP_HOSPITAL_RETIREMENT_FINAL_ENABLED='true';
  const api=jest.requireActual('../../../services/hospitals/retirementReview');
  if(prior===undefined)delete process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED;else process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED=prior;
  return api;
});
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const actorId=id(1), org=id(2), foreign=id(3), hospital={id:id(4),organization_id:org,name:'Northside'}, token=id(5);
const row={approval_type:'hospital_retirement',request_id:token,hospital_id:hospital.id,facility_name:hospital.name,organization_id:org,requested_at:'2026-12-26T00:00:00Z',reason:'Operational review',approval_available:false,ownership_changed:false};
function role(name='org_admin',organization=org,uid=actorId){
  useAuth.mockReturnValue({user:{id:uid},orgId:organization,isAdmin:()=>name==='admin',isOrgAdmin:()=>name==='org_admin'});
  getCurrentUser.mockResolvedValue({id:uid,role:name,organization_id:organization});
}
let host,root;
const show=async component=>act(async()=>root.render(component));
const button=label=>[...host.querySelectorAll('button')].find(el=>el.textContent===label);
const click=async label=>{const el=button(label);expect(el).toBeTruthy();await act(async()=>el.click());};
const changeReason=async value=>{const input=host.querySelector('textarea');expect(input).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});};
beforeEach(()=>{jest.clearAllMocks();role();Object.defineProperty(globalThis,'crypto',{configurable:true,value:{randomUUID:jest.fn(()=>token)}});globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test('own org can request via review then exact native API; duplicate submission disabled, pending receipt rendered',async()=>{
  let finish;
  supabase.rpc.mockImplementation(name=>name==='list_hospital_retirement_reviews'?Promise.resolve({data:[]}):new Promise(resolve=>{finish=resolve;}));
  await show(<LiveHospitalRetirementRequestFlow hospital={hospital} onClose={()=>{}}/>);
  await changeReason('Operational review');await click('Review request');await click('Submit request');
  expect(button('Submitting…').disabled).toBe(true);await click('Submitting…');
  expect(supabase.rpc).toHaveBeenCalledWith('request_hospital_retirement_review',{hid:hospital.id,expected_org:org,token,note:'Operational review'});
  expect(supabase.rpc.mock.calls.filter(([n])=>n==='request_hospital_retirement_review')).toHaveLength(1);
  await act(async()=>finish({data:{state:'pending',request_id:token,approval_available:false}}));
  expect(host.textContent).toContain('Status Pending review');expect(host.textContent).not.toMatch(/approve retirement/i);
});
test('staff, platform and foreign facility cannot open org request',async()=>{
  role('provider');await show(<LiveRetirementRequestRow hospital={hospital} onOpen={()=>{}}/>);
  expect(host.textContent).toBe('');
  role('org_admin',foreign);await show(<LiveRetirementRequestRow hospital={hospital} onOpen={()=>{}}/>);expect(host.textContent).toBe('');
  role('admin');await show(<LiveRetirementRequestRow hospital={hospital} onOpen={()=>{}}/>);expect(host.textContent).toBe('');
  expect(supabase.rpc).not.toHaveBeenCalled();
});
test('error never reads as an empty list, authorized actual empty remains distinct',async()=>{
  supabase.rpc.mockResolvedValue({error:{message:'Forbidden'}});
  await show(<LiveRetirementApprovalsEntry/>);
  expect(host.textContent).toContain('Retirement requests could not be loaded.');expect(host.textContent).not.toContain('No pending retirement requests.');
  supabase.rpc.mockResolvedValue({data:[]});await click('Try again');expect(host.textContent).not.toContain('Retirement requests could not be loaded.');
});
test.each([['admin','Decline request','decline','declined'],['org_admin','Withdraw request','withdraw','withdrawn']])('typed Approvals route %s only resolves allowed request',async(name,label,decision,state)=>{
  role(name);let resolved=false;
  supabase.rpc.mockImplementation(rpc=>Promise.resolve(rpc==='list_hospital_retirement_reviews'?{data:resolved?[]:[row]}:(resolved=true,{data:{state,request_id:token}})));
  await show(<LiveRetirementApprovalsEntry/>);await click('Northside Pending');
  expect(button('Approve retirement')).toBeUndefined();expect(button('Delete hospital')).toBeUndefined();
  expect(host.querySelector('textarea')).toBeNull();await click(label);await changeReason('Decision');await click('Continue');expect(supabase.rpc.mock.calls.filter(([n])=>n==='resolve_hospital_retirement_review')).toHaveLength(0);await click(name==='admin'?'Confirm decline':'Confirm withdrawal');
  expect(host.textContent).toContain(state==='declined'?'Request declined':'Request withdrawn');
  expect(supabase.rpc).toHaveBeenCalledWith('resolve_hospital_retirement_review',{hid:hospital.id,token,decision,note:'Decision'});
});
test('role change clears stale private projection',async()=>{
  supabase.rpc.mockResolvedValue({data:[row]});await show(<LiveRetirementApprovalsEntry/>);
  expect(host.textContent).toContain('Northside Pending');role('provider');await show(<LiveRetirementApprovalsEntry/>);
  expect(host.textContent).not.toContain('Northside Pending');
});
test.each(['retired','blocked'])('platform eligible queue offers explicit confirm, then renders server %s receipt',async(state)=>{
  role('admin');let finish;let resolved=false;
  const eligible={...row,approval_available:true};
  supabase.rpc.mockImplementation(rpc=>rpc==='list_hospital_retirement_reviews'?Promise.resolve({data:resolved?[]:[eligible]}):new Promise(resolve=>{finish=resolve;}));
  await show(<LiveRetirementApprovalsEntry/>);await click('Northside Pending');
  expect(host.querySelector('textarea')).toBeNull();await click('Approve retirement');expect(button('Continue').disabled).toBe(true);
  await changeReason('Approval reason');await click('Continue');
  expect(host.textContent).toContain('records and history are preserved');
  expect(supabase.rpc.mock.calls.filter(([n])=>n==='approve_hospital_retirement_review')).toHaveLength(0);
  await click('Confirm retirement');
  expect(button('Submitting…').disabled).toBe(true);
  await click('Submitting…');
  expect(supabase.rpc.mock.calls.filter(([n])=>n==='approve_hospital_retirement_review')).toHaveLength(1);
  expect(supabase.rpc).toHaveBeenCalledWith('approve_hospital_retirement_review',{hid:hospital.id,token,note:'Approval reason'});
  resolved=state==='retired';
  await act(async()=>finish({data:state==='retired'?{state,request_id:token}:{state,blockers:{clinical_requests:2}}}));
  expect(host.textContent).toContain(state==='retired'?'Hospital retired':'Retirement blocked. The hospital remains unchanged.');
  if(state==='blocked'){expect(host.textContent).toContain('Clinical requests 2');expect(host.textContent).not.toContain('Hospital retired');}
});

test('category-only renders direct record and filters visible facility names',async()=>{
 supabase.rpc.mockResolvedValue({data:[row]});await show(<LiveRetirementApprovalsEntry categoryOnly search="North"/>);expect(host.textContent).toContain('Northside Pending');expect(host.querySelector('[data-row-trailing-value]').textContent).toBe(formatRelativeTime(row.requested_at));await show(<LiveRetirementApprovalsEntry categoryOnly search="missing"/>);expect(host.textContent).not.toContain('Northside Pending');expect(host.textContent).toContain('No pending retirement requests.');
});
