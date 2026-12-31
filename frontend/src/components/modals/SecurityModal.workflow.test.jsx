import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {SecurityModal} from './SecurityModal';

const mockUpdatePassword = jest.fn(), mockStatus = jest.fn(), mockError = jest.fn(),
  mockSuccess = jest.fn(), mockToastError = jest.fn(), mockList = jest.fn(), mockUnenroll = jest.fn(), mockEnroll = jest.fn(), mockChallenge = jest.fn(), mockVerify = jest.fn();
let mockDemo = false;
jest.mock('../../hooks/useFeedback', () => ({useFeedback: () => ({triggerFromEvent: jest.fn()})}));
jest.mock('../../contexts/AuthContext', () => ({useAuth: () => ({updatePassword: mockUpdatePassword, isIsolatedDemo: mockDemo})}));
jest.mock('../../lib/supabase', () => ({supabase: {auth:{mfa:{getAuthenticatorAssuranceLevel: (...args) => mockStatus(...args), listFactors: (...args) => mockList(...args), unenroll: (...args) => mockUnenroll(...args), enroll: (...args) => mockEnroll(...args), challenge: (...args) => mockChallenge(...args), verify: (...args) => mockVerify(...args)}}}}));
jest.mock('../../utils/errorHandler', () => ({handleAuthError: (...args) => mockError(...args)}));
jest.mock('sonner', () => ({toast: {success: (...args) => mockSuccess(...args), error: (...args) => mockToastError(...args)}}));
jest.mock('../ui/button', () => ({buttonVariants: () => '', Button: ({children, ...props}) => <button {...props}>{children}</button>}));
jest.mock('qrcode.react', () => ({QRCodeCanvas: () => <canvas aria-label="Authenticator QR"/>}));
jest.mock('../ui/input', () => ({Input: props => <input {...props}/>}));
jest.mock('../ui/label', () => ({Label: ({children, ...props}) => <label {...props}>{children}</label>}));
jest.mock('framer-motion', () => {
  const R = require('react');
  return {
    AnimatePresence: ({children}) => children,
    useReducedMotion: () => true,
    useDragControls: () => ({ start: jest.fn() }),
    motion: {
      div: R.forwardRef(({animate, exit, initial, transition, ...props}, ref) => R.createElement('div',{...props,ref})),
      button: R.forwardRef(({layout,whileTap,...props},ref) => R.createElement('button',{...props,ref})),
    },
  };

});
const click = async node => {
  expect(node).not.toBeNull();
  await act(async () => node.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
};
const fill = async (id,value) => {
  const input=document.getElementById(id);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
};
const row = label => [...document.querySelectorAll('button')].find(b => b.querySelector('[data-visual-role="workflow-row-label"]')?.textContent===label);

describe('Settings security workflow', () => {
 let root, container, onClose, previousWidth;
 beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.resetAllMocks();
  mockDemo = false;
  previousWidth=window.innerWidth;window.innerWidth=390;
  mockList.mockResolvedValue({data:{all:[]}});
  container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);
  onClose=jest.fn();
  mockStatus.mockResolvedValue({data:{currentLevel:'aal1',nextLevel:'aal1'}});
  await act(async () => root.render(<SecurityModal isOpen onClose={onClose}/>));
 });
 afterEach(async () => {await act(async () => root.unmount());container.remove();window.innerWidth=previousWidth;delete globalThis.IS_REACT_ACT_ENVIRONMENT;});

 it('mounts the shared grouped row identities and lazily enters MFA',async () => {
  expect(document.querySelector('[role="dialog"] [data-workflow-group]')).not.toBeNull();
  expect(row('Change password').querySelector('[data-row-identity]')).not.toBeNull();
  expect(row('Two-factor authentication').querySelector('[data-row-identity]')).not.toBeNull();
  expect(mockStatus).not.toHaveBeenCalled();
  expect(document.querySelector('[role=dialog]').getAttribute('data-mobile-stack')).toBeNull();
  await click(row('Two-factor authentication'));
  expect(document.querySelector('[role=dialog]').getAttribute('data-mobile-stack')).toBe('true');
  expect(document.querySelector('[data-visual-role="workflow-title"]').textContent).toBe('Two-factor authentication');
  expect(mockStatus).toHaveBeenCalledTimes(1);
  await click(document.querySelector('[aria-label="Back to previous step"]'));
  expect(row('Change password')).toBeTruthy();
  expect(document.querySelector('[role=dialog]').getAttribute('data-mobile-stack')).toBeNull();
  expect(mockStatus).toHaveBeenCalledTimes(1);
 });
 it('validates password entry and reflects pending save through the actual shared CTA',async () => {
  await click(row('Change password'));
  expect(document.querySelector('[role=dialog]').getAttribute('data-mobile-stack')).toBe('true');
  const save=document.querySelector('[data-visual-role="workflow-primary"]');
  expect(save.type).toBe('submit');
  expect(save.textContent.trim()).toBe('Update Password');
  expect(document.querySelector('label[for="new-password"]')).not.toBeNull();
  expect(document.activeElement?.id).toBe('new-password');
  await fill('new-password','new-password-123');
  await fill('confirm-password','mismatch');
  await click(save);
  expect(document.querySelector('#confirm-password-error').textContent).toBe('Passwords do not match');
  expect(mockToastError).not.toHaveBeenCalled();
  expect(mockUpdatePassword).not.toHaveBeenCalled();
  await fill('confirm-password','new-password-123');
  let resolve;
  mockUpdatePassword.mockReturnValue(new Promise(r => {resolve=r;}));
  await click(save);
  expect(mockUpdatePassword).toHaveBeenCalledTimes(1);
  expect(mockUpdatePassword).toHaveBeenCalledWith('new-password-123');
  expect(save.disabled).toBe(true);
  expect(save.getAttribute('aria-busy')).toBe('true');
  expect(save.getAttribute('data-state')).toBe('pending');
  expect(document.querySelector('[aria-label="Close security settings"]').disabled).toBe(true);
  expect(document.querySelector('[aria-label="Back to previous step"]').disabled).toBe(true);
  expect(document.getElementById('new-password').disabled).toBe(true);
  expect(document.querySelector('[aria-label="Show new password"]').disabled).toBe(true);
  await act(async () => save.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
  expect(onClose).not.toHaveBeenCalled();
  await act(async () => resolve());
  expect(mockSuccess).toHaveBeenCalledWith('Password updated successfully');
  expect(onClose).toHaveBeenCalledTimes(1);
 });
 it('names the canonical dialog and restores Escape behavior', async () => {
  const dialog = document.querySelector('[role="dialog"]');
  expect(dialog.getAttribute('aria-label')).toBe('Security settings');
  await act(async () => dialog.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
  expect(onClose).toHaveBeenCalledTimes(1);
 });
 it('blocks all security requests and write affordances in isolated Demo', async () => {
  mockDemo = true;
  await act(async () => root.render(<SecurityModal isOpen onClose={onClose}/>));
  await click(row('Two-factor authentication'));
  expect(document.body.textContent).toContain('Security status and authenticator changes are unavailable in Demo mode.');
  expect(document.querySelector('[role=dialog]').getAttribute('data-mobile-stack')).toBeNull();
  expect(mockStatus).not.toHaveBeenCalled();
  expect(mockList).not.toHaveBeenCalled();
  await click(document.querySelector('[aria-label="Back to previous step"]'));
  await click(row('Change password'));
  expect(document.querySelector('input[type="password"]')).toBeNull();
  expect(mockUpdatePassword).not.toHaveBeenCalled();
 });
 it('fails closed on unavailable MFA status and retries explicitly', async () => {
  mockStatus.mockResolvedValueOnce({error:{message:'offline'}});
  await click(row('Two-factor authentication'));
  expect(document.body.textContent).toContain('Status unavailable');
  expect(document.body.textContent).not.toContain('Set up');
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Retry'));
  expect(document.body.textContent).toContain('Set up');
  expect(mockStatus).toHaveBeenCalledTimes(2);
  expect(mockEnroll).not.toHaveBeenCalled();
 });
 it('confirms a specific verified factor, then proves removal without disabling other factors', async () => {
  const first = {id:'first',factor_type:'totp',status:'verified',friendly_name:'First'};
  const second = {id:'second',factor_type:'totp',status:'verified',friendly_name:'Second'};
  const unverified = {id:'other',factor_type:'totp',status:'unverified'};
  mockStatus.mockResolvedValue({data:{currentLevel:'aal2',nextLevel:'aal2'}});
  mockList.mockResolvedValueOnce({data:{all:[unverified,first,second]}}).mockResolvedValueOnce({data:{all:[unverified,first,second]}}).mockResolvedValue({data:{all:[first,unverified]}});
  await click(row('Two-factor authentication'));
  const removes = [...document.querySelectorAll('button')].filter(b=>b.textContent==='Remove');
  expect(removes).toHaveLength(2);
  await click(removes[1]);
  expect(mockUnenroll).not.toHaveBeenCalled();
  let resolve;
  mockUnenroll.mockReturnValue(new Promise(r=>{resolve=r;}));
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Remove authenticator'));
  expect(mockUnenroll).toHaveBeenCalledWith({factorId:'second'});
  expect(document.querySelector('[aria-label="Close security settings"]').disabled).toBe(true);
  await act(async () => resolve({error:null}));
  expect(mockList).toHaveBeenCalledTimes(3);
  expect(mockSuccess).toHaveBeenCalledWith('Authenticator removed.');
  expect(document.body.textContent).toContain('Your account has two-step protection.');
  expect(document.body.textContent).not.toContain('Second');
 });
 it('verifies enrollment through exact post-write factor proof and locks dismissal during setup', async () => {
  mockEnroll.mockResolvedValue({data:{id:'new-factor',totp:{uri:'otpauth://test',secret:'TEST-KEY'}}});
  mockChallenge.mockResolvedValue({data:{id:'challenge'}});
  mockVerify.mockResolvedValue({data:{id:'new-factor'}});
  mockList.mockResolvedValueOnce({data:{all:[]}}).mockResolvedValue({data:{all:[{id:'new-factor',factor_type:'totp',status:'verified'}]}});
  await click(row('Two-factor authentication'));
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Set up'));
  expect(document.querySelector('[aria-label="Close security settings"]').disabled).toBe(true);
  expect(document.querySelector('[aria-label="Back to previous step"]').disabled).toBe(true);
  const input = document.getElementById('mfa-verification-code');
  expect(input.getAttribute('autocomplete')).toBe('one-time-code');
  expect(input.getAttribute('inputmode')).toBe('numeric');
  await fill(input.id,'123456');
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Verify'));
  expect(mockChallenge).toHaveBeenCalledWith({factorId:'new-factor'});
  expect(mockVerify).toHaveBeenCalledWith({factorId:'new-factor',challengeId:'challenge',code:'123456'});
  expect(mockSuccess).toHaveBeenCalledWith('Two-factor authentication enabled.');
  expect(document.body.textContent).not.toContain('TEST-KEY');
  expect(document.querySelector('[aria-label="Close security settings"]').disabled).toBe(false);
 });
 it('requires explicit discard of entered passwords before closing', async () => {
  await click(row('Change password'));
  await fill('new-password','draft-password');
  await click(document.querySelector('[aria-label="Close security settings"]'));
  expect(onClose).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain('Discard password changes?');
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Keep editing'));
  expect(document.getElementById('new-password').value).toBe('draft-password');
  await click(document.querySelector('[aria-label="Close security settings"]'));
  await click([...document.querySelectorAll('button')].find(b=>b.textContent==='Discard'));
  expect(onClose).toHaveBeenCalledTimes(1);
 });

});
