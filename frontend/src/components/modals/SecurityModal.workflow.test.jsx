import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {SecurityModal} from './SecurityModal';

const mockUpdatePassword = jest.fn(), mockStatus = jest.fn(), mockError = jest.fn(),
  mockSuccess = jest.fn(), mockToastError = jest.fn();
jest.mock('../../hooks/useFeedback', () => ({useFeedback: () => ({triggerFromEvent: jest.fn()})}));
jest.mock('../../contexts/AuthContext', () => ({useAuth: () => ({updatePassword: mockUpdatePassword})}));
jest.mock('../../lib/supabase', () => ({supabase: {auth:{mfa:{getAuthenticatorAssuranceLevel: (...args) => mockStatus(...args)}}}}));
jest.mock('../../utils/errorHandler', () => ({handleAuthError: (...args) => mockError(...args)}));
jest.mock('sonner', () => ({toast: {success: (...args) => mockSuccess(...args), error: (...args) => mockToastError(...args)}}));
jest.mock('../ui/button', () => ({buttonVariants: () => '', Button: ({children, ...props}) => <button {...props}>{children}</button>}));
jest.mock('../ui/input', () => ({Input: props => <input {...props}/>}));
jest.mock('../ui/label', () => ({Label: ({children, ...props}) => <label {...props}>{children}</label>}));
jest.mock('framer-motion', () => {
  const R = require('react');
  return {
    AnimatePresence: ({children}) => children,
    useReducedMotion: () => true,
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
 let root, container, onClose;
 beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.resetAllMocks();
  container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);
  onClose=jest.fn();
  mockStatus.mockResolvedValue({data:{currentLevel:'aal1',nextLevel:'aal1'}});
  await act(async () => root.render(<SecurityModal isOpen onClose={onClose}/>));
 });
 afterEach(async () => {await act(async () => root.unmount());container.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});

 it('mounts the shared grouped row identities and lazily enters MFA',async () => {
  expect(document.querySelector('[role="dialog"] [data-workflow-group]')).not.toBeNull();
  expect(row('Change password').querySelector('[data-row-identity]')).not.toBeNull();
  expect(row('Two-factor authentication').querySelector('[data-row-identity]')).not.toBeNull();
  expect(mockStatus).not.toHaveBeenCalled();
  await click(row('Two-factor authentication'));
  expect(document.querySelector('[data-visual-role="workflow-title"]').textContent).toBe('Two-factor authentication');
  expect(mockStatus).toHaveBeenCalledTimes(1);
  await click(document.querySelector('[aria-label="Back to previous step"]'));
  expect(row('Change password')).toBeTruthy();
  expect(mockStatus).toHaveBeenCalledTimes(1);
 });
 it('validates password entry and reflects pending save through the actual shared CTA',async () => {
  await click(row('Change password'));
  const save=document.querySelector('[data-visual-role="workflow-primary"]');
  expect(save.type).toBe('submit');
  expect(save.textContent.trim()).toBe('Update Password');
  expect(document.querySelector('label[for="new-password"]')).not.toBeNull();
  await fill('new-password','new-password-123');
  await fill('confirm-password','mismatch');
  await click(save);
  expect(mockToastError).toHaveBeenCalledWith('Passwords do not match');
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
  await act(async () => resolve());
  expect(mockSuccess).toHaveBeenCalledWith('Password updated successfully');
  expect(onClose).toHaveBeenCalledTimes(1);
 });
});
