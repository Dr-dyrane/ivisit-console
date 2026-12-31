import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {OnboardingWizard} from './OnboardingWizard';
import {publicOnboardingChapter} from './publicOnboardingMedia';

jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow,onClose})=><div role="dialog"><button type="button" onClick={onClose}>Close sheet</button>{workflow}</div>}));
jest.mock('../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:()=>null}));
jest.mock('../console/WorkspaceStage',()=>({DetailRailActions:({children})=>children}));
jest.mock('./publicOnboardingMedia',()=>({publicOnboardingChapter:jest.fn()}));

let mockReduceMotion = true;
const mockCreate = jest.fn();
const mockGoogle = jest.fn();
const mockSetValid = jest.fn();
const mockState = {
  currentStep: 0,
  currentStepConfig: {id:'account', title:'Account'},
  steps: [{id:'account'}, {id:'organization'}, {id:'essentials'}, {id:'review'}],
  direction: 1,
  cardIndex: 0,
  isCurrentStepValid: true,
  createAdminAccount: mockCreate,
  signInWithGoogle: mockGoogle,
  setStepValid: mockSetValid,
};
jest.mock('../../contexts/OnboardingContext', () => ({useOnboarding: () => mockState}));
jest.mock('framer-motion', () => {
  const React = require('react');
  return {
    AnimatePresence: ({children}) => children,
    motion: {div: React.forwardRef(({initial, animate, exit, transition, custom, ...props}, ref) => <div {...props} ref={ref} />)},
    useReducedMotion: () => mockReduceMotion,
  };
});

test('account progresses one field at a time with guarded final submit and optional contextual help', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  mockState.formData = {adminFullName:'', adminEmail:'', adminPassword:''};
  mockState.flowError = ''; mockCreate.mockClear(); mockGoogle.mockClear();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const render = async (authPending = false) => act(async () => root.render(
    <MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingWizard authPending={authPending} exitControl={({submitting})=><button aria-label="Exit setup" disabled={Boolean(submitting)}/>}  appearanceControl={<button aria-label="Use dark theme"/>} /></MemoryRouter>,
  ));
  const buttons = (name) => [...host.querySelectorAll('button')].filter(button => (button.getAttribute('aria-label') || button.textContent.trim()) === name);
  const submit = async () => act(async () => host.querySelector('form').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
  try {
    await render();
    expect(host.querySelector('h1').textContent).toBe('Let’s get to know you.');
    expect(host.querySelector('h1').children).toHaveLength(0);
    expect(host.textContent).toContain('Step 1 of 3');
    expect(host.querySelector('.entry-hero p').textContent).toBe('What should I call you?');
    expect(buttons('Exit setup')).toHaveLength(1);
    const navigation = host.querySelector('[data-onboarding-navigation]');
    expect(navigation.firstElementChild.children).toHaveLength(0);
    expect(navigation.children[2].contains(buttons('Exit setup')[0])).toBe(true);
    expect(buttons('Exit setup')[0].parentElement.classList.contains('entry-setup-exit')).toBe(true);
    expect(navigation.querySelector('.entry-setup-center').textContent).toBe('Create accountStep 1 of 3');
    expect(navigation.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('0');
    expect(navigation.querySelector('.entry-setup-progress .entry-track')).not.toBeNull();
    expect(buttons('Back')).toHaveLength(0);
    expect(buttons('Use dark theme')[0].closest('.entry-extras')).not.toBeNull();
    expect(buttons('Continue')).toHaveLength(1);
    const cta = buttons('Continue')[0];
    const password = host.querySelector('[autocomplete="new-password"]');
    expect(password.compareDocumentPosition(cta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const field of host.querySelectorAll('form input')) {
      expect(field.classList.contains('h-14')).toBe(true);
      expect(field.placeholder).toBeTruthy();
      expect(host.querySelector('label[for="' + field.id + '"]').classList.contains('sr-only')).toBe(true);
    }
    expect(cta.disabled).toBe(true);
    expect(host.querySelector('button[type=submit]')).toBe(cta);
    expect(host.querySelector('#admin-full-name').closest('[hidden]')).toBeNull();
    expect(host.querySelector('#admin-work-email').closest('[hidden]')).not.toBeNull();
    expect(password.closest('[hidden]')).not.toBeNull();
    expect(cta.classList.contains('w-full')).toBe(true);
    expect(cta.classList.contains('workflow-primary-falloff')).toBe(true);
    expect(buttons('Ask Ivi')).toHaveLength(1);
    expect(buttons('Ask Ivi')[0].closest('.entry-account-help')).toBe(buttons('Use dark theme')[0].closest('.entry-account-help'));
    expect(host.querySelector('[data-onboarding-guide]')).toBeNull();
    mockState.isSubmitting = true;
    await render();
    expect(buttons('Exit setup')[0].disabled).toBe(true);
    mockState.isSubmitting = false;
    await render();
    expect(buttons('Exit setup')[0].disabled).toBe(false);
    const google = [...host.querySelectorAll('button')].find(button => button.textContent.includes('Continue with Google'));
    expect(google.type).toBe('button');
    await act(async () => google.click());
    expect(mockGoogle).toHaveBeenCalledTimes(1);
    await submit();
    expect(mockCreate).not.toHaveBeenCalled();

    mockState.formData = {adminFullName:'Sample Admin', adminEmail:'admin@example.invalid',adminPassword:'fixture-only-value'};
    await render(true);
    await submit();
    expect(mockCreate).not.toHaveBeenCalled();
    await render();
    expect(cta.disabled).toBe(false);
    await act(async () => cta.click());
    expect(mockCreate).not.toHaveBeenCalled();
    expect(host.querySelector('h1').textContent).toBe('What’s your work email?');
    expect(host.querySelector('.entry-hero-reserve-subtitle p').textContent).toBe('Sample');
    expect(host.querySelector('.entry-hero-reserve-subtitle')).not.toBeNull();
    expect(host.querySelector('.entry-setup-center').textContent).toBe('Create accountStep 2 of 3');
    expect(host.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('33');
    expect(document.activeElement).toBe(host.querySelector('#admin-work-email'));
    expect(host.querySelector('[data-onboarding-navigation] button[aria-label=Back]')).toBeNull();
    expect(buttons('Back')[0].parentElement).toBe(buttons('Continue')[0].parentElement);
    expect(buttons('Back')[0].classList.contains('onboarding-back')).toBe(true);
    expect(host.querySelector('#admin-full-name').closest('[hidden]')).not.toBeNull();
    await act(async () => buttons('Back')[0].click());
    expect(host.querySelector('#admin-full-name').value).toBe('Sample Admin');
    await act(async () => buttons('Continue')[0].click());
    await act(async () => buttons('Continue')[0].click());
    expect(host.querySelector('h1').textContent).toBe('Choose a password.');
    expect(host.querySelector('.entry-hero p').textContent).toBe('admin@example.invalid');
    expect(host.querySelector('.entry-setup-center').textContent).toBe('Create accountStep 3 of 3');
    expect(host.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('67');
    expect(document.activeElement).toBe(password);
    expect(buttons('Back')[0].parentElement).toBe(buttons('Create account')[0].parentElement);
    expect(mockCreate).not.toHaveBeenCalled();
    mockState.formData.adminPassword = 'short';
    await render();
    expect(buttons('Create account')[0].disabled).toBe(true);
    await submit();
    expect(mockCreate).not.toHaveBeenCalled();
    mockState.formData.adminPassword = 'fixture-only-value';
    await render();
    expect(buttons('Create account')[0].classList.contains('w-full')).toBe(true);
    await act(async () => buttons('Create account')[0].click());
    expect(mockCreate).toHaveBeenCalledTimes(1);
    mockState.flowError = 'Could not create your account.';
    await render();
    await act(async () => buttons('Ask Ivi')[0].click());
    expect(buttons('Use dark theme')).toHaveLength(1);
    expect(buttons('Use dark theme')[0].closest('[hidden]')).toBeNull();
    expect(buttons('Exit setup')).toHaveLength(1);
    expect(host.textContent).not.toMatch(/Why verification|What documents do I need|Can I finish later/);
    await act(async () => buttons('Which email should I use?')[0].click());
    expect(host.querySelector('[aria-live="polite"]').textContent).toContain('Use your work email');
    await act(async () => buttons('Close sheet')[0].click());
    expect(host.querySelector('[autocomplete="new-password"]').value).toBe('fixture-only-value');
  } finally {
    mockState.flowError = '';
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});


test('the optional account guide is absent on first paint and available after errors',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const media={id:'review-fixture',title:'Create your admin account',chapter:1,duration:'0:33',publicOnboarding:true,src:'https://media.example.invalid/version/video.mp4',poster:'https://media.example.invalid/version/poster.jpg',thumbnail:'https://media.example.invalid/version/thumbnail.jpg',captions:'https://media.example.invalid/version/captions.en.vtt'};
 publicOnboardingChapter.mockReturnValue(media);
 mockState.formData={adminFullName:'Sample',adminEmail:'fixture@example.invalid',adminPassword:'test-only-input'};
 const host=document.createElement('div');document.body.append(host);
 const root=createRoot(host);
 try{
   await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingWizard exitControl={<button aria-label="Exit setup"/>} appearanceControl={<button aria-label="Use dark theme"/>}/></MemoryRouter>));
   expect(host.querySelector('[data-onboarding-guide]')).toBeNull();
   mockState.flowError = 'Try again.';
   await act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingWizard exitControl={<button aria-label="Exit setup"/>} appearanceControl={<button aria-label="Use dark theme"/>}/></MemoryRouter>));
   const trigger=host.querySelector('[data-onboarding-guide]'),field=host.querySelector('#admin-full-name');
   expect(host.querySelector('video')).toBeNull();
   await act(async()=>trigger.click());
   const player=host.querySelector('video');
   expect(player.getAttribute('src')).toBe(media.src);
   expect(host.querySelector('.entry-setup-chrome button[aria-label="Exit setup"]')).not.toBeNull();
   expect(host.querySelector('button[aria-label="Use dark theme"]')).toBeNull();
   expect(player.autoplay).toBe(false);
   expect(player.preload).toBe('none');
   expect(player.crossOrigin).toBe('anonymous');
   expect(field.closest('[hidden]')).not.toBeNull();
   expect(host.querySelector('#admin-full-name')).toBe(field);
   const back=[...host.querySelectorAll('button')].find(button=>button.textContent.trim()==='Continue registration');
   await act(async()=>{back.click();await new Promise(resolve=>setTimeout(resolve,50));});
   expect(host.querySelector('video')).toBeNull();
   expect(field.closest('[hidden]')).toBeNull();
   expect(field.value).toBe('Sample');
   expect(document.activeElement).toBe(trigger);
 }finally{
   mockState.flowError = ''; publicOnboardingChapter.mockReset();await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
 }
});

test('pause receipt confirms only actual saved progress and warns only about attached files', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const original = {...mockState};
  Object.assign(mockState,{currentStep:3,currentStepConfig:{id:'review',title:'Review'},cardIndex:1,
    formData:{organizationType:'hospital',organizationName:'Sample Hospital',documents:[]},
    demo:true,resumeSaved:false,user:{id:'fixture'},flowError:'',isSubmitting:false});
  const host=document.createElement('div');document.body.append(host);
  const root=createRoot(host);
  const render=()=>act(async()=>root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingWizard appearanceControl={<button aria-label="Use dark theme"/>} /></MemoryRouter>));
  const click=label=>act(async()=>[...host.querySelectorAll('button')].find(b=>b.textContent.trim()===label).click());
  try {
    await render();
    await click('Save and finish later');
    expect(host.querySelector('h1').textContent).toBe('Registration paused');
    expect(host.querySelector('button[aria-label="Use dark theme"]')).toBeNull();
    expect(host.querySelector('.entry-pause-receipt .lucide-pause')).not.toBeNull();
    expect(host.querySelector('.entry-pause-receipt .lucide-check')).toBeNull();
    expect(host.textContent).toContain('Keep this page open.');
    expect(host.textContent).not.toMatch(/Add at least one document|add your files again/);
    expect(host.querySelector('h1').closest('section').classList.contains('surface-group')).toBe(false);
    expect(host.querySelector('.entry-pause-layout > .entry-pause-receipt')).not.toBeNull();
    await click('Resume registration');
    expect(host.querySelector('h1').textContent).toBe('Verify your hospital');
    mockReduceMotion=false;
    await render();
    await click('Save and finish later');
    expect(host.querySelector('.entry-pause-ack.lucide-check')).not.toBeNull();
    expect(host.querySelector('.entry-pause-final.lucide-pause')).not.toBeNull();
    await click('Resume registration');
    mockReduceMotion=true;
    mockState.demo=false;mockState.resumeSaved=true;mockState.saveProgress=jest.fn().mockResolvedValue(true);
    mockState.formData={...mockState.formData,documents:[{file:new File(['fixture'],'sample.pdf',{type:'application/pdf'}),documentType:'registration'}]};
    await render();
    await click('Save and finish later');
    expect(host.querySelector('h1').textContent).toBe('Progress saved');
    expect(host.querySelector('button[aria-label="Use dark theme"]')).toBeNull();
    expect(host.querySelector('.entry-pause-receipt .lucide-check')).not.toBeNull();
    expect(host.querySelector('.entry-pause-receipt .lucide-pause')).toBeNull();
    expect(host.textContent).toContain('Resume on any device while signed in.');
    expect(mockState.saveProgress).toHaveBeenCalledTimes(1);
    expect(host.textContent).not.toContain("If you close or refresh, you'll need to add your files again.");
    expect(host.textContent).not.toContain('Add at least one document before submitting.');
    await click('Resume registration');
    expect(mockState.formData.documents).toHaveLength(1);
    mockState.demo=true;
    mockState.demoCompleted=true;
    await render();
    expect(host.querySelector('h1').textContent).toBe('Practice complete');
    expect(host.querySelector('button[aria-label="Use dark theme"]')).toBeNull();
  } finally {
    await act(async()=>root.unmount());host.remove();
    for(const key of Object.keys(mockState))if(!(key in original))delete mockState[key];
    Object.assign(mockState,original);
    mockReduceMotion=true;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
