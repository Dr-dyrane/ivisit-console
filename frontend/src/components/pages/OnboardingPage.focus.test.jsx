import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { OnboardingPage } from './OnboardingPage';

let mockAuth;
let mockHostedDemoEnabled = false;
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../../lib/supabase', () => ({ get hostedDemoEnabled() { return mockHostedDemoEnabled; } }));
jest.mock('../../contexts/OnboardingContext', () => ({
  OnboardingProvider: ({ children }) => children,
}));
jest.mock('../ui/theme-toggle', () => () => <button aria-label="Use dark theme"/>);
jest.mock('../onboarding/OnboardingWizard', () => ({
  OnboardingWizard: ({ authPending, exitControl, appearanceControl }) => (
    <div>{typeof exitControl === "function" ? exitControl() : exitControl}<input aria-label="Facility name" /><button disabled={authPending}>Continue</button>{appearanceControl}</div>
  ),
}));

it('keeps the actual input and selection during same-principal assurance refresh and gates Continue', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const user = { id: 'fixture-user', email: 'fixture@example.invalid' };
  mockAuth = { user, profile: { id: user.id, role:'patient', organization_id:null, onboarding_status: 'pending' }, loading: false };
  const render = () => root.render(<MemoryRouter><HelmetProvider><OnboardingPage /></HelmetProvider></MemoryRouter>);
  try {
    await act(async () => render());
    const field = host.querySelector('input');
    field.value = 'Fixture Hospital';
    field.focus();
    field.setSelectionRange(3, 3);
    mockAuth = { ...mockAuth, loading: true };
    await act(async () => render());
    expect(host.querySelector('input')).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.selectionStart).toBe(3);
    expect(host.querySelector('button[disabled]')).not.toBeNull();
    mockAuth = { ...mockAuth, loading: false };
    await act(async () => render());
    expect(host.querySelector('input')).toBe(field);
    expect(field.selectionStart).toBe(3);
    expect(host.querySelector('button[disabled]')).toBeNull();
    mockAuth = { ...mockAuth, loading: true, user: { id: 'other-user' } };
    await act(async () => render());
    expect(host.querySelector('input')).toBeNull();
    expect(host.querySelector('[aria-label="Preparing registration"]')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});


test.each([false,true])('authenticated Exit confirms before signout, preserves hosted demo return (%s)', async (hosted) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const user = {id:'fixture-user',email:'fixture@example.invalid'};
  const signOut = jest.fn().mockResolvedValue(undefined);
  mockHostedDemoEnabled = hosted;
  mockAuth = {user,profile:{id:user.id,role:'patient',organization_id:null,onboarding_status:'pending'},loading:false,signOut,isIsolatedDemo:hosted};
  const click = async (target) => act(async () => target.click());
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={['/onboarding']}><HelmetProvider><Routes><Route path="/onboarding" element={<OnboardingPage/>}/><Route path="/login" element={<h1>Login return</h1>}/></Routes></HelmetProvider></MemoryRouter>));
    expect(host.textContent).not.toContain(user.email);
    expect(host.querySelector('button[aria-label="Exit setup"]')).not.toBeNull();
    await click(host.querySelector('button[aria-label="Exit setup"]'));
    expect(signOut).not.toHaveBeenCalled();
    let confirm = document.querySelector('[role="alertdialog"]');
    expect(confirm.textContent).toContain(hosted ? 'Leave practice setup?' : 'Sign out and leave setup?');
    await click([...confirm.querySelectorAll('button')].find(button => button.textContent==='Stay in setup'));
    expect(signOut).not.toHaveBeenCalled();
    await click(host.querySelector('button[aria-label="Exit setup"]'));
    confirm = document.querySelector('[role="alertdialog"]');
    await click([...confirm.querySelectorAll('button')].find(button => button.textContent===(hosted?'Leave setup':'Sign out')));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(host.textContent.includes('Login return')).toBe(!hosted);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    mockHostedDemoEnabled = false;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});

test('guest Exit is a direct login link, with appearance still available', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const signOut = jest.fn();
  mockAuth = {user:null,profile:null,loading:false,signOut};
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={['/onboarding']}><HelmetProvider><Routes><Route path="/onboarding" element={<OnboardingPage/>}/><Route path="/login" element={<h1>Login return</h1>}/></Routes></HelmetProvider></MemoryRouter>));
    const exit = host.querySelector('a[aria-label="Exit setup"]');
    expect(exit.getAttribute('href')).toBe('/login');
    expect(host.querySelector('button[aria-label="Use dark theme"]')).not.toBeNull();
    await act(async () => exit.click());
    expect(host.textContent).toContain('Login return');
    expect(signOut).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
