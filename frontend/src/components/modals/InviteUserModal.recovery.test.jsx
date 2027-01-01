import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {InviteUserModal} from './InviteUserModal';
import {supabase} from '../../lib/supabase';
import {useAuth} from '../../contexts/AuthContext';
import {toast} from 'sonner';
import {createPendingConsoleUser} from '../../services/consoleUserActivation';

jest.mock('../../lib/supabase',()=>({supabase:{functions:{invoke:jest.fn()}}}));
jest.mock('../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('sonner',()=>({toast:{success:jest.fn()}}));
jest.mock('../../services/consoleUserActivation',()=>({consoleUserCreationEnabled:true,createPendingConsoleUser:jest.fn()}));
jest.mock('../../services/organizationsService',()=>({getOrganizationOptions:jest.fn()}));
jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow})=><div>{workflow}</div>}));
jest.mock('../ui/input',()=>({Input:props=><input {...props}/>}));
jest.mock('./hospital/HospitalWorkflowLayout',()=>({
  WorkflowHeading:({title})=><h2>{title}</h2>,WorkflowField:({children,label,htmlFor})=><div><label htmlFor={htmlFor}>{label}</label>{children}</div>,
  WorkflowGroup:({children})=><div>{children}</div>,WorkflowRow:({label,detail})=><div>{label}: {detail}</div>,
  WorkflowProgress:()=>null,WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,
  WorkflowBack:({children,...props})=><button {...props}>{children}</button>,workflowFieldControlClass:''
}));

const success={success:true,delivery:{emailQueued:true,roleGranted:true,organizationLinked:true}};
const httpError=body=>({context:{clone:()=>({json:async()=>body})}});
describe('Invitation recovery in real progressive form',()=>{
 let host,root,close,settled,invited;
 const get=text=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(text));
 async function click(text){const b=get(text);expect(b).toBeTruthy();await act(async()=>b.click());}
 const setInput=(id,value)=>act(()=>{const el=host.querySelector('#'+id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));});
 async function review(props={}){
  await act(async()=>root.render(<InviteUserModal isOpen embedded onClose={close} onSettlement={settled} onInvited={invited} {...props}/>));
  setInput('invite-email','synthetic@example.invalid');
  await click('Continue');await click('Continue');
 }
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);close=jest.fn();settled=jest.fn();invited=jest.fn();jest.clearAllMocks();useAuth.mockReturnValue({isAdmin:()=>false,isOrgAdmin:()=>true,orgId:'synthetic-org',isIsolatedDemo:false});});
 afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 it('confirms fresh or recovered success only with all receipt flags',async()=>{
  supabase.functions.invoke.mockResolvedValue({data:{...success,outcome:'assignment_verified'}});await review();await click('Send invitation');
  expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);expect(supabase.functions.invoke).toHaveBeenCalledWith('invite-user',{body:{email:'synthetic@example.invalid',role:'viewer',provider_type:null,organization_id:'synthetic-org'}});
  expect(host.textContent).toContain('Invitation sent');expect(settled).toHaveBeenCalledWith('confirmed');expect(toast.success).toHaveBeenCalledTimes(1);
 });
 it.each([
  ['partial assignment',()=>({error:httpError({outcome:'review_required',delivery:{emailQueued:true}})})],
  ['ambiguous Auth delivery',()=>({error:httpError({outcome:'review_required',delivery:{emailQueued:null}})})],
  ['transport failure',()=>({error:new Error('network error')})],
  ['malformed success receipt',()=>({data:{success:true,delivery:{emailQueued:true,roleGranted:false}}})],
 ])('shows check-invitation and no resend button for %s',async(label,result)=>{
  supabase.functions.invoke.mockResolvedValue(result());await review();await click('Send invitation');
  expect(host.textContent).toContain('Check invitation');expect(host.textContent).toContain('Check Users before sending again.');
  expect(get('Send invitation')).toBeUndefined();expect(get('Done')).toBeTruthy();expect(settled).toHaveBeenCalledWith('uncertain');
  expect(toast.success).not.toHaveBeenCalled();expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);await click('Done');expect(close).toHaveBeenCalledTimes(1);
 });
 it('does not retry a thrown invocation, checks exact scope before a new decision',async()=>{
  supabase.functions.invoke.mockRejectedValue(new Error('connection lost'));await review();await click('Send invitation');expect(settled).toHaveBeenCalledWith('uncertain');expect(get('Send invitation')).toBeUndefined();expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);
 });
 it('allows correction on a proved pre-invite validation denial',async()=>{
  supabase.functions.invoke.mockResolvedValue({error:httpError({error:'Organization is invalid.'})});await review();await click('Send invitation');expect(host.textContent).toContain('Organization is invalid.');expect(get('Send invitation')).toBeTruthy();expect(settled).not.toHaveBeenCalled();expect(supabase.functions.invoke).toHaveBeenCalledTimes(1);
 });
 it('leaves no-delivery account creation separate',async()=>{
  createPendingConsoleUser.mockResolvedValue({});await review({create:true});await click('Create user');
  expect(createPendingConsoleUser).toHaveBeenCalledTimes(1);expect(supabase.functions.invoke).not.toHaveBeenCalled();expect(host.textContent).toContain('Pending verification');
 });
});
