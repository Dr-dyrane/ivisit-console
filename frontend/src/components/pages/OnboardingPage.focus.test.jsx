import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { OnboardingPage } from './OnboardingPage';

let mockAuth;
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../../contexts/OnboardingContext', () => ({
  OnboardingProvider: ({ children }) => children,
}));
jest.mock('../ui/theme-toggle', () => () => null);
jest.mock('../onboarding/OnboardingWizard', () => ({
  OnboardingWizard: ({ authPending }) => (
    <div><input aria-label="Facility name" /><button disabled={authPending}>Continue</button></div>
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
