import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {OnboardingProvider} from '../../contexts/OnboardingContext';
import {OnboardingWizard} from './OnboardingWizard';
const mockUser={id:'owner-1',email:'owner@example.invalid'};
const mockLoad=jest.fn(),mockSave=jest.fn(),mockSubmit=jest.fn();
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({user:mockUser,profile:{full_name:'Owner'},refreshProfile:jest.fn(),isIsolatedDemo:false})}));
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false}));
jest.mock('../../services/onboardingService',()=>({onboardingService:{submitOnboarding:(...args)=>mockSubmit(...args)}}));
jest.mock('../../services/registrationDraftService',()=>({
 loadRegistrationDraft:(...args)=>mockLoad(...args),saveRegistrationDraft:(...args)=>mockSave(...args),
 sanitizeRegistrationForm:form=>({organizationName:form.organizationName})
}));
jest.mock('framer-motion',()=>{const React=require('react');return {AnimatePresence:({children})=>children,motion:{div:React.forwardRef(({initial,animate,exit,transition,custom,...props},ref)=><div {...props} ref={ref}/>)},useReducedMotion:()=>true};});
jest.mock('./AdminAccountStep',()=>({AdminAccountStep:()=> <div>Account</div>}));
jest.mock('./OrganizationTypeStep',()=>({OrganizationTypeStep:()=> <div>Organization</div>}));
jest.mock('./OrganizationDetailsStep',()=>({OrganizationDetailsStep:()=> <div>Essentials</div>}));

it('restores actual onboarding question and file list after fresh auth, confirms save only after server receipt, resets consent',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;sessionStorage.clear();localStorage.clear();
 mockLoad.mockResolvedValue({status:'saved',step:3,card:2,form:{organizationMode:'new',organizationType:'hospital',organizationName:'Saved Hospital',contactEmail:mockUser.email,country:'US',address:'10 Fixture Road',city:'Los Angeles',state:'California',location:null},documentItems:[{storagePath:'onboarding/owner-1/drafts/files/file.pdf',documentType:'registration',file:{name:'saved.pdf',size:12,type:'application/pdf'}}]});
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const button=name=>[...host.querySelectorAll('button')].find(b=>b.textContent.trim()===name);
 const click=async name=>act(async()=>button(name).click());
 let confirm;
 mockSave.mockImplementation(()=>new Promise(resolve=>{confirm=()=>resolve({status:'saved',saveId:'verified'});}));
 try{
  await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingProvider><OnboardingWizard/></OnboardingProvider></MemoryRouter>));
  expect(mockLoad).toHaveBeenCalledWith(mockUser.id);
  expect(host.querySelector('[data-onboarding-card]')?.dataset.onboardingCard).toBe('evidence');
  expect(host.textContent).toContain('saved.pdf');
  await click('Continue');
  expect(host.querySelector('[data-onboarding-card]')?.dataset.onboardingCard).toBe('consent');
  expect(host.querySelector('input[type=checkbox]').checked).toBe(false);
  await click('Save and finish later');
  expect(host.textContent).not.toContain('Progress saved');
  expect(mockSave).toHaveBeenCalledWith(mockUser.id,3,3,expect.objectContaining({termsAccepted:false,documents:expect.arrayContaining([expect.objectContaining({storagePath:expect.stringContaining('/drafts/files/')})])}));
  await act(async()=>confirm());
  expect(host.textContent).toContain('Progress saved');
  expect(host.textContent).toContain('Resume on any device while signed in.');
  expect(host.textContent).not.toContain("you'll need to add your files again");
  expect(mockSubmit).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
